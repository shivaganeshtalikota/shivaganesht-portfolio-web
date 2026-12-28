import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { Rich } from "@/components/Rich";
import { Button } from "@/components/ui";
import { GUIDES, getGuide, myPrice, plain, type Block } from "@/data/guides";
import { priceLine } from "@/data/hire";
import { SITE } from "@/data/site";
import { pageMeta } from "@/lib/seo";
import { getSiteConfig } from "@/lib/site-config";
import { longDate } from "@/lib/updated";

// my prices come from /admin
export const revalidate = 300;
export const dynamicParams = false;

export const generateStaticParams = () => GUIDES.map((g) => ({ slug: g.slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = getGuide((await params).slug);
  if (!g) return {};
  return pageMeta({
    path: `/guides/${g.slug}`,
    title: g.title,
    description: g.description,
    article: { published: g.published, updated: g.updated },
  });
}

const idOf = (h: string) => h.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function Part({ block, price }: { block: Block; price: string }) {
  if (typeof block === "string") {
    return (
      <p>
        <Rich>{block}</Rich>
      </p>
    );
  }
  if ("data" in block) return <p>{price}</p>;
  if ("tip" in block) {
    return (
      <p className="border-l-2 border-[var(--accent)] pl-5 text-[var(--ink)]">
        <Rich>{block.tip}</Rich>
      </p>
    );
  }
  if ("list" in block) {
    return (
      <ul className="space-y-3">
        {block.list.map((t) => (
          <li key={t} className="flex gap-3.5">
            <span className="mt-[13px] h-px w-3 shrink-0 bg-[var(--accent)]" aria-hidden />
            <span className="safe-text">
              <Rich>{t}</Rich>
            </span>
          </li>
        ))}
      </ul>
    );
  }
  if ("steps" in block) {
    return (
      <ol className="space-y-4">
        {block.steps.map((t, i) => (
          <li key={t} className="flex gap-4">
            <span className="mono-sm mt-[5px] w-5 shrink-0 text-[12.5px] text-[var(--accent)]" aria-hidden>
              {i + 1}
            </span>
            <span className="safe-text">
              <Rich>{t}</Rich>
            </span>
          </li>
        ))}
      </ol>
    );
  }
  const { head, rows } = block.table;
  // four columns only fit a 360px phone when they're tighter
  const cell = head.length > 3 ? "px-2 sm:px-5" : "px-3.5 sm:px-5";
  return (
    <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--rule)]" tabIndex={0} role="region" aria-label="Table">
      <table className={`w-full text-left leading-snug sm:text-[15px] ${head.length > 3 ? "text-[13px]" : "text-[14.5px]"}`}>
        <thead>
          <tr className="border-b border-[var(--rule)] bg-[var(--bg-sunken)]">
            {head.map((h, i) => (
              <th key={i} scope="col" className={`${cell} py-3 font-medium text-[var(--ink)]`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-b border-[var(--rule)] align-top last:border-0">
              {r.map((c, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className={`${cell} py-3.5 font-medium text-[var(--ink)]`}>
                    {c}
                  </th>
                ) : (
                  <td key={i} className={`${cell} py-3.5`}>
                    {c}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function GuidePage({ params }: Props) {
  const g = getGuide((await params).slug);
  if (!g) notFound();
  const { hire } = await getSiteConfig();
  const price = myPrice(priceLine(hire));
  const url = `${SITE.url}/guides/${g.slug}`;
  const personId = `${SITE.url}/#person`;
  const contents = [...g.sections.map((s) => s.h), "Common questions"];

  return (
    <article>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Article",
              "@id": `${url}#article`,
              headline: g.h1,
              description: g.description,
              abstract: g.answer,
              url,
              mainEntityOfPage: url,
              image: `${url}/opengraph-image`,
              datePublished: g.published,
              dateModified: g.updated,
              inLanguage: "en-IN",
              author: { "@id": personId },
              publisher: { "@id": personId },
              isPartOf: { "@id": `${SITE.url}/#website` },
              about: { "@id": `${SITE.url}/hire#service` },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
                { "@type": "ListItem", position: 2, name: "Website guides", item: `${SITE.url}/guides` },
                { "@type": "ListItem", position: 3, name: g.label, item: url },
              ],
            },
            {
              "@type": "FAQPage",
              mainEntity: g.faq.map(([q, a]) => ({
                "@type": "Question",
                name: q,
                acceptedAnswer: { "@type": "Answer", text: plain(a) },
              })),
            },
          ],
        }}
      />

      <header className="shell pt-page pb-12 md:pb-16">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-[var(--rule)] pb-4">
          <Link href="/guides" className="label transition-colors duration-300 hover:text-[var(--ink)]">
            Website guides
          </Link>
          <span className="label">
            Updated <time dateTime={g.updated}>{longDate(g.updated)}</time>
          </span>
        </div>
        <h1 className="font-display safe-text mt-8 max-w-[20ch] text-balance text-[clamp(38px,6vw,72px)] leading-[1.02]">{g.h1}</h1>
        <div className="mt-8 max-w-[62ch] border-l-2 border-[var(--accent)] pl-5 md:pl-6">
          <p className="label">Short answer</p>
          <p className="safe-text mt-2.5 text-pretty text-[18px] leading-relaxed text-[var(--ink)] md:text-[20px]">{g.answer}</p>
        </div>
      </header>

      <div className="shell grid gap-12 border-t border-[var(--rule)] pt-12 md:pt-16 lg:grid-cols-12 lg:gap-10">
        <nav aria-label="On this page" className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <p className="label">On this page</p>
            <ol className="mt-4 space-y-2.5">
              {contents.map((h) => (
                <li key={h}>
                  <a href={`#${idOf(h)}`} className="safe-text inline-block py-0.5 text-[14.5px] text-[var(--ink-2)] transition-colors duration-300 hover:text-[var(--ink)]">
                    {h}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <div className="max-w-[68ch] lg:col-span-8">
          {g.sections.map((s) => (
            <section key={s.h} id={idOf(s.h)} className="scroll-mt-28 pb-14">
              <h2 className="font-display safe-text text-balance text-[29px] leading-[1.1] md:text-[36px]">{s.h}</h2>
              <div className="mt-6 space-y-5 text-[16.5px] leading-[1.7] text-[var(--ink-2)]">
                {s.blocks.map((b, i) => (
                  <Part key={i} block={b} price={price} />
                ))}
              </div>
            </section>
          ))}

          <section id="common-questions" className="scroll-mt-28 border-t border-[var(--rule)] pt-12">
            <h2 className="font-display text-[29px] leading-[1.1] md:text-[36px]">Common questions</h2>
            <dl className="mt-4">
              {g.faq.map(([q, a]) => (
                <div key={q} className="border-b border-[var(--rule)] py-6 last:border-0">
                  <dt className="safe-text text-[17.5px] font-medium leading-snug">{q}</dt>
                  <dd className="safe-text mt-2.5 text-pretty text-[16px] leading-[1.7] text-[var(--ink-2)]">{a}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-label="About the writer" className="mt-8 flex gap-5 border-t border-[var(--rule)] pt-8">
            <Image src="/portrait/hero.webp" alt="Shiva Ganesh Talikota" width={64} height={64} className="h-16 w-16 shrink-0 rounded-full object-cover object-top" />
            <div className="text-[14.5px] leading-relaxed text-[var(--ink-2)]">
              <p className="safe-text">
                <Link href="/about" className="font-medium text-[var(--ink)] underline decoration-[var(--rule-strong)] underline-offset-4">
                  Shiva Ganesh Talikota
                </Link>{" "}
                designs and builds websites for small businesses in Hyderabad. <Link href="/projects" className="underline decoration-[var(--rule-strong)] underline-offset-4">See the live ones</Link>.
              </p>
              <p className="safe-text mt-2">{g.sources}</p>
            </div>
          </section>
        </div>
      </div>

      <section className="shell mt-16 md:mt-24">
        <div className="surface grid gap-8 p-7 md:grid-cols-12 md:items-end md:p-12">
          <div className="md:col-span-8">
            <h2 className="font-display safe-text text-balance text-[32px] leading-[1.05] md:text-[46px]">Want a website for your business?</h2>
            <p className="safe-text mt-4 max-w-[52ch] text-[16px] leading-relaxed text-[var(--ink-2)]">
              Tell me what you do. You get a written quote within 24 hours, before you pay anything.
            </p>
          </div>
          <div className="md:col-span-4 md:flex md:justify-end">
            <Button href="/hire">Get a free quote</Button>
          </div>
        </div>

        <h2 className="label mt-16">Read next</h2>
        <ul className="mt-4 grid gap-x-10 md:grid-cols-2">
          {g.related.map((slug) => {
            const r = getGuide(slug)!;
            return (
              <li key={slug} className="border-t border-[var(--rule)] py-6">
                <Link href={`/guides/${slug}`} className="font-display safe-text text-[24px] leading-[1.15] transition-colors duration-300 hover:text-[var(--accent)]">
                  {r.h1}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </article>
  );
}
