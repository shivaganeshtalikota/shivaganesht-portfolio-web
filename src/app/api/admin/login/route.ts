import {
  adminConfigured,
  clearFailures,
  clientIp,
  lockedOut,
  matchTotp,
  recordFailure,
  sameOrigin,
  slowDown,
  startSession,
  verifyPin,
} from "@/lib/admin-auth";
import { begin, update } from "@/lib/admin-state";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const no = (error: string, status: number) => Response.json({ ok: false, error }, { status });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return no("origin", 403);
  if (!adminConfigured()) return no("not-configured", 503);

  const ip = await clientIp();
  if (lockedOut(ip)) return no("locked", 429);

  let body: { pin?: string; code?: string };
  try {
    body = await req.json();
  } catch {
    return no("bad-json", 400);
  }
  const pin = String(body.pin ?? "").trim();
  const code = String(body.code ?? "").replace(/\s/g, "");

  // counted before it's checked, so parallel guesses can't outrun the limit
  const b = await begin("pin");
  if (b.kind === "down") return no("backend", 503);
  if (b.kind === "limited") return no("paused", 429);
  const { state } = b.at;
  if (state.locked) return no("reset-needed", 403);

  // the form was drawn before the authenticator was switched on
  if (state.totp && !code) return no("need-code", 401);

  // check both every time so the answer doesn't say which one was wrong
  const pinOk = verifyPin(pin, state);
  const step = state.totp ? matchTotp(code, state.totp.secret, state.totp.last) : 0;
  if (!pinOk || step === null) {
    recordFailure(ip);
    await slowDown();
    return no("invalid", 401);
  }

  const saved = await update(
    (s) => {
      // access changed while this was being checked
      if (s.epoch !== state.epoch) return null;
      if (s.totp) {
        if (s.totp.last >= step) return null; // that code was just used
        s.totp.last = step;
      }
      return s;
    },
    { from: b.at, clear: ["pin"] },
  );
  if (!saved.ok) return saved.error === "down" ? no("backend", 503) : no("invalid", 401);

  clearFailures(ip);
  await startSession(saved.state);
  return Response.json({ ok: true });
}
