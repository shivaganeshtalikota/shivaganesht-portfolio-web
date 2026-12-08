import { cookies, headers } from "next/headers";
import {
  COOKIE,
  adminConfigured,
  clearFailures,
  createSession,
  lockedOut,
  recordFailure,
  sameOrigin,
  verifyPin,
  verifyTotp,
} from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const slow = () => new Promise((r) => setTimeout(r, 700 + Math.random() * 400));

export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ ok: false, error: "origin" }, { status: 403 });
  if (!adminConfigured()) return Response.json({ ok: false, error: "not-configured" }, { status: 503 });

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  if (lockedOut(ip)) return Response.json({ ok: false, error: "locked" }, { status: 429 });

  let body: { pin?: string; code?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "bad-json" }, { status: 400 });
  }
  const pin = String(body.pin ?? "").trim();
  const code = String(body.code ?? "").replace(/\s/g, "");

  // check both every time so timing doesn't say which one was wrong
  const pinOk = verifyPin(pin);
  const codeOk = verifyTotp(code);
  if (!pinOk || !codeOk) {
    recordFailure(ip);
    await slow();
    return Response.json({ ok: false, error: "invalid" }, { status: 401 });
  }

  clearFailures(ip);
  const s = createSession();
  (await cookies()).set(COOKIE, s.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: s.maxAge,
  });
  return Response.json({ ok: true });
}
