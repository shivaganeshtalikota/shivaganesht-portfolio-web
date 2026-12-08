/* Generate /admin credentials. Run:  node scripts/admin-secrets.mjs [PIN]
   Prints the three Vercel env values plus one authenticator key per device.
   Put the env values in Vercel (Sensitive), redeploy, then add each key to an
   authenticator app (Google Authenticator, Authy, 1Password...) by scanning
   the otpauth link as a QR code or typing the key in. Nothing is saved. */
import crypto from "node:crypto";

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const b32 = (buf) => {
  let bits = 0, val = 0, out = "";
  for (const b of buf) {
    val = (val << 8) | b;
    bits += 8;
    while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; }
  }
  return bits > 0 ? out + B32[(val << (5 - bits)) & 31] : out;
};

const pin = process.argv[2] ?? String(crypto.randomInt(0, 1e6)).padStart(6, "0");
if (!/^\d{4,12}$/.test(pin)) throw new Error("PIN must be 4 to 12 digits");
const salt = crypto.randomBytes(16);
const hash = crypto.scryptSync(pin, salt, 32, { N: 16384, r: 8, p: 1 });
const devices = ["Phone", "Laptop", "Backup"];
const keys = devices.map(() => b32(crypto.randomBytes(20)));

console.log(`PIN: ${pin}\n`);
console.log(`ADMIN_PIN_HASH=scrypt:${salt.toString("hex")}:${hash.toString("hex")}`);
console.log(`ADMIN_TOTP_SECRETS=${keys.join(",")}`);
console.log(`ADMIN_SESSION_SECRET=${crypto.randomBytes(32).toString("hex")}\n`);
keys.forEach((k, i) => {
  const label = encodeURIComponent(`Shiva Portfolio Admin:${devices[i]}`);
  console.log(`${devices[i]}: ${k}\n  otpauth://totp/${label}?secret=${k}&issuer=Shiva%20Portfolio&digits=6&period=30`);
});
