import crypto from "node:crypto";
import { cookies } from "next/headers";

/* /admin sign-in: a PIN and a 6-digit authenticator code, both required.

   ADMIN_PIN_HASH       scrypt:<salt hex>:<hash hex>   (scripts/admin-secrets.mjs)
   ADMIN_TOTP_SECRETS   up to 3 base32 secrets, comma separated, one per device
   ADMIN_SESSION_SECRET random hex, signs the session cookie

   Changing ADMIN_SESSION_SECRET signs every device out. */

export const COOKIE = "sg_admin";
const SESSION_HOURS = 12;

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function base32Decode(s: string): Buffer {
  const clean = s.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let val = 0;
  const out: number[] = [];
  for (const ch of clean) {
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

const eq = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// a code can be used once per device, per server instance
const lastUsed = new Map<number, number>();

export function verifyTotp(code: string): boolean {
  if (!/^\d{6}$/.test(code)) return false;
  const secrets = (process.env.ADMIN_TOTP_SECRETS ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 3);
  const step = Math.floor(Date.now() / 30000);
  let ok = false;
  secrets.forEach((s, i) => {
    const key = base32Decode(s);
    for (const w of [-1, 0, 1]) {
      const c = step + w;
      if (eq(hotp(key, c), code) && (lastUsed.get(i) ?? -1) < c) {
        lastUsed.set(i, c);
        ok = true;
      }
    }
  });
  return ok;
}

export function verifyPin(pin: string): boolean {
  const [algo, saltHex, hashHex] = (process.env.ADMIN_PIN_HASH ?? "").split(/[:$]/);
  if (algo !== "scrypt" || !saltHex || !hashHex || !pin || pin.length > 64) return false;
  const got = crypto.scryptSync(pin, Buffer.from(saltHex, "hex"), 32, { N: 16384, r: 8, p: 1 });
  const want = Buffer.from(hashHex, "hex");
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

const sign = (payload: string) =>
  crypto.createHmac("sha256", process.env.ADMIN_SESSION_SECRET ?? "").update(payload).digest("base64url");

export function createSession(): { value: string; maxAge: number } {
  const exp = Date.now() + SESSION_HOURS * 3600_000;
  const payload = `v1.${exp}.${crypto.randomBytes(9).toString("base64url")}`;
  return { value: `${payload}.${sign(payload)}`, maxAge: SESSION_HOURS * 3600 };
}

export function verifySession(token: string | undefined): boolean {
  if (!token || !process.env.ADMIN_SESSION_SECRET) return false;
  const i = token.lastIndexOf(".");
  if (i < 0) return false;
  const payload = token.slice(0, i);
  if (!eq(sign(payload), token.slice(i + 1))) return false;
  const exp = Number(payload.split(".")[1]);
  return Number.isFinite(exp) && exp > Date.now();
}

export async function isAdmin(): Promise<boolean> {
  return verifySession((await cookies()).get(COOKIE)?.value);
}

export function adminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PIN_HASH && process.env.ADMIN_TOTP_SECRETS && process.env.ADMIN_SESSION_SECRET);
}

/* Brute-force brake: 5 wrong tries from one address locks it for 15 minutes
   (per server instance), on top of a slow response to every failure. */
const tries = new Map<string, { n: number; until: number }>();

export function lockedOut(ip: string): boolean {
  const t = tries.get(ip);
  return Boolean(t && t.until > Date.now());
}

export function recordFailure(ip: string) {
  const t = tries.get(ip) ?? { n: 0, until: 0 };
  t.n += 1;
  if (t.n >= 5) {
    t.until = Date.now() + 15 * 60_000;
    t.n = 0;
  }
  tries.set(ip, t);
  if (tries.size > 5000) tries.clear();
}

export function clearFailures(ip: string) {
  tries.delete(ip);
}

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
