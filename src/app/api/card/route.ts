import { BOT } from "@/lib/bots";
import { contactCard, makePass, passIsGood } from "@/lib/contact-card";

/* POST: a tap on "Save my contact" asks for a pass (see lib/contact-card.ts).
   GET:  the card itself. With a pass it has the phone number. Without one it
         has only what the site already shows: name, role, email, website.
   Nothing here may be stored or listed by anyone. */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PRIVATE = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
  "Referrer-Policy": "no-referrer",
};

const isBot = (req: Request) => {
  const ua = req.headers.get("user-agent") ?? "";
  return !ua || BOT.test(ua);
};

// The browser says itself that the request comes from this site. Stricter
// than the visit counter: a request that doesn't say so is turned away.
function fromThisSite(req: Request) {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return false;
  try {
    return new URL(req.headers.get("origin") ?? "").host === req.headers.get("host");
  } catch {
    return false;
  }
}

const taps = new Map<string, { n: number; until: number }>();
function tooMany(req: Request) {
  const id = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const now = Date.now();
  if (taps.size > 5000) for (const [k, v] of taps) if (v.until < now) taps.delete(k);
  const t = taps.get(id);
  if (!t || t.until < now) {
    taps.set(id, { n: 1, until: now + 600_000 });
    return false;
  }
  return ++t.n > 12;
}

export async function POST(req: Request) {
  const no = (status: number) => Response.json({ ok: false }, { status, headers: PRIVATE });
  if (isBot(req) || !fromThisSite(req)) return no(403);
  if (tooMany(req)) return no(429);
  const pass = makePass();
  return pass ? Response.json({ ok: true, pass }, { headers: PRIVATE }) : no(503);
}

export async function GET(req: Request) {
  const pass = new URL(req.url).searchParams.get("p") ?? "";
  const full = !isBot(req) && passIsGood(pass);
  return new Response(contactCard(full), {
    headers: {
      ...PRIVATE,
      "Content-Type": "text/vcard; charset=utf-8",
      // inline: an iPhone then opens its "Create New Contact" sheet right away
      "Content-Disposition": 'inline; filename="shiva-ganesh-talikota.vcf"',
    },
  });
}
