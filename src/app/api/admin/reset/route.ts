import {
  RESET_MINUTES,
  adminConfigured,
  clearFailures,
  clientIp,
  hashPin,
  hashResetCode,
  lockedOut,
  newResetCode,
  pinProblem,
  recordFailure,
  resetCodeOk,
  sameOrigin,
  slowDown,
  startSession,
} from "@/lib/admin-auth";
import { begin, mail, update } from "@/lib/admin-state";

/* Forgot PIN.  { step: "send" } mails a 6-digit code to my own inbox;
   { step: "confirm", code, pin, dropAuthenticator } sets the new PIN. */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const no = (error: string, status: number, extra: object = {}) =>
  Response.json({ ok: false, error, ...extra }, { status });

const RESEND_AFTER = 45_000;

async function send(ip: string) {
  const id = `send:${ip}`;
  if (lockedOut(id)) return no("too-many-emails", 429);
  recordFailure(id); // five emails, then this address waits

  const b = await begin("send");
  if (b.kind === "down") return no("backend", 503);
  if (b.kind === "limited") return no("too-many-emails", 429);
  if (b.at.state.reset && Date.now() - b.at.state.reset.sentAt < RESEND_AFTER) return no("just-sent", 429);

  const code = newResetCode();
  const now = Date.now();
  const saved = await update(
    (s) => ({ ...s, reset: { hash: hashResetCode(code), exp: now + RESET_MINUTES * 60_000, sentAt: now } }),
    { from: b.at },
  );
  if (!saved.ok) return no("backend", 503);

  const sent = await mail(
    `${code} is your admin code`,
    [
      `Type this code on the admin page to choose a new PIN. It works once, for ${RESET_MINUTES} minutes.`,
      "If you didn't ask for it, ignore this email. Your PIN hasn't changed.",
    ],
    code,
  );
  if (!sent) return no("mail", 502);
  return Response.json({ ok: true });
}

async function confirm(ip: string, body: { code?: string; pin?: string; dropAuthenticator?: boolean }) {
  const id = `code:${ip}`;
  if (lockedOut(id)) return no("locked", 429);
  const pin = String(body.pin ?? "").trim();
  const code = String(body.code ?? "").replace(/\s/g, "");
  const problem = pinProblem(pin);
  if (problem) return no("weak-pin", 422, { message: problem });
  if (!/^\d{6}$/.test(code)) return no("bad-code", 401);

  const b = await begin("code");
  if (b.kind === "down") return no("backend", 503);
  if (b.kind === "limited") return no("paused", 429);
  if (!resetCodeOk(code, b.at.state)) {
    recordFailure(id);
    await slowDown();
    return no("bad-code", 401);
  }

  const drop = body.dropAuthenticator === true;
  const hash = hashPin(pin);
  const saved = await update(
    (s) => {
      if (!resetCodeOk(code, s)) return null; // used in the meantime
      // a new epoch signs out every other device
      const next = { epoch: s.epoch + 1, pin: hash, ...(s.totp && !drop ? { totp: s.totp } : {}) };
      return next;
    },
    { from: b.at, clear: ["pin", "code", "send"] },
  );
  if (!saved.ok) return saved.error === "down" ? no("backend", 503) : no("bad-code", 401);

  for (const k of [ip, id, `send:${ip}`]) clearFailures(k);
  const removed = drop && Boolean(b.at.state.totp);
  await mail("Your admin PIN was changed", [
    `The PIN for your portfolio admin was just changed with an emailed code${removed ? ", and the authenticator was turned off" : ""}. Every other device was signed out.`,
    "If that wasn't you, use Forgot PIN on the admin page now to take it back, and change your email password.",
  ]);

  // with an authenticator on, the email alone doesn't get anyone in
  if (saved.state.totp) return Response.json({ ok: true, signedIn: false });
  await startSession(saved.state);
  return Response.json({ ok: true, signedIn: true });
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return no("origin", 403);
  if (!adminConfigured()) return no("not-configured", 503);
  let body: { step?: string; code?: string; pin?: string; dropAuthenticator?: boolean };
  try {
    body = await req.json();
  } catch {
    return no("bad-json", 400);
  }
  const ip = await clientIp();
  if (body.step === "send") return send(ip);
  if (body.step === "confirm") return confirm(ip, body);
  return no("bad-step", 400);
}
