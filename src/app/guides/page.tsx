import type { Metadata } from "next";
import Link from "next/link";
import { Crumbs, JsonLd } from "@/components/JsonLd";
import { Button, PageHeader } from "@/components/ui";
import { GUIDES } from "@/data/guides";
import { SITE } from "@/data/site";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  path: "/guides",
  title: "Website Guides for Small Businesses in Hyderabad",
  description:
    "Plain answers before you pay for a website: what it costs in Hyderabad, how to add your shop on Google Maps, what to ask a developer, and whether you need a website at all.",
});

export default function GuidesPage() {
  return (
    <>
      <Crumbs name="Website guides" path="/guides" />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Website guides for small businesses",
          url: `${SITE.url}/guides`,
          inLanguage: "en-IN",
          author: { "@id": `${SITE.url}/#person` },
          mainEntity: {
            "@type": "ItemList",
            itemListElement: GUIDES.map((g, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: g.h1,
              url: `${SITE.url}/guides/${g.slug}`,
            })),
          },
        }}
      />
      <PageHeader
        index="01"
        eyebrow="Website guides"
        title={
          <>
            Before you pay for <em className="italic">a website.</em>
          </>
        }
        lede="Short, plain answers to what business owners in Hyderabad ask Google. What it costs, what to check, and when you don't need one."
      />
      <section className="shell">
        <ol className="border-t border-[var(--rule)]">
          {GUIDES.map((g, i) => (
            <li key={g.slug} className="border-b border-[var(--rule)]">
              <Link href={`/guides/${g.slug}`} className="group grid gap-3 py-8 md:grid-cols-12 md:gap-10 md:py-10">
                <span className="label md:col-span-1">{String(i + 1).padStart(2, "0")}</span>
                <h2 className="font-display safe-text text-balance text-[28px] leading-[1.08] transition-colors duration-300 group-hover:text-[var(--accent)] md:col-span-5 md:text-[34px]">
                  {g.h1}
                </h2>
                <p className="safe-text text-pretty text-[15.5px] leading-[1.65] text-[var(--ink-2)] md:col-span-6">{g.answer}</p>
              </Link>
            </li>
          ))}
        </ol>
        <div className="mt-14 flex flex-wrap items-center gap-3">
          <Button href="/hire">Get a free quote</Button>
          <Button href="/te" variant="outline">
            <span lang="te">తెలుగులో చదవండి</span>
          </Button>
        </div>
      </section>
    </>
  );
}
