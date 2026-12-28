import { GUIDES } from "@/data/guides";
import { HIRE_URL } from "@/data/hire";
import { SITE } from "@/data/site";
import { changedOn } from "@/lib/updated";

/* A feed of the pages that changed most recently. The sitemap lists every
   page; Google and Bing read a feed more often for what's new. After a
   deploy, `node scripts/websub.mjs` tells Google's hub it changed. */

export const dynamic = "force-static";

const SELF = `${SITE.url}/feed.xml`;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function GET() {
  const entries = [
    ...GUIDES.map((g) => ({
      url: `${SITE.url}/guides/${g.slug}`,
      title: g.h1,
      text: g.answer,
      published: g.published,
      updated: g.updated,
    })),
    {
      url: HIRE_URL,
      title: "Website design in Hyderabad for small businesses",
      text: "One-page sites live in 24 hours, full websites in one to two weeks. Free written quote within 24 hours.",
      published: "2026-12-08",
      updated: changedOn("/hire"),
    },
    {
      url: `${SITE.url}/projects`,
      title: "Projects by Shiva Ganesh Talikota",
      text: "Client websites, AI products and experiments, every one live.",
      published: "2026-09-17",
      updated: changedOn("/projects"),
    },
  ].sort((a, b) => b.updated.localeCompare(a.updated));

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en-IN">
  <title>${esc(SITE.name)}: website guides and updates</title>
  <id>${SITE.url}/</id>
  <link rel="self" type="application/atom+xml" href="${SELF}"/>
  <link rel="hub" href="https://pubsubhubbub.appspot.com/"/>
  <link rel="alternate" type="text/html" href="${SITE.url}/guides"/>
  <updated>${entries[0].updated}T00:00:00Z</updated>
  <author><name>${esc(SITE.name)}</name><uri>${SITE.url}</uri></author>
${entries
  .map(
    (e) => `  <entry>
    <title>${esc(e.title)}</title>
    <id>${e.url}</id>
    <link rel="alternate" type="text/html" href="${e.url}"/>
    <published>${e.published}T00:00:00Z</published>
    <updated>${e.updated}T00:00:00Z</updated>
    <summary>${esc(e.text)}</summary>
  </entry>`,
  )
  .join("\n")}
</feed>
`;
  return new Response(xml, { headers: { "Content-Type": "application/atom+xml; charset=utf-8" } });
}
