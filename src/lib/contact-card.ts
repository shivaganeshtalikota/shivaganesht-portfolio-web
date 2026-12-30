import "server-only";
import crypto from "node:crypto";
import { CONTACT_PHOTO } from "@/data/contact-photo";
import { SITE, SOCIALS } from "@/data/site";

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

/* vCard lines may be 75 bytes at most; the rest continues on lines that start
   with a space. Never cuts a character in half. */
function fold(line: string): string {
  const out: string[] = [];
  let cur = "";
  let size = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (size + n > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = "";
      size = 0;
    }
    cur += ch;
    size += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}

/* What I do, in the department field, next to the job title. Android's contact
   search covers it, so "website" or "AI" finds me. */
const WHAT_I_DO = "Websites, Apps & AI";

/* The words someone would type when they need me months later and have
   forgotten my name. Android searches notes. Reports about iPhone differ, so the
   main words are in WHAT_I_DO too. Only things the site already offers. */
const NOTE = [
  "Call or message me when you need a website, an app, an AI tool or a speaker.",
  "",
  "FOR YOUR BUSINESS",
  "Business websites, landing pages, online stores, booking systems, web apps, dashboards, AI chat assistants, Google and SEO setup. Free quote within 24 hours.",
  "",
  "FOR COLLEGES AND EVENTS",
  "Talks and workshops on AI, agentic AI and building products.",
  "",
  "SEARCH WORDS",
  "website developer, web designer, web developer, app developer, software developer, freelancer, AI engineer, AI developer, chatbot, ecommerce, tech speaker, keynote, guest lecture, workshop, mentor, startup founder, Hyderabad",
].join("\n");

/* vCard 3.0, the version both iPhone and Android read without trouble. */
export function contactCard(withPhone: boolean): string {
  const words = SITE.name.split(" ");
  const last = words.pop() ?? "";
  const [city, country] = SITE.location.split(", ");
  const tel = withPhone ? phone() : "";
  const social = (label: string) => SOCIALS.find((s) => s.label === label)?.href ?? "";
  // iPhone shows these names above the links; Android shows the links alone.
  const links: [string, string][] = [
    ["Portfolio", SITE.url],
    ["Get a website quote", `${SITE.url}/hire`],
    ["WhatsApp me", tel && `https://wa.me/${tel.slice(1)}`],
    ["Invite me to speak", `${SITE.url}/work-with-me`],
    ["Book a call", SITE.topmate],
    ["LinkedIn", social("LinkedIn")],
    ["Instagram", social("Instagram")],
    [SITE.company, SITE.companyUrl],
  ];
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${esc(last)};${esc(words.join(" "))};;;`,
    `FN:${esc(SITE.name)}`,
    `ORG:${esc(SITE.company)};${esc(WHAT_I_DO)}`,
    `TITLE:${esc(SITE.role)}`,
    ...(tel ? [`TEL;TYPE=CELL,VOICE:${tel}`] : []),
    `EMAIL;TYPE=INTERNET:${SITE.email}`,
    ...links
      .filter(([, url]) => url)
      .flatMap(([label, url], i) => [`item${i + 1}.URL:${url}`, `item${i + 1}.X-ABLabel:${esc(label)}`]),
    `ADR;TYPE=WORK:;;;${esc(city ?? "")};Telangana;;${esc(country ?? "")}`,
    `NOTE:${esc(NOTE)}`,
    `PHOTO;ENCODING=b;TYPE=JPEG:${CONTACT_PHOTO}`,
    "END:VCARD",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
