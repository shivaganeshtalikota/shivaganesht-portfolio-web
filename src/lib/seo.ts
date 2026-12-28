import type { Metadata } from "next";
import { SITE } from "@/data/site";

/* One place for a page's title, description, address and share preview, so a
   shared link and an AI tool both see this page and not the home page.
   `title` is used as written: include the name when the page needs it. */
export function pageMeta({
  path,
  title,
  description,
  article,
  locale = "en_IN",
}: {
  path: string;
  title: string;
  description: string;
  article?: { published: string; updated: string };
  locale?: string;
}): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      ...(article
        ? { type: "article", publishedTime: article.published, modifiedTime: article.updated, authors: [SITE.url] }
        : { type: "website" }),
      title,
      description,
      url: `${SITE.url}${path === "/" ? "" : path}`,
      siteName: SITE.name,
      locale,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}
