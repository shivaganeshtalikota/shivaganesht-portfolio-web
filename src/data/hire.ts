import { SITE } from "@/data/site";
import type { PackageKey, PackageText } from "@/lib/site-config";

/* Content for the /hire page, shared with llms.txt and the structured
   data so what answer engines read matches what visitors see. */

/* WhatsApp and call number, digits only with country code, e.g. 919876543210.
   Empty hides every WhatsApp and call button. */
export const PHONE: string = "918297024365";
export const PHONE_LABEL = PHONE.replace(/^91(\d{5})(\d{5})$/, "+91 $1 $2");

/* The message is already typed when WhatsApp opens; they only press send. */
export const WA_DEFAULT = "Hi Shiva, I saw your page and I'd like a free quote for a website for my business.";
export const waLink = (message: string = WA_DEFAULT) => `https://wa.me/${PHONE}?text=${encodeURIComponent(message)}`;

type HireSettings = {
  showPrices: boolean;
  prices: Record<PackageKey, string>;
  packages: Record<PackageKey, PackageText>;
  hiddenWork: string[];
  faq: [string, string][];
};

/* The page's own words. Any of them can be replaced from /admin; words
   between *asterisks* in the headline get the accent colour. */
export const HIRE_HEADLINE = "Get a website that brings customers to *your WhatsApp.*";
export const HIRE_INTRO =
  "I'm Shiva Ganesh, a freelance website designer and developer in Hyderabad. One-page site live in 24 hours, full website in 1 to 2 weeks. You deal with me directly.";
export const HIRE_BUTTON = "Get a free quote";

export const WORK = [
  {
    img: "phonerevive",
    name: "Phone Revive",
    kind: "Phone repair shop, Secunderabad",
    what: "Customers search their phone model, see the repair price and book a repair or a callback in a few taps.",
    url: "https://www.phonerevive.in",
  },
  {
    img: "vipl",
    name: "VIPL Constructions",
    kind: "Civil construction firm, Hyderabad",
    what: "Services, ongoing projects and a free-quote flow that turns visitors into site enquiries.",
    url: "https://www.viplconstructions.com",
  },
  {
    img: "thk",
    name: "Talikota Hari Krishna",
    kind: "Official site of a public figure",
    what: "Bilingual, English and Telugu, with media, news and a public-facing profile on its own domain.",
    url: "https://www.talikotaharikrishna.com",
  },
  {
    img: "itdp",
    name: "iTDP Telangana",
    kind: "IT wing of a political party",
    what: "Rebuilt from scratch: programmes, a photo archive and a poster maker supporters actually use.",
    url: "https://itdptelangana.com",
  },
  {
    img: "afterself",
    name: "Afterself",
    kind: "My own AI product",
    what: "An AI app in six Indian languages with sign-in, encryption and UPI and card payments.",
    url: "https://afterself-pink.vercel.app",
  },
  {
    img: "matrixo",
    name: "matriXO",
    kind: "My EdTech company",
    what: "Events, registrations and sign-in for 2,000+ students, running at 99.9% uptime.",
    url: "https://matrixo.in",
  },
];

export const PAINS = [
  "People search for what you sell, and find your competitor first.",
  "Your current site looks broken on a phone, loads slowly, or doesn't exist.",
  "An agency quoted you months and a big number for a simple site.",
  "The last developer took the advance and stopped replying.",
];

export const PROMISES = [
  ["Written quote in 24 hours", "Itemised, so you know exactly what you're paying for before you pay anything."],
  ["A live preview from week one", "You watch the site come together on a real link and give feedback as it grows."],
  [
    "Built for phones first",
    "Most of your customers will see it on a phone, so that's where it's designed and tested.",
  ],
  ["Found on Google", "Page titles, a sitemap, fast loading and your Google Business Profile, set up properly."],
  [
    "Leads straight to you",
    "WhatsApp, call and enquiry buttons that land in your phone and inbox the moment someone asks.",
  ],
  ["You own everything", "Domain, hosting, code and logins are in your name. No lock-in, ever."],
  ["Pay in milestones", "Part to start, the rest as the work is done and you've seen it."],
  ["Support after launch", "30 days of free fixes, then help whenever you need a change."],
];

export const PACKAGES = [
  {
    key: "launch" as const,
    name: "Launch",
    for: "Shops, clinics, coaches, freelancers",
    line: "A one-page site that makes the phone ring.",
    items: [
      "One fast, mobile-first page, live in 24 hours",
      "WhatsApp, call and enquiry buttons",
      "Google Maps and Business Profile",
      "Domain and hosting set up in your name",
    ],
  },
  {
    key: "business" as const,
    name: "Business",
    for: "Builders, schools, agencies, growing brands",
    line: "A full site that answers every question before they call.",
    items: [
      "Up to 8 pages, live in 1 to 2 weeks",
      "SEO set up on every page",
      "English plus Telugu or Hindi if you need it",
      "Analytics so you see where customers come from",
    ],
    popular: true,
  },
  {
    key: "app" as const,
    name: "Custom",
    for: "When a website isn't enough",
    line: "Web apps, booking systems and AI tools.",
    items: [
      "Bookings, dashboards and customer portals",
      "UPI and card payments",
      "AI chat assistants trained on your business",
      "Admin panel to run it yourself",
    ],
  },
];

/* Packages and client sites with the admin's changes applied. */
export const packagesFor = (h: HireSettings) =>
  PACKAGES.map((p) => {
    const o = h.packages[p.key];
    return { ...p, for: o.for || p.for, line: o.line || p.line, items: o.items.length ? o.items : p.items };
  });
export const workFor = (h: HireSettings) => WORK.filter((w) => !h.hiddenWork.includes(w.img));

export const STEPS = [
  ["Tell me what you need", "Your name and number are enough to start."],
  ["Free call and a quote", "A 20-minute call, then a written quote and timeline within 24 hours."],
  ["I build, you watch", "Progress on a live link. Feedback goes straight to me."],
  ["Launch and handover", "Live on your domain, everything handed over, 30 days of free fixes."],
];

export const AREAS = ["Hyderabad", "Secunderabad", "Telangana", "anywhere in India over call and WhatsApp"];

export const NICHES = [
  "shops and retail",
  "phone and electronics repair",
  "clinics and doctors",
  "builders, contractors and interiors",
  "coaching centres and schools",
  "salons, gyms and studios",
  "restaurants and cloud kitchens",
  "real estate",
  "public figures and organisations",
];

/* Digits from a free-text admin price such as "₹14,999" or "14999+". */
export function priceNumber(v: string): number | null {
  const d = v.replace(/[^0-9]/g, "");
  return d ? Number(d) : null;
}

export function priceLine(h: HireSettings): string {
  if (!h.showPrices) return "";
  const parts = PACKAGES.filter((p) => h.prices[p.key]).map((p) => `${p.name} from ${h.prices[p.key]}`);
  return parts.length ? parts.join(", ") : "";
}

export function hireFaq(h: HireSettings): [string, string][] {
  const prices = priceLine(h);
  const shows = (img: string) => !h.hiddenWork.includes(img);
  const examples = [
    shows("phonerevive") && "a phone repair shop (phonerevive.in)",
    shows("vipl") && "a construction firm (viplconstructions.com)",
  ].filter(Boolean);
  return [
    [
      "How much does a website cost?",
      (prices ? `Starting prices: ${prices}. ` : "") +
        "The final price depends on the pages and features you need. You get a written, itemised quote within 24 hours of telling me what you want, before you pay anything.",
    ],
    [
      "What does a website cost every year?",
      "Mainly the domain and the hosting, both in your name. As a guide, Hostinger listed a .in domain at ₹899 a year in December 2026. Your quote lists each cost separately.",
    ],
    [
      "How long does it take?",
      "A one-page site can be live within 24 hours of getting your content. A full website usually takes one to two weeks. Online stores and apps take longer, and your quote includes a timeline.",
    ],
    [
      "What kinds of businesses do you build websites for?",
      "Shops, repair centres, clinics, builders and contractors, coaching centres, salons, restaurants, real estate agents and public figures." +
        (examples.length ? ` Live examples include ${examples.join(" and ")}.` : ""),
    ],
    [
      "Will my website show up on Google and in AI answers like ChatGPT?",
      "Every site is built with what search engines and AI assistants read: clear page titles and descriptions, a sitemap, structured data about your business, fast loading on phones and a link to your Google Business Profile. Nobody can honestly guarantee a ranking, but these are what make it possible.",
    ],
    [
      "Do you build online stores, booking systems and web apps?",
      "Yes. Online stores with UPI and card payments, booking and appointment systems, customer portals, dashboards and AI chat assistants trained on your business, each with an admin panel you can run yourself.",
    ],
    [
      "Do I need to buy a domain and hosting first?",
      "No. I set them up in your name, or use the ones you already have. You keep full ownership either way.",
    ],
    [
      "Do I need a website if I already have an Instagram page?",
      "Not always. If customers already find you there and you can handle every enquiry, you can wait. A website helps when people search Google for what you sell, want to see prices, or check you before they pay.",
    ],
    [
      "Can I update the site myself?",
      "Yes, if you want to. I can add a simple way to change text and photos, or make updates for you.",
    ],
    [
      "What happens after launch?",
      "You get 30 days of free fixes, then help whenever you need a change. The domain, hosting, code and logins are all in your name.",
    ],
    [
      "Do you only work in Hyderabad?",
      "Most clients so far are in Hyderabad, but calls and WhatsApp work from anywhere in India or abroad.",
    ],
    [
      "What do you need from me?",
      "Your logo if you have one, photos of your work, and 20 minutes to talk about your business. I can write the words for you.",
    ],
    ...h.faq,
  ];
}

export const HIRE_URL = `${SITE.url}/hire`;
