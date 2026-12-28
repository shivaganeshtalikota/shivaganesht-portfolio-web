import type { Metadata } from "next";
import Link from "next/link";
import { Crumbs, JsonLd } from "@/components/JsonLd";
import { workFor } from "@/data/hire";
import { SITE } from "@/data/site";
import { pageMeta } from "@/lib/seo";
import { getSiteConfig } from "@/lib/site-config";
import { changedOn } from "@/lib/updated";

/* The hire page's main points in Telugu, for owners who search and read in
   Telugu. Facts match /hire; change both together. No phone number here. */

export const revalidate = 300;

const title = "హైదరాబాద్‌లో వ్యాపారాలకు వెబ్‌సైట్ డిజైన్ | Shiva Ganesh";
const description =
  "హైదరాబాద్, సికింద్రాబాద్‌లో షాపులు, క్లినిక్‌లు, బిల్డర్లు, కోచింగ్ సెంటర్లకు వెబ్‌సైట్లు. ఒక పేజీ వెబ్‌సైట్ 24 గంటల్లో. ఉచిత కొటేషన్ 24 గంటల్లో.";

export const metadata: Metadata = pageMeta({ path: "/te", title, description, locale: "te_IN" });

const QA: [string, string][] = [
  [
    "వెబ్‌సైట్‌కు ఎంత ఖర్చు అవుతుంది?",
    "ఎన్ని పేజీలు కావాలి, వెబ్‌సైట్ ఏం పనులు చేయాలి అనే దాన్ని బట్టి ధర ఉంటుంది. మీకు ఏం కావాలో చెప్పండి. 24 గంటల్లో ప్రతి ఖర్చు విడివిడిగా రాసిన కొటేషన్ పంపిస్తాను. డబ్బు చెల్లించే ముందే మొత్తం ధర మీకు తెలుస్తుంది.",
  ],
  [
    "ఎన్ని రోజులు పడుతుంది?",
    "మీ వివరాలు, ఫోటోలు అందిన తర్వాత ఒక పేజీ వెబ్‌సైట్ 24 గంటల్లో సిద్ధం కావచ్చు. పూర్తి వెబ్‌సైట్‌కు సాధారణంగా ఒకటి నుంచి రెండు వారాలు పడుతుంది. ఆన్‌లైన్ స్టోర్లు, యాప్‌లకు ఇంకా ఎక్కువ సమయం కావాలి.",
  ],
  [
    "డొమైన్, వెబ్‌సైట్ ఎవరి పేరు మీద ఉంటాయి?",
    "మీ పేరు మీదే. డొమైన్, హోస్టింగ్, కోడ్, లాగిన్‌లు అన్నీ మీవే. వెబ్‌సైట్ లైవ్ అయిన తర్వాత 30 రోజుల వరకు లోపాలు ఉంటే ఉచితంగా సరిచేస్తాను.",
  ],
  [
    "నా వెబ్‌సైట్ గూగుల్‌లో కనిపిస్తుందా?",
    "గూగుల్ చదవడానికి అవసరమైనవన్నీ సెట్ చేస్తాను: పేజీ టైటిల్స్, సైట్‌మ్యాప్, మీ గూగుల్ బిజినెస్ ప్రొఫైల్ లింక్. అయితే మొదటి స్థానం వస్తుందని ఎవరూ నిజాయితీగా హామీ ఇవ్వలేరు. నేను కూడా ఇవ్వను.",
  ],
];

const INCLUDED = [
  "WhatsApp, కాల్ బటన్లు",
  "గూగుల్ మ్యాప్స్‌లో మీ అడ్రస్",
  "ఫోన్‌లో త్వరగా తెరుచుకునే డిజైన్",
  "కావాలంటే తెలుగు, ఇంగ్లీష్ రెండు భాషల్లో",
];

const STEPS = [
  "మీ పేరు, ఫోన్ నంబర్ పంపండి. మొదలుపెట్టడానికి అవి చాలు.",
  "20 నిమిషాల ఉచిత కాల్‌లో మీ వ్యాపారం గురించి మాట్లాడుకుందాం.",
  "24 గంటల్లో రాతపూర్వక కొటేషన్ వస్తుంది.",
  "మీకు నచ్చితే పని మొదలవుతుంది. తయారవుతున్న వెబ్‌సైట్‌ను లింక్‌లో ఎప్పటికప్పుడు చూడొచ్చు.",
];

const WORK_TE: Record<string, string> = {
  phonerevive: "సికింద్రాబాద్‌లో ఫోన్ రిపేర్ షాప్",
  vipl: "హైదరాబాద్‌లో నిర్మాణ సంస్థ",
  thk: "తెలుగు, ఇంగ్లీష్ రెండు భాషల్లో ఉన్న వెబ్‌సైట్",
};

const h2 = "safe-text text-[24px] font-medium leading-[1.45] md:text-[28px]";
const link = "underline decoration-[var(--rule-strong)] underline-offset-[6px] text-[var(--ink)]";

export default async function TeluguPage() {
  const { hire } = await getSiteConfig();
  const work = workFor(hire).filter((w) => WORK_TE[w.img]);
  return (
    <article lang="te" className="shell pt-page">
      <Crumbs name="తెలుగు" path="/te" />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebPage",
              url: `${SITE.url}/te`,
              name: title,
              description,
              inLanguage: "te-IN",
              dateModified: changedOn("/te"),
              about: { "@id": `${SITE.url}/hire#service` },
              author: { "@id": `${SITE.url}/#person` },
            },
            {
              "@type": "FAQPage",
              inLanguage: "te-IN",
              mainEntity: QA.map(([q, a]) => ({
                "@type": "Question",
                name: q,
                acceptedAnswer: { "@type": "Answer", text: a },
              })),
            },
          ],
        }}
      />
      <div className="max-w-[720px] text-[17.5px] leading-[1.95] text-[var(--ink-2)]">
        <h1 className="safe-text text-[34px] font-medium leading-[1.4] text-[var(--ink)] md:text-[46px]">
          మీ వ్యాపారానికి వెబ్‌సైట్ కావాలా?
        </h1>
        <p className="safe-text mt-6">
          నేను శివ గణేష్. హైదరాబాద్‌లో ఉంటాను. షాపులు, క్లినిక్‌లు, బిల్డర్లు, కోచింగ్ సెంటర్లు వంటి వ్యాపారాలకు వెబ్‌సైట్లు తయారు
          చేస్తాను. మొదటి కాల్ నుంచి వెబ్‌సైట్ లైవ్ అయ్యే వరకు మీరు నేరుగా నాతోనే మాట్లాడతారు.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
          <Link href="/hire" className="inline-flex rounded-full bg-[var(--ink)] px-6 py-3 text-[16px] leading-normal text-[var(--bg)] transition-opacity duration-300 hover:opacity-85">
            ఉచిత కొటేషన్ అడగండి
          </Link>
          <Link href="/hire" lang="en" className={`${link} text-[15px]`}>
            Read this in English
          </Link>
        </div>

        {QA.map(([q, a], i) => (
          <section key={q} className="mt-12 border-t border-[var(--rule)] pt-8">
            <h2 className={`${h2} text-[var(--ink)]`}>{q}</h2>
            <p className="safe-text mt-3">{a}</p>
            {i === 0 && (
              <Link href="/guides/website-cost-in-hyderabad" className={`${link} mt-3 inline-block`}>
                హైదరాబాద్‌లో వెబ్‌సైట్ ధరలు (ఇంగ్లీష్‌లో)
              </Link>
            )}
          </section>
        ))}

        <section className="mt-12 border-t border-[var(--rule)] pt-8">
          <h2 className={`${h2} text-[var(--ink)]`}>వెబ్‌సైట్‌లో ఏమేం ఉంటాయి?</h2>
          <ul className="mt-3 space-y-1.5">
            {INCLUDED.map((t) => (
              <li key={t} className="flex gap-3.5">
                <span className="mt-[17px] h-px w-3 shrink-0 bg-[var(--accent)]" aria-hidden />
                <span className="safe-text">{t}</span>
              </li>
            ))}
          </ul>
        </section>

        {work.length > 0 && (
          <section className="mt-12 border-t border-[var(--rule)] pt-8">
            <h2 className={`${h2} text-[var(--ink)]`}>నేను తయారు చేసిన వెబ్‌సైట్లు</h2>
            <ul className="mt-3 space-y-2">
              {work.map((w) => (
                <li key={w.img} className="safe-text">
                  <a href={w.url} target="_blank" rel="noreferrer" lang="en" className={link}>
                    {w.name}
                  </a>
                  : {WORK_TE[w.img]}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-12 border-t border-[var(--rule)] pt-8">
          <h2 className={`${h2} text-[var(--ink)]`}>ఎలా మొదలుపెట్టాలి?</h2>
          <ol className="mt-3 space-y-1.5">
            {STEPS.map((t, i) => (
              <li key={t} className="flex gap-4">
                <span className="mono-sm mt-[9px] w-4 shrink-0 text-[12.5px] text-[var(--accent)]" aria-hidden>
                  {i + 1}
                </span>
                <span className="safe-text">{t}</span>
              </li>
            ))}
          </ol>
          <Link href="/hire" className="mt-8 inline-flex rounded-full bg-[var(--ink)] px-6 py-3 text-[16px] leading-normal text-[var(--bg)] transition-opacity duration-300 hover:opacity-85">
            ఉచిత కొటేషన్ అడగండి
          </Link>
        </section>
      </div>
    </article>
  );
}
