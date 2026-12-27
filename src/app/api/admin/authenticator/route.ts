import { renderSVG } from "uqr";
import { isAdmin, matchTotp, newTotpSecret, sameOrigin, slowDown, startSession } from "@/lib/admin-auth";
import { begin, mail, seal, unseal, update } from "@/lib/admin-state";

/* The authenticator app, from the Security tab.
   POST    -> a new key as a QR code. Nothing is saved yet.
   PUT     -> the first code from the app proves the scan worked; turn it on.
   DELETE  -> turn it off, with a current code. */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const no = (error: string, status: number) => Response.json({ ok: false, error }, { status });
const digits = (v: unknown) => String(v ?? "").replace(/\s/g, "");

type Draft = { secret: string; exp: number };

async function guard(req: Request) {
  if (!sameOrigin(req)) return no("origin", 403);
  if (!(await isAdmin())) return no("unauthorised", 401);
  return null;
}

export async function POST(req: Request) {
  const stop = await guard(req);
  if (stop) return stop;
  const secret = newTotpSecret();
  const uri = `otpauth://totp/${encodeURIComponent("Shiva Portfolio:Admin")}?secret=${secret}&issuer=${encodeURIComponent("Shiva Portfolio")}&digits=6&period=30`;
  return Response.json(
    {
      ok: true,
      uri,
      key: secret.match(/.{4}/g)!.join(" "),
      qr: `data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(uri, { border: 2 }))}`,
      draft: seal({ secret, exp: Date.now() + 15 * 60_000 } satisfies Draft, "draft"),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function PUT(req: Request) {
  const stop = await guard(req);
  if (stop) return stop;
  const b = (await req.json().catch(() => ({}))) as { draft?: string; code?: string };
  const draft = unseal<Draft>(String(b.draft ?? ""), "draft");
  if (!draft || draft.exp < Date.now()) return no("expired", 410);
  const step = matchTotp(digits(b.code), draft.secret);
  if (step === null) return no("bad-code", 401);

  const saved = await update((s) =>
    s.totp ? null : { ...s, epoch: s.epoch + 1, totp: { secret: draft.secret, addedAt: Date.now(), last: step } },
  );
  if (!saved.ok) return saved.error === "refused" ? no("already-on", 409) : no("backend", 503);
  await startSession(saved.state); // everyone else has to sign in again, with a code
  await mail("Authenticator turned on", [
    "Your portfolio admin now asks for a code from your authenticator app as well as the PIN.",
    "If that wasn't you, use Forgot PIN on the admin page and tick the box about the authenticator.",
  ]);
  return Response.json({ ok: true });
}

export async function DELETE(req: Request) {
  const stop = await guard(req);
  if (stop) return stop;
  const code = digits(((await req.json().catch(() => ({}))) as { code?: string }).code);
  const b = await begin("pin");
  if (b.kind === "down") return no("backend", 503);
  if (b.kind === "limited") return no("paused", 429);
  const { totp } = b.at.state;
  if (!totp) return Response.json({ ok: true });
  if (matchTotp(code, totp.secret, totp.last) === null) {
    await slowDown();
    return no("bad-code", 401);
  }
  const saved = await update(
    (s) => {
      if (s.epoch !== b.at.state.epoch) return null;
      const { totp: _gone, ...rest } = s;
      return { ...rest, epoch: s.epoch + 1 };
    },
    { from: b.at, clear: ["pin"] },
  );
  if (!saved.ok) return no("backend", 503);
  await startSession(saved.state);
  await mail("Authenticator turned off", [
    "Your portfolio admin is back to the PIN on its own.",
    "If that wasn't you, use Forgot PIN on the admin page now.",
  ]);
  return Response.json({ ok: true });
}
