import "server-only";
import crypto from "node:crypto";
import { SITE } from "@/data/site";

/* The contact card behind "Save my contact" on /links.

   The phone number is not in the code or on any page. It lives only in the
   CONTACT_PHONE setting on the server, and leaves it only inside a card that
   was opened with a pass from this file. A pass is given to a tap on the
   button and stops working after two minutes, so there is no address a
   crawler could find, follow or keep that leads to the number. */

const PASS_SECONDS = 120;

const phone = () => {
  const digits = (process.env.CONTACT_PHONE ?? "").replace(/\D/g, "");
  return digits.length >= 10 ? `+${digits.length === 10 ? `91${digits}` : digits}` : "";
};
const secret = () => process.env.ADMIN_SESSION_SECRET || process.env.CONTACT_SECRET || "";

const sign = (until: string) => crypto.createHmac("sha256", secret()).update(`contact-card|${until}`).digest("base64url").slice(0, 32);

/* Empty when the number or the secret isn't set up: then there is only the
   public card. */
export function makePass(now = Date.now()): string {
  if (!phone() || !secret()) return "";
  const until = Math.floor(now / 1000 + PASS_SECONDS).toString(36);
  return `${until}.${sign(until)}`;
}

export function passIsGood(pass: string, now = Date.now()): boolean {
  const [until, mark, extra] = pass.split(".");
  if (!until || !mark || extra !== undefined || !secret()) return false;
  const want = Buffer.from(sign(until));
  const got = Buffer.from(mark);
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return false;
  const left = parseInt(until, 36) - now / 1000;
  return left > 0 && left <= PASS_SECONDS + 1;
}

const esc = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

/* vCard 3.0, the version both iPhone and Android read without trouble. */
export function contactCard(withPhone: boolean): string {
  const words = SITE.name.split(" ");
  const last = words.pop() ?? "";
  const [city, country] = SITE.location.split(", ");
  const tel = withPhone ? phone() : "";
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${esc(last)};${esc(words.join(" "))};;;`,
    `FN:${esc(SITE.name)}`,
    `ORG:${esc(SITE.company)}`,
    `TITLE:${esc(SITE.role)}`,
    ...(tel ? [`TEL;TYPE=CELL,VOICE:${tel}`] : []),
    `EMAIL;TYPE=INTERNET:${SITE.email}`,
    `URL:${SITE.url}`,
    `ADR;TYPE=WORK:;;;${esc(city ?? "")};;;${esc(country ?? "")}`,
    "END:VCARD",
    "",
  ].join("\r\n");
}
