import type { MetadataRoute } from "next";
import { GUIDES } from "@/data/guides";
import { EVENTS, EXTRA_ROUTES, NAV, SITE } from "@/data/site";
import { changedOn } from "@/lib/updated";

const PRIORITY: Record<string, number> = {
  "/": 1,
  "/hire": 0.95,
  "/work-with-me": 0.95,
  "/guides": 0.85,
  "/te": 0.8,
  "/projects": 0.9,
  "/about": 0.9,
  "/speaking": 0.85,
  "/speaking-kit": 0.8,
  "/experience": 0.8,
  "/awards": 0.7,
  "/contact": 0.7,
  "/now": 0.6,
  "/links": 0.5,
  "/brand": 0.4,
};

/* Image entries let the event photographs show up in image search for
   things like "Shiva Ganesh Talikota Microsoft". */
const IMAGES: Record<string, string[]> = {
  "/": ["/portrait/hero.webp", "/portrait/microsoft.webp"],
  "/about": ["/portrait/wide.webp"],
  "/awards": ["/portrait/gwr-award.webp"],
  "/speaking": EVENTS.flatMap((e) => e.photos.map((p) => p.src)),
  "/speaking-kit": ["/portrait/hero.webp", "/portrait/wide.webp", "/portrait/microsoft.webp"],
  "/hire": ["/work/phonerevive.webp", "/work/vipl.webp", "/work/thk.webp", "/work/itdp.webp"],
  "/brand": ["/brand/mark-night.png", "/brand/mark-paper.png", "/brand/lockup-night.png"],
};

export default function sitemap(): MetadataRoute.Sitemap {
  const guides = GUIDES.map((g) => ({ href: `/guides/${g.slug}` }));
  return [...NAV, ...EXTRA_ROUTES, ...guides].map((n) => ({
    url: `${SITE.url}${n.href === "/" ? "" : n.href}`,
    lastModified: changedOn(n.href),
    changeFrequency: n.href === "/" || n.href === "/now" ? ("weekly" as const) : ("monthly" as const),
    priority: PRIORITY[n.href] ?? 0.8,
    ...(IMAGES[n.href] ? { images: IMAGES[n.href].map((src) => `${SITE.url}${src}`) } : {}),
  }));
}
