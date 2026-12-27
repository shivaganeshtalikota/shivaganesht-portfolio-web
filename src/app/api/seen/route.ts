import crypto from "node:crypto";
import { after } from "next/server";
import { sameOrigin } from "@/lib/admin-auth";
import { callBackend } from "@/lib/backend";

/* The site's own visit counter. Browsers send one small message per page view
   or button tap (src/lib/track.ts); this turns it into a row in the "Visits"
   tab of the leads sheet, which /admin adds up.

   No IP address or name is stored. "Visitor" is a keyed hash of the address
   and browser that changes every day, so it can count people within a day and
   nothing else. Always answers 204: a visitor never waits for, or sees, this. */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EVENTS = new Set(["view", "whatsapp", "call", "quote", "form", "work"]);
const BOT =
  /(?<!cu)bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp\/|headless|lighthouse|pagespeed|gtmetrix|monitor|curl|wget|python|axios|node-fetch|undici|okhttp|go-http/i;

// Only the live site counts. Local builds and previews share its settings and
// would otherwise write test visits into the real sheet.
const enabled = () => process.env.VERCEL_ENV === "production" || process.env.COUNT_VISITS === "1";

const PATH = /^\/[a-z0-9/_-]{0,79}$/i;
const path = (v: unknown) => (typeof v === "string" && PATH.test(v) ? (v.replace(/\/+$/, "") || "/").toLowerCase() : "");
const tag = (v: unknown) =>
  typeof v === "string"
    ? v.toLowerCase().replace(/[^\p{L}\p{N}._ -]/gu, "").trim().slice(0, 60)
    : "";

// the same place under different host names
const HOSTS: [RegExp, string][] = [
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)(facebook\.com|fb\.me)$/, "facebook"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "whatsapp"],
  [/(^|\.)google\.[a-z.]+$/, "google"],
  [/(^|\.)(t\.co|x\.com|twitter\.com)$/, "x"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
  [/(^|\.)(chatgpt\.com|openai\.com)$/, "chatgpt"],
];
const place = (v: string) => HOSTS.find(([re]) => re.test(v))?.[1] ?? v.replace(/^www\./, "");

type Visit = Record<string, string | number | boolean>;

/* Rows wait here for a moment so a burst of visitors becomes one call to the
   sheet, not one each: the contact form uses the same backend. */
const queue: Visit[] = [];
let flushing = false;

async function flush() {
  if (flushing) return;
  flushing = true;
  try {
    await new Promise((r) => setTimeout(r, 1200));
    while (queue.length) await callBackend("visits", { visits: queue.splice(0, 50) }, 20000);
  } finally {
    flushing = false;
  }
}

const seen = new Map<string, { n: number; until: number }>();
function tooMany(id: string) {
  const now = Date.now();
  if (seen.size > 5000) for (const [k, v] of seen) if (v.until < now) seen.delete(k);
  const s = seen.get(id);
  if (!s || s.until < now) {
    seen.set(id, { n: 1, until: now + 600_000 });
    return false;
  }
  return ++s.n > 80;
}

export async function POST(req: Request) {
  const done = () => new Response(null, { status: 204 });
  if (!enabled() || !sameOrigin(req)) return done();

  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return done();

  let b: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > 2000) return done();
    b = JSON.parse(text);
  } catch {
    return done();
  }
  const event = String(b?.event ?? "");
  const at = path(b?.path);
  if (!EVENTS.has(event) || !at || at.startsWith("/admin")) return done();

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const day = Math.floor((Date.now() + 19_800_000) / 86_400_000); // India time
  const visitor = crypto
    .createHmac("sha256", process.env.CONTACT_SECRET ?? "visits")
    .update(`${day}|${ip}|${ua}`)
    .digest("hex")
    .slice(0, 12);
  if (tooMany(visitor) || queue.length > 500) return done();

  let city = "";
  try {
    city = decodeURIComponent(req.headers.get("x-vercel-ip-city") ?? "");
  } catch {}

  queue.push({
    event,
    path: at,
    landed: path(b.landed) || at,
    source: place(tag(b.source)) || "direct",
    medium: tag(b.medium),
    campaign: tag(b.campaign),
    content: tag(b.content),
    device: /ipad|tablet/i.test(ua) ? "Tablet" : /mobi|android|iphone/i.test(ua) ? "Phone" : "Computer",
    city: city.slice(0, 60),
    country: (req.headers.get("x-vercel-ip-country") ?? "").slice(0, 2),
    visitor,
    opened: b.opened === true,
    detail: typeof b.detail === "string" ? b.detail.slice(0, 60) : "",
    at: Date.now(),
  });
  after(flush);
  return done();
}
