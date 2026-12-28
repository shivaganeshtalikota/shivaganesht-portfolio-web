import type { MetadataRoute } from "next";
import { SITE } from "@/data/site";

/* Answer engines are explicitly welcome — being cited by them is the
   point of the llms.txt and the FAQ/Person structured data. */
const ANSWER_ENGINES = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot",
  "Applebot-Extended",
  "Bingbot",
  "DuckAssistBot",
  "cohere-ai",
  "YouBot",
  "meta-externalagent",
];

/* ?_rsc= addresses are the background files Next.js fetches for links. They
   are not pages, and crawlers can spend most of their visits on them while
   real pages wait to be read. */
const PRIVATE = ["/admin", "/api/", "/*?_rsc=", "/*&_rsc="];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: ["*", ...ANSWER_ENGINES].map((userAgent) => ({ userAgent, allow: "/", disallow: PRIVATE })),
    sitemap: [`${SITE.url}/sitemap.xml`, `${SITE.url}/feed.xml`],
    host: SITE.url,
  };
}
