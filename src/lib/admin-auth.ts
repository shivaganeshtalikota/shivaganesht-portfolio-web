import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { readState, type AuthState } from "@/lib/admin-state";

/* /admin sign-in: a PIN, plus a 6-digit authenticator code once one has been
   set up in the Security tab. Forgot PIN mails a one-time code.

   ADMIN_PIN_HASH       scrypt:<salt hex>:<hash hex>   (scripts/admin-secrets.mjs)
                        the starting PIN; a forgot-PIN reset replaces it
   ADMIN_SESSION_SECRET random hex; signs sessions and encrypts the auth state
   CONTACT_SCRIPT_URL / CONTACT_SECRET   where that state is kept, see
                        lib/admin-state.ts */

export const COOKIE = "sg_admin";
const SESSION_HOURS = 12;

const eq = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

const sign = (payload: string) =>
  crypto.createHmac("sha256", process.env.ADMIN_SESSION_SECRET ?? "").update(payload).digest("base64url");

export function adminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PIN_HASH && process.env.ADMIN_SESSION_SECRET && process.env.CONTACT_SCRIPT_URL);
}

/* ── PIN ───────────────────────────────────────────────────────── */

const SCRYPT = { N: 16384, r: 8, p: 1 };

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16);
  return `scrypt:${salt.toString("hex")}:${crypto.scryptSync(pin, salt, 32, SCRYPT).toString("hex")}`;
}

export function verifyPin(pin: string, state: AuthState): boolean {
  const [algo, saltHex, hashHex] = (state.pin ?? process.env.ADMIN_PIN_HASH ?? "").split(/[:$]/);
  if (algo !== "scrypt" || !saltHex || !hashHex || !pin || pin.length > 64) return false;
  const got = crypto.scryptSync(pin, Buffer.from(saltHex, "hex"), 32, SCRYPT);
  const want = Buffer.from(hashHex, "hex");
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

/** 4 to 12 digits, and not one of the first few anybody would try. */
export function pinProblem(pin: string): string | null {
  if (!/^\d{4,12}$/.test(pin)) return "Use 4 to 12 digits.";
  const steps = [...pin].slice(1).map((d, i) => Number(d) - Number(pin[i]));
  if (steps.every((s) => s === steps[0]) && Math.abs(steps[0]) <= 1) return "That one is too easy to guess.";
  return null;
}

/* ── authenticator ─────────────────────────────────────────────── */

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function newTotpSecret(): string {
  let bits = 0;
  let val = 0;
  let out = "";
  for (const b of crypto.randomBytes(20)) {
    val = (val << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += B32[(val >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  return out;
}

function base32Decode(s: string): Buffer {
  let bits = 0;
  let val = 0;
  const out: number[] = [];
  for (const ch of s.toUpperCase().replace(/[^A-Z2-7]/g, "")) {
    val = (val << 5) | B32.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((val >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function hotp(key: Buffer, counter: number): string {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac("sha1", key).update(buf).digest();
  const o = h[h.length - 1] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, "0");
}

/** The 30-second step this code belongs to, or null. Codes at or before
    `last` were already used and don't count. */
export function matchTotp(code: string, secret: string, last = 0): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  const key = base32Decode(secret);
  const now = Math.floor(Date.now() / 30_000);
  let hit: number | null = null;
  for (const step of [now - 1, now, now + 1]) {
    if (eq(hotp(key, step), code) && step > last) hit = step;
  }
  return hit;
}

/* ── forgot-PIN code ───────────────────────────────────────────── */

export const RESET_MINUTES = 10;
export const newResetCode = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
export const hashResetCode = (code: string) => sign(`reset.${code}`);
export const resetCodeOk = (code: string, state: AuthState) =>
  Boolean(state.reset && state.reset.exp > Date.now() && eq(hashResetCode(code), state.reset.hash));

/* ── session ───────────────────────────────────────────────────── */

export async function startSession(state: AuthState) {
  const exp = Date.now() + SESSION_HOURS * 3600_000;
  const payload = `v2.${exp}.${state.epoch}.${crypto.randomBytes(9).toString("base64url")}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
}

function sessionEpoch(token: string | undefined): number | null {
  if (!token || !process.env.ADMIN_SESSION_SECRET) return null;
  const i = token.lastIndexOf(".");
  if (i < 0 || !eq(sign(token.slice(0, i)), token.slice(i + 1))) return null;
  const [v, exp, epoch] = token.split(".");
  return v === "v2" && Number(exp) > Date.now() ? Number(epoch) : null;
}

export async function isAdmin(): Promise<boolean> {
  const epoch = sessionEpoch((await cookies()).get(COOKIE)?.value);
  if (epoch === null) return false;
  if ((await readState())?.epoch === epoch) return true;
  // this server's copy may be a minute behind the one that issued the session
  return (await readState(true))?.epoch === epoch;
}

/* ── per-address brake ─────────────────────────────────────────────
   Stops one address using up the daily allowance everyone shares (that one is
   counted in the backend). In memory, so it's per server instance. */

const tries = new Map<string, { n: number; until: number }>();

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
}

export const lockedOut = (id: string) => (tries.get(id)?.until ?? 0) > Date.now();

export function recordFailure(id: string) {
  const t = tries.get(id) ?? { n: 0, until: 0 };
  t.n += 1;
  if (t.n >= 5) {
    t.until = Date.now() + 15 * 60_000;
    t.n = 0;
  }
  if (tries.size > 5000) tries.clear();
  tries.set(id, t);
}

export const clearFailures = (id: string) => void tries.delete(id);

export const slowDown = () => new Promise((r) => setTimeout(r, 700 + Math.random() * 400));

/* Mutating admin requests must come from this site. The cookie is
   SameSite=Strict too; this is the belt to that brace. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}
