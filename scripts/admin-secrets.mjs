/* Generate /admin credentials. Run:  node scripts/admin-secrets.mjs [PIN]
   Prints two Vercel env values. Add them as Sensitive and redeploy.

   ADMIN_PIN_HASH is only the starting PIN: once Forgot PIN has been used, the
   PIN chosen there wins. The authenticator is set up in /admin -> Security.
   A new ADMIN_SESSION_SECRET signs everyone out and shuts sign-in until
   Forgot PIN is used. Nothing is saved here. */
import crypto from "node:crypto";

const pin = process.argv[2] ?? String(crypto.randomInt(0, 1e6)).padStart(6, "0");
if (!/^\d{4,12}$/.test(pin)) throw new Error("PIN must be 4 to 12 digits");
const salt = crypto.randomBytes(16);
const hash = crypto.scryptSync(pin, salt, 32, { N: 16384, r: 8, p: 1 });

console.log(`PIN: ${pin}\n`);
console.log(`ADMIN_PIN_HASH=scrypt:${salt.toString("hex")}:${hash.toString("hex")}`);
console.log(`ADMIN_SESSION_SECRET=${crypto.randomBytes(32).toString("hex")}`);
