// The keyword map: the searches each page is written to answer, and a check that every word of each
// search really is on that page. Run it after a build:
//
//   npm run build && node scripts/keywords.mjs
//
// The phrases come from Google's own suggestions and Google Trends for India (Dec 2026) and from
// Search Console, not from guesses. "Covered" means the page can match the search. It does not mean
// the page ranks for it: only Search Console shows that.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", ".next/server/app");
if (!fs.existsSync(app)) throw new Error("Build the site first: npm run build");

const MAP = {
  "/": ["shiva ganesh talikota", "shivaganesh talikota matrixo", "product engineer hyderabad"],
  "/hire": [
    "website design hyderabad", "website design in hyderabad", "website design services in hyderabad", "best website design hyderabad",
    "website designer in hyderabad", "freelance website designer hyderabad", "freelance website designer in hyderabad",
    "website developer in hyderabad", "freelance website developer in hyderabad", "freelance web developer hyderabad", "web developer in hyderabad",
    "website design and development in hyderabad", "website for small business", "website design for small business", "website for shop",
    "website design for clinic", "website for coaching centre", "website for builders", "website for restaurant", "one page website",
    "online store website hyderabad", "booking website", "website developer secunderabad", "website designer telangana",
  ],
  "/te": ["హైదరాబాద్‌లో వెబ్‌సైట్ డిజైన్", "వెబ్‌సైట్‌కు ఎంత ఖర్చు", "వ్యాపారానికి వెబ్‌సైట్"],
  "/guides": ["website guides small business hyderabad", "website cost hyderabad", "add your shop on google maps"],
  "/guides/website-cost-in-hyderabad": [
    "website cost in hyderabad", "website design cost in hyderabad", "website cost in india", "website price in india", "website cost for small business",
    "website cost per year", "how much does a website cost", "how much does a website cost in india", "how much does a website cost for a small business",
    "how much does a website cost per year", "one page website cost", "online store website cost", "domain price in india", "domain and hosting price in india", "domain and hosting cost",
  ],
  "/guides/add-your-shop-on-google-maps": [
    "how to add my shop in google maps", "how to add my shop on google maps free", "how to add business in google maps", "how to add business in google maps for free",
    "how to get my business on google maps", "google business profile verification", "google business profile verification video", "google business profile verification time",
    "my business is not showing on google maps", "google review qr code",
  ],
  "/guides/how-to-choose-a-website-developer": [
    "how to choose a website developer", "how to choose a website designer", "questions to ask website developer", "questions to ask your website developer",
    "questions to ask website designer", "freelancer or agency for website", "website developer advance payment",
  ],
  "/guides/do-i-need-a-website-for-my-business": [
    "do i need a website for my business", "do i need a website for my small business", "is a website necessary for a business", "instagram vs website", "website or instagram for business",
    "is google business profile enough",
  ],
  "/guides/what-a-business-website-should-include": [
    "what should a business website include", "what does a business website need", "small business website checklist", "small business website examples", "how many pages should a website have",
    "website for clinic", "website for coaching centre", "website for salon",
  ],
  "/work-with-me": ["ai speaker hyderabad", "hire ai speaker", "ai workshop for students", "agentic ai speaker", "hire ai engineer hyderabad"],
  "/speaking": ["ai speaker in hyderabad", "github copilot speaker", "shiva ganesh talikota microsoft"],
  "/speaking-kit": ["shiva ganesh talikota speaker bio", "shiva ganesh talikota headshots"],
  "/about": ["who is shiva ganesh talikota", "shiva ganesh talikota matrixo founder"],
  "/projects": ["shiva ganesh talikota projects", "phone revive website", "vipl constructions website"],
};

// small joining words say nothing about whether a page answers the search
const SKIP = new Set(["a", "an", "the", "in", "on", "of", "for", "to", "is", "my", "your", "i", "vs", "or", "and", "who", "best", "with"]);
const words = (s) => s.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{M}\p{N}\u200c]+/gu, " ").trim().split(" ");
const same = (w, have) => have.has(w) || have.has(`${w}s`) || (w.endsWith("s") && have.has(w.slice(0, -1)));

let ok = 0;
let all = 0;
for (const [url, phrases] of Object.entries(MAP)) {
  const file = path.join(app, url === "/" ? "index.html" : `${url}.html`);
  if (!fs.existsSync(file)) {
    console.log(`${url}: no built page`);
    continue;
  }
  const html = fs.readFileSync(file, "utf8");
  const head = [...html.matchAll(/<title>([^<]*)|name="description" content="([^"]*)/g)].map((m) => m[1] ?? m[2]).join(" ");
  const text = html.replace(/<(script|style|template)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
  const have = new Set(words(`${head} ${text}`));
  const missing = phrases.map((p) => [p, words(p).filter((w) => !SKIP.has(w) && !same(w, have))]).filter(([, m]) => m.length);
  all += phrases.length;
  ok += phrases.length - missing.length;
  console.log(`${url}: ${phrases.length - missing.length} of ${phrases.length}`);
  for (const [p, m] of missing) console.log(`   not covered: "${p}" (missing ${m.join(", ")})`);
}
console.log(`\n${ok} of ${all} searches covered on ${Object.keys(MAP).length} pages.`);
