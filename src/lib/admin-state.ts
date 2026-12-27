import crypto from "node:crypto";
import { callBackend } from "@/lib/backend";

/* What /admin sign-in has to remember: the PIN hash, the authenticator key and
   a pending forgot-PIN code. It lives in the Apps Script backend, encrypted
   here first with a key derived from ADMIN_SESSION_SECRET, so the script only
   stores a string it can't read.

   Losing or changing ADMIN_SESSION_SECRET makes the stored state unreadable.
   Sign-in then stays shut until a forgot-PIN code is used. */

export type AuthState = {
  /** goes up whenever access changes; sessions from an older epoch are dead */
  epoch: number;
  /** set by forgot-PIN; until then ADMIN_PIN_HASH is the PIN */
  pin?: string;
  totp?: { secret: string; addedAt: number; last: number };
  reset?: { hash: string; exp: number; sentAt: number };
  /** the old state couldn't be read: only a forgot-PIN code opens this */
  locked?: true;
};

type Loaded = { state: AuthState; rev: number };

const secret = () => process.env.ADMIN_SESSION_SECRET ?? "";
const keyFor = (use: string) => Buffer.from(crypto.hkdfSync("sha256", secret(), "sg-admin", use, 32));

export function seal(value: unknown, use: string): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", keyFor(use), iv);
  const body = Buffer.concat([c.update(JSON.stringify(value), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}

export function unseal<T>(sealed: string, use: string): T | null {
  try {
    const b = Buffer.from(sealed, "base64url");
    const d = crypto.createDecipheriv("aes-256-gcm", keyFor(use), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8")) as T;
  } catch {
    return null;
  }
}

function parse(raw: string): AuthState {
  if (!raw) return { epoch: 0 };
  return unseal<AuthState>(raw, "state") ?? { epoch: Date.now(), locked: true };
}

/* Shared across this server's routes. Only used for "is this session still
   good" and "does the form need a code box"; every sign-in reads it fresh. */
const FRESH_MS = 60_000;
const mem = globalThis as typeof globalThis & { __sgAdmin?: { at: number; state: AuthState } };
const remember = (state: AuthState) => {
  mem.__sgAdmin = { at: Date.now(), state };
};

async function load(): Promise<Loaded | null> {
  const r = await callBackend<{ state?: string; rev?: number }>("authGet");
  if (!r.ok) return null;
  const state = parse(r.state ?? "");
  remember(state);
  return { state, rev: r.rev ?? 0 };
}

/** Current state, up to a minute old. Null when the backend can't be reached. */
export async function readState(force = false): Promise<AuthState | null> {
  const m = mem.__sgAdmin;
  if (!force && m && Date.now() - m.at < FRESH_MS) return m.state;
  return (await load())?.state ?? null;
}

export type Bucket = "pin" | "code" | "send";
const DAY = 86_400_000;
const LIMITS: Record<Bucket, number> = {
  pin: 10, // wrong sign-ins a day before the PIN stops working
  code: 10, // forgot-PIN codes typed a day
  send: 8, // forgot-PIN emails a day
};

/** Count an attempt, then hand back fresh state to check it against. */
export async function begin(
  bucket: Bucket,
): Promise<{ kind: "ok"; at: Loaded } | { kind: "limited"; retryAt: number } | { kind: "down" }> {
  const r = await callBackend<{ allowed?: boolean; retryAt?: number; state?: string; rev?: number }>("authBegin", {
    bucket,
    max: LIMITS[bucket],
    windowMs: DAY,
  });
  if (!r.ok) return { kind: "down" };
  if (!r.allowed) return { kind: "limited", retryAt: r.retryAt ?? Date.now() + DAY };
  const state = parse(r.state ?? "");
  remember(state);
  return { kind: "ok", at: { state, rev: r.rev ?? 0 } };
}

/** Change the state. `change` runs again on the new state if another request
    saved first; returning null from it gives up. */
export async function update(
  change: (s: AuthState) => AuthState | null,
  opts: { from?: Loaded; clear?: Bucket[] } = {},
): Promise<{ ok: true; state: AuthState } | { ok: false; error: "refused" | "down" }> {
  let at = opts.from ?? null;
  for (let i = 0; i < 4; i++) {
    at ??= await load();
    if (!at) return { ok: false, error: "down" };
    const next = change(structuredClone(at.state));
    if (!next) return { ok: false, error: "refused" };
    const r = await callBackend("authSave", { state: seal(next, "state"), rev: at.rev, clear: opts.clear ?? [] });
    if (r.ok) {
      remember(next);
      return { ok: true, state: next };
    }
    if (r.error !== "conflict") return { ok: false, error: "down" };
    at = null;
  }
  return { ok: false, error: "down" };
}

/** Email me. The address is fixed inside the script. */
export async function mail(subject: string, lines: string[], code?: string): Promise<boolean> {
  const p = (t: string) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.55;color:#333">${t}</p>`;
  const html =
    `<div style="font-family:Arial,Helvetica,sans-serif;max-width:440px;padding:8px">` +
    (code
      ? `<p style="margin:0 0 18px;font-size:34px;letter-spacing:8px;font-weight:700;color:#111">${code}</p>`
      : "") +
    lines.map(p).join("") +
    `</div>`;
  const r = await callBackend("notify", { subject, text: [...(code ? [code] : []), ...lines].join("\n\n"), html }, 15_000);
  return r.ok;
}
