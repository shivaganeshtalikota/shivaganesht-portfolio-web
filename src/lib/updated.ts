import { GUIDES } from "@/data/guides";

/* The day each page's content last changed. The sitemap, the feed and the
   structured data read it. Google stops trusting these dates if they move
   without a real change, so edit a line only when that page's words change;
   never fill them in with today's date at build time. */
const CHANGED: Record<string, string> = {
  "/": "2026-12-28",
  "/hire": "2026-12-28",
  "/guides": "2026-12-28",
  "/te": "2026-12-28",
  "/work-with-me": "2026-12-28",
  "/links": "2026-12-31",
  "/now": "2026-12-28",
  "/contact": "2026-12-28",
  "/projects": "2026-12-28",
  "/awards": "2026-12-28",
  "/about": "2026-12-28",
  "/speaking": "2026-12-28",
  "/speaking-kit": "2026-12-28",
  "/experience": "2026-12-28",
  "/brand": "2026-12-28",
};

export function changedOn(path: string): string {
  const guide = GUIDES.find((g) => `/guides/${g.slug}` === path);
  const day = guide?.updated ?? CHANGED[path];
  if (!day) throw new Error(`No change date for ${path}: add it to src/lib/updated.ts`);
  return day;
}

/** 2026-12-28 → 28 December 2026 */
export const longDate = (day: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
