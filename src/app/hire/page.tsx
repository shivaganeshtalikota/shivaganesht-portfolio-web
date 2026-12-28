import type { Metadata } from "next";
import Image from "next/image";
import { BareMode } from "@/components/BareMode";
import { CallButton, WhatsAppButton } from "@/components/ContactButtons";
import { CtaTracker } from "@/components/CtaTracker";
import { HireForm } from "@/components/HireForm";
import { JsonLd } from "@/components/JsonLd";
import { SITE } from "@/data/site";
import { getSiteConfig } from "@/lib/site-config";
import { changedOn } from "@/lib/updated";
import { GUIDES } from "@/data/guides";
import {
  HIRE_BUTTON,
  HIRE_HEADLINE,
  HIRE_INTRO,
  HIRE_URL,
  NICHES,
  PAINS,
  PHONE,
  PROMISES,
  STEPS,
  hireFaq,
  packagesFor,
  priceNumber,
  workFor,
} from "@/data/hire";

/* The one page ads, posts and WhatsApp messages point at. It stands alone:
   no site nav to wander off into, everything a business owner needs to
   decide, and the form on the same page. The wording, packages, prices,
   slots, notice bar and WhatsApp buttons can all be changed from /admin. */

export const revalidate = 300;

export const metadata: Metadata = {
  title: {
    absolute: "Website Design in Hyderabad for Small Businesses | Shiva Ganesh",
  },
  description:
    "Freelance website designer and developer in Hyderabad. One-page sites live in 24 hours, full websites in 1 to 2 weeks, with WhatsApp, Google Maps and SEO. Free quote.",
  alternates: { canonical: "/hire" },
  keywords: [
    "website developer Hyderabad",
    "freelance web developer Hyderabad",
    "website designer Hyderabad",
    "website design for small business India",
    "business website cost Hyderabad",
    "web app developer Hyderabad",
    "ecommerce website developer Hyderabad",
    "website for clinic",
    "website for builders",
    "website for shop",
    "local SEO Hyderabad",
  ],
  openGraph: {
    title: "Get a website that brings in customers",
    description:
      "Built and launched by one developer in Hyderabad, from first call to launch day. Free quote in 24 hours.",
    url: HIRE_URL,
    siteName: SITE.name,
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Get a website that brings in customers",
    description:
      "Fast, mobile-first business websites from a Hyderabad developer. One-page sites in 24 hours. Free quote.",
  },
};

function Check() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--accent)"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="mt-[3px] shrink-0"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function Cta({ children = "Get a free quote", big = false }: { children?: React.ReactNode; big?: boolean }) {
  return (
    <a
      href="#start"
      data-cta
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] font-medium text-[var(--accent-ink)] transition-all duration-200 hover:opacity-90 active:scale-[0.98] ${
        big ? "px-8 py-4 text-[16.5px]" : "px-5 py-2.5 text-[14.5px]"
      }`}
    >
      {children}
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M4 12h15M13 6l6 6-6 6" />
      </svg>
    </a>
  );
}

/* "brings in *customers.*" → customers. in the accent colour */
function Headline({ text }: { text: string }) {
  return text.split("*").map((part, i) =>
    i % 2 ? (
      <em key={i} className="italic text-[var(--accent)]">
        {part}
      </em>
    ) : (
      part
    ),
  );
}

const H2 =
  "font-[family-name:var(--font-serif)] text-[clamp(32px,5vw,52px)] leading-[1.05] tracking-[-0.01em] text-balance";

export default async function HirePage() {
  const cfg = await getSiteConfig();
  const { hire } = cfg;
  const work = workFor(hire);
  const packages = packagesFor(hire);
  const contact = Boolean(PHONE) && hire.showContact;
  const button = hire.button || HIRE_BUTTON;
  const live = work.length;

  const faq = hireFaq(hire);
  const personId = `${SITE.url}/#person`;
  const serviceId = `${HIRE_URL}#service`;

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${HIRE_URL}#faq`,
    mainEntity: faq.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };

  /* One graph: the page, its breadcrumb, the service (a local business
     with an offer catalogue) and the live client sites as its portfolio,
     all tied back to the Person defined in the root layout. */
  const graphLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${HIRE_URL}#webpage`,
        url: HIRE_URL,
        name: "Website design in Hyderabad for small businesses",
        description: metadata.description,
        inLanguage: "en-IN",
        dateModified: changedOn("/hire"),
        isPartOf: { "@id": `${SITE.url}/#website` },
        about: { "@id": serviceId },
        mainEntity: { "@id": serviceId },
        breadcrumb: { "@id": `${HIRE_URL}#breadcrumb` },
        primaryImageOfPage: `${SITE.url}/${work[0] ? `work/${work[0].img}` : "portrait/hero"}.webp`,
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${HIRE_URL}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE.name, item: SITE.url },
          {
            "@type": "ListItem",
            position: 2,
            name: "Hire for a website or app",
            item: HIRE_URL,
          },
        ],
      },
      {
        "@type": "ProfessionalService",
        "@id": serviceId,
        name: `${SITE.name}, websites and web apps`,
        alternateName: "Shiva Ganesh, website developer Hyderabad",
        description:
          "Freelance website and web app development for small businesses: fast, mobile-first sites with WhatsApp, Google Maps and SEO built in, designed, built and launched by one developer.",
        url: HIRE_URL,
        image: [`${SITE.url}/portrait/hero.webp`, ...work.slice(0, 4).map((w) => `${SITE.url}/work/${w.img}.webp`)],
        logo: `${SITE.url}/brand/mark-night.png`,
        email: SITE.email,
        ...(contact ? { telephone: `+${PHONE}` } : {}),
        priceRange: "₹₹",
        currenciesAccepted: "INR",
        paymentAccepted: "UPI, bank transfer",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Hyderabad",
          addressRegion: "Telangana",
          addressCountry: "IN",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: 17.385044,
          longitude: 78.486671,
        },
        areaServed: [
          { "@type": "City", name: "Hyderabad" },
          { "@type": "City", name: "Secunderabad" },
          { "@type": "State", name: "Telangana" },
          { "@type": "Country", name: "India" },
        ],
        availableLanguage: ["English", "Telugu", "Hindi"],
        founder: { "@id": personId },
        employee: { "@id": personId },
        knowsAbout: [
          "Website design",
          "Web development",
          "Mobile-first design",
          "Search engine optimisation",
          "Local SEO",
          "E-commerce",
          "Web applications",
          "AI chat assistants",
          "Next.js",
        ],
        serviceType: [
          "Website design",
          "Website development",
          "Web app development",
          "E-commerce websites",
          "SEO setup",
        ],
        audience: {
          "@type": "BusinessAudience",
          audienceType: NICHES.join(", "),
        },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Website and app packages",
          itemListElement: packages.map((p) => {
            const n = hire.showPrices ? priceNumber(hire.prices[p.key]) : null;
            return {
              "@type": "Offer",
              url: `${HIRE_URL}#pricing`,
              availability: "https://schema.org/InStock",
              ...(n
                ? {
                    priceSpecification: {
                      "@type": "PriceSpecification",
                      minPrice: n,
                      priceCurrency: "INR",
                    },
                  }
                : {}),
              itemOffered: {
                "@type": "Service",
                name: `${p.name} package`,
                description: `${p.line} For ${p.for.toLowerCase()}. Includes: ${p.items.join("; ")}.`,
                provider: { "@id": serviceId },
                areaServed: { "@type": "Country", name: "India" },
              },
            };
          }),
        },
        subjectOf: { "@id": `${HIRE_URL}#portfolio` },
      },
      {
        "@type": "ItemList",
        "@id": `${HIRE_URL}#portfolio`,
        name: "Live websites built by Shiva Ganesh Talikota",
        itemListElement: work.map((w, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "WebSite",
            name: w.name,
            url: w.url,
            description: `${w.kind}. ${w.what}`,
            image: `${SITE.url}/work/${w.img}.webp`,
            creator: { "@id": personId },
          },
        })),
      },
    ],
  };

  return (
    <div className="hire">
      <BareMode />
      <JsonLd data={faqLd} />
      <JsonLd data={graphLd} />

      {hire.notice && (
        <div className="bg-[var(--ink)] px-5 py-2.5 text-center text-[13.5px] text-[var(--bg)]">{hire.notice}</div>
      )}

      <header className="sticky top-0 z-40 border-b border-[var(--rule)] bg-[var(--glass)] backdrop-blur-xl">
        <div className="shell flex h-14 items-center justify-between gap-4 md:h-16">
          <a href="#top" className="flex items-baseline gap-2">
            <span className="font-[family-name:var(--font-serif)] text-[22px] leading-none">Shiva Ganesh</span>
            <span className="mono-sm hidden text-[11px] text-[var(--ink-3)] sm:inline">websites &amp; apps</span>
          </a>
          <nav className="flex items-center gap-5 text-[14px]">
            <a href="#work" className="hidden text-[var(--ink-2)] hover:text-[var(--ink)] md:inline">
              Work
            </a>
            <a href="#pricing" className="hidden text-[var(--ink-2)] hover:text-[var(--ink)] md:inline">
              Packages
            </a>
            <a href="#faq" className="hidden text-[var(--ink-2)] hover:text-[var(--ink)] md:inline">
              FAQ
            </a>
            <span className="hidden md:inline-flex">
              <Cta>{button}</Cta>
            </span>
            <a href="#work" className="py-2 text-[14px] text-[var(--ink-2)] underline decoration-[var(--rule-strong)] underline-offset-4 md:hidden">
              See {live} live sites
            </a>
          </nav>
        </div>
      </header>

      {/* hero: what it is, and the form, on the first screen */}
      <section
        id="top"
        data-section="hero"
        className="shell grid items-center gap-x-14 gap-y-5 pb-14 pt-5 md:gap-y-8 md:pb-20 md:pt-14 lg:grid-cols-[1.1fr_0.9fr]"
      >
        <div>
          <h1 className="font-[family-name:var(--font-serif)] text-[clamp(36px,6.4vw,76px)] leading-[1] tracking-[-0.02em] text-balance">
            <Headline text={hire.headline || HIRE_HEADLINE} />
          </h1>
          <p className="mt-3 max-w-[48ch] text-[16px] leading-relaxed text-[var(--ink-2)] text-pretty md:mt-6 md:text-[18px]">
            {hire.intro || HIRE_INTRO}
          </p>
          {live > 0 && (
            <a
              href="#work"
              className="mt-6 hidden py-1 text-[15px] text-[var(--ink)] underline decoration-[var(--rule-strong)] underline-offset-4 hover:decoration-[var(--ink)] md:inline-block"
            >
              See {live} live {live === 1 ? "site" : "sites"} I built
            </a>
          )}
          <ul className="mt-10 hidden max-w-[560px] grid-cols-3 gap-4 border-t border-[var(--rule)] pt-6 lg:grid">
            {[
              [`${live}`, "sites live on real domains"],
              ["24h", "to a written quote"],
              ["100%", "yours: domain, code, logins"],
            ].map(([n, l]) => (
              <li key={l}>
                <span className="block font-[family-name:var(--font-serif)] text-[34px] leading-none">{n}</span>
                <span className="mt-2 block text-[13px] leading-snug text-[var(--ink-3)]">{l}</span>
              </li>
            ))}
          </ul>
        </div>
        <div id="start" className="scroll-mt-20">
          <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="text-[18px] font-medium">Get your free quote</h2>
            {hire.showSlots && (
              <p className="inline-flex items-center gap-2 text-[13px] text-[var(--ink-2)]">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                {hire.slotsOpen > 0
                  ? `${hire.slotsOpen} ${hire.slotsOpen === 1 ? "slot" : "slots"} open this month`
                  : "Booked this month, taking enquiries for next month"}
              </p>
            )}
          </div>
          <HireForm email={SITE.email} whatsapp={contact} button={hire.button || undefined} />
        </div>
      </section>

      {/* work */}
      <section id="work" data-section="work" className="scroll-mt-14 border-t border-[var(--rule)] py-14 md:py-24">
        <div className="shell">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className={`${H2} max-w-[18ch]`}>Live right now, on real domains</h2>
            <p className="max-w-[38ch] text-[15.5px] leading-relaxed text-[var(--ink-2)]">
              Not mockups. Each one is a business or product running today. Open any of them on your phone.
            </p>
          </div>
          <ul className="-mx-5 mt-8 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-3 md:mx-0 md:mt-12 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:p-0 lg:grid-cols-3">
            {work.map((w, i) => (
              <li
                key={w.name}
                className="group flex w-[84%] shrink-0 snap-start flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--rule)] bg-[var(--bg-raised)] md:w-auto"
              >
                <div className="relative aspect-[16/9] overflow-hidden border-b border-[var(--rule)]">
                  <Image
                    src={`/work/${w.img}.webp`}
                    alt={`${w.name} website`}
                    fill
                    sizes="(min-width:1024px) 33vw, (min-width:768px) 50vw, 84vw"
                    className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                    loading={i < 2 ? "eager" : "lazy"}
                  />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <span className="mono-sm text-[11.5px] uppercase tracking-wider text-[var(--ink-3)]">{w.kind}</span>
                  <h3 className="mt-2 text-[20px] font-medium">{w.name}</h3>
                  <p className="mt-2 flex-1 text-[15px] leading-relaxed text-[var(--ink-2)]">{w.what}</p>
                  <a
                    href={w.url}
                    target="_blank"
                    rel="noreferrer"
                    data-outbound={w.name}
                    className="mt-5 inline-flex items-center gap-1.5 text-[14px] text-[var(--ink)] hover:text-[var(--accent)]"
                  >
                    {w.url.replace(/^https?:\/\/(www\.)?/, "")}
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      aria-hidden
                    >
                      <path d="M7 17L17 7M9 7h8v8" />
                    </svg>
                  </a>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
            <Cta big>I want one like these</Cta>
            {contact && (
              <WhatsAppButton
                place="work"
                message="Hi Shiva, I saw the sites you've built and I'd like one like these for my business."
              />
            )}
          </div>
        </div>
      </section>

      {/* pain */}
      <section data-section="pains" className="border-y border-[var(--rule)] bg-[var(--bg-sunken)] py-14 md:py-24">
        <div className="shell">
          <h2 className={H2}>Sound familiar?</h2>
          <ul className="mt-10 grid gap-4 md:grid-cols-2">
            {PAINS.map((p) => (
              <li
                key={p}
                className="rounded-[var(--radius-md)] border border-[var(--rule)] bg-[var(--bg)] p-6 text-[17px] leading-relaxed"
              >
                {p}
              </li>
            ))}
          </ul>
          <p className="mt-10 max-w-[60ch] text-[18px] leading-relaxed text-[var(--ink-2)]">
            Every one of these is fixable, often in days. Here&apos;s how I work.
          </p>
        </div>
      </section>

      {/* promises */}
      <section data-section="promises" className="shell py-14 md:py-28">
        <h2 className={`${H2} max-w-[20ch]`}>What you get when you work with me</h2>
        <ul className="mt-12 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
          {PROMISES.map(([t, d]) => (
            <li key={t} className="flex gap-3">
              <Check />
              <div>
                <h3 className="text-[17px] font-medium leading-snug">{t}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-[var(--ink-2)]">{d}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* packages */}
      <section id="pricing" data-section="packages" className="scroll-mt-20 border-t border-[var(--rule)] bg-[var(--bg-sunken)] py-20 md:py-28">
        <div className="shell">
          <h2 className={`${H2} max-w-[20ch]`}>Pick a starting point</h2>
          <p className="mt-5 max-w-[56ch] text-[16.5px] leading-relaxed text-[var(--ink-2)]">
            Every business is different, so these are starting points, not boxes. Tell me what you need and the quote
            covers exactly that.
          </p>
          <ul className="mt-12 grid gap-6 lg:grid-cols-3">
            {packages.map((p) => {
              const price = hire.showPrices ? hire.prices[p.key] : "";
              return (
                <li
                  key={p.key}
                  className={`relative flex flex-col rounded-[var(--radius-lg)] border bg-[var(--bg)] p-7 md:p-8 ${
                    p.popular ? "border-[var(--accent)] shadow-[var(--shadow-lg)]" : "border-[var(--rule)]"
                  }`}
                >
                  {p.popular && (
                    <span className="absolute -top-3 left-7 rounded-full bg-[var(--accent)] px-3 py-1 text-[12px] font-medium text-[var(--accent-ink)]">
                      Most picked
                    </span>
                  )}
                  <h3 className="font-[family-name:var(--font-serif)] text-[34px] leading-none">{p.name}</h3>
                  <p className="mt-2 text-[13.5px] text-[var(--ink-3)]">{p.for}</p>
                  <p className="mt-5 text-[17px] leading-snug">{p.line}</p>
                  <p className="mt-5 text-[15px] text-[var(--ink-2)]">
                    {price ? (
                      <>
                        <span className="text-[13px] text-[var(--ink-3)]">from </span>
                        <span className="font-[family-name:var(--font-serif)] text-[30px] text-[var(--ink)]">
                          {price}
                        </span>
                      </>
                    ) : (
                      <span className="font-medium text-[var(--ink)]">Quote in 24 hours</span>
                    )}
                  </p>
                  <ul className="mt-6 grid flex-1 gap-3 border-t border-[var(--rule)] pt-6">
                    {p.items.map((it) => (
                      <li key={it} className="flex gap-2.5 text-[15px] leading-snug">
                        <Check />
                        {it}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <Cta>Get a quote for {p.name}</Cta>
                    {contact && (
                      <WhatsAppButton
                        place={`package-${p.key}`}
                        className="px-5 py-2.5 text-[14.5px]"
                        message={`Hi Shiva, I'm interested in the ${p.name} package for my business. Can you send me a free quote?`}
                      >
                        WhatsApp
                      </WhatsAppButton>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* process */}
      <section data-section="process" className="shell py-14 md:py-28">
        <h2 className={`${H2} max-w-[20ch]`}>From hello to live, in four steps</h2>
        <ol className="mt-12 grid gap-6 md:grid-cols-4">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="border-t-2 border-[var(--ink)] pt-5">
              <span className="mono-sm text-[12px] text-[var(--accent)]">0{i + 1}</span>
              <h3 className="mt-2 text-[18px] font-medium">{t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--ink-2)]">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* about */}
      <section className="border-t border-[var(--rule)] py-20 md:py-28">
        <div className="shell grid items-center gap-12 md:grid-cols-[0.8fr_1.2fr]">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[380px] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--rule)]">
            <Image
              src="/portrait/hero.webp"
              alt="Shiva Ganesh Talikota"
              fill
              sizes="(min-width:768px) 32vw, 90vw"
              className="object-cover"
            />
          </div>
          <div>
            <span className="mono-sm text-[12px] uppercase tracking-wider text-[var(--ink-3)]">
              Who you&apos;ll work with
            </span>
            <h2 className={`${H2} mt-4`}>One person, start to finish.</h2>
            <div className="mt-6 grid max-w-[58ch] gap-4 text-[16.5px] leading-relaxed text-[var(--ink-2)]">
              <p>
                I&apos;m Shiva Ganesh Talikota. I founded matriXO, an EdTech platform that grew from nothing to over
                2,000 users, and I&apos;ve built websites for local businesses that are live on their own domains today.
              </p>
              <p>
                No account managers, no handoffs to a junior. The person you talk to on the first call is the person
                writing the code. I take a small number of projects at a time so each one gets proper attention.
              </p>
            </div>
            <ul className="mt-8 grid gap-3 text-[15px]">
              {[
                "Runner-up, SAP Code Unnati Innovation Marathon 4.0",
                "Speaker at tech events and college workshops across Hyderabad",
                "Builds in Next.js, TypeScript, Python and Firebase",
              ].map((x) => (
                <li key={x} className="flex gap-2.5">
                  <Check />
                  {x}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* faq */}
      <section id="faq" data-section="faq" className="scroll-mt-20 border-t border-[var(--rule)] bg-[var(--bg-sunken)] py-20 md:py-28">
        <div className="shell grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 className={H2}>Questions people ask first</h2>
          <div className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
            {faq.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[17px] font-medium">
                  {q}
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[var(--rule-strong)] transition-transform duration-300 group-open:rotate-45">
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      aria-hidden
                    >
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </span>
                </summary>
                <p className="mt-3 max-w-[60ch] text-[15.5px] leading-relaxed text-[var(--ink-2)]">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* the same form again, for people who read to the end */}
      <section id="quote" data-section="end" className="scroll-mt-16 py-16 md:py-28">
        <div className="shell grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 className={H2}>Get your free quote</h2>
            <p className="mt-5 max-w-[42ch] text-[17px] leading-relaxed text-[var(--ink-2)]">
              Your name and number are enough. I&apos;ll message you within 24 hours to set up a short call, then send a
              written quote.
            </p>
            <ul className="mt-8 grid gap-3 text-[15px]">
              {[
                "No obligation, no spam",
                "Your details are only used to reply to you",
                "Not ready yet? Ask a question anyway",
              ].map((x) => (
                <li key={x} className="flex gap-2.5">
                  <Check />
                  {x}
                </li>
              ))}
            </ul>
            {contact && (
              <div className="mt-8">
                <CallButton place="form" className="px-6 py-3.5 text-[15.5px]" />
              </div>
            )}
          </div>
          <HireForm email={SITE.email} whatsapp={contact} at="end" button={hire.button || undefined} />
        </div>
      </section>

      {/* for people still deciding, and how search engines find the guides */}
      <section aria-labelledby="guides" className="border-t border-[var(--rule)] py-12 md:py-16">
        <div className="shell grid gap-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-10">
          <h2 id="guides" className="font-[family-name:var(--font-serif)] text-[28px] leading-tight">
            Still deciding? Read these first.
          </h2>
          <ul className="grid gap-x-8 sm:grid-cols-2">
            {[...GUIDES.map((g) => ({ href: `/guides/${g.slug}`, label: g.label, lang: "en" })), { href: "/te", label: "తెలుగులో చదవండి", lang: "te" }].map((l) => (
              <li key={l.href} className="border-b border-[var(--rule)]">
                <a href={l.href} lang={l.lang} className="block py-3.5 text-[15.5px] text-[var(--ink-2)] hover:text-[var(--ink)]">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="border-t border-[var(--rule)] py-10 pb-28 md:pb-10">
        <div className="shell flex flex-wrap items-center justify-between gap-4 text-[14px] text-[var(--ink-3)]">
          <span>
            © {new Date().getFullYear()} {SITE.name} · Hyderabad, India
          </span>
          <span className="flex gap-5">
            <a href={`mailto:${SITE.email}?subject=Website%20project`} className="hover:text-[var(--ink)]">
              {SITE.email}
            </a>
            <a href="/" className="hover:text-[var(--ink)]">
              Full portfolio
            </a>
          </span>
        </div>
      </footer>

      {/* thumb-reach buttons on phones, out of the way while a form is on screen */}
      <div
        id="mcta"
        className="away fixed inset-x-0 bottom-0 z-40 border-t transition-transform duration-300 border-[var(--rule)] bg-[var(--glass)] p-3 pb-[calc(12px+var(--safe-b))] backdrop-blur-xl md:hidden [&.away]:translate-y-full"
      >
        <div className="flex gap-2.5">
          {contact && (
            <>
              <WhatsAppButton place="sticky" className="flex-1 px-4 py-3.5 text-[16px]">
                WhatsApp
              </WhatsAppButton>
              <CallButton place="sticky" className="w-[54px] shrink-0">
                <></>
              </CallButton>
            </>
          )}
          <a
            href="#start"
            data-cta
            className="flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[var(--accent)] px-4 py-3.5 text-[16px] font-medium text-[var(--accent-ink)]"
          >
            {contact ? "Free quote" : button}
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M4 12h15M13 6l6 6-6 6" />
            </svg>
          </a>
        </div>
      </div>
      <CtaTracker />
    </div>
  );
}
