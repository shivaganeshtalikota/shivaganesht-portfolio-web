import { cache } from "react";
import { SITE, type Project } from "@/data/site";
import { utm } from "@/lib/admin-types";

/* What the admin panel can change on the live site without a deploy.
   Stored as JSON in the "Config" tab of the leads sheet, read here with a
   5 minute cache, and refreshed the moment the admin saves. */

export type ProjectOverride = { hidden?: boolean; featured?: boolean; badge?: string };

export type ExtraProject = {
  slug: string;
  name: string;
  url: string;
  tagline: string;
  group: "client" | "product" | "lab";
  year: string;
  badge?: string;
  hidden?: boolean;
};

export type PackageKey = "launch" | "business" | "app";
export type PackageText = { for: string; line: string; items: string[] };
export type Review = { quote: string; name: string; context: string };
export type BioLink = { label: string; note: string; href: string };
export type NowSection = { heading: string; items: string[] };
export type TrackedLink = {
  label: string;
  path: string;
  source: string;
  medium: string;
  campaign: string;
  content: string;
};

/* Wording left empty means "use what's in the code", so clearing a box in
   the admin always brings the original text back. */
export type SiteConfig = {
  projects: Record<string, ProjectOverride>;
  extra: ExtraProject[];
  hire: {
    slotsOpen: number;
    showSlots: boolean;
    showPrices: boolean;
    prices: Record<PackageKey, string>;
    notice: string;
    showContact: boolean;
    headline: string;
    intro: string;
    button: string;
    packages: Record<PackageKey, PackageText>;
    hiddenWork: string[];
    faq: [string, string][];
  };
  site: {
    available: boolean;
    availableLabel: string;
    banner: string;
    bannerUrl: string;
    intro: string;
    showSpeaking: boolean;
    showRecognition: boolean;
    showReviews: boolean;
    reviews: Review[];
    bioLinks: BioLink[];
    nowUpdated: string;
    now: NowSection[];
  };
  links: TrackedLink[];
};

export const DEFAULT_CONFIG: SiteConfig = {
  projects: {},
  extra: [],
  hire: {
    slotsOpen: 3,
    showSlots: true,
    showPrices: false,
    prices: { launch: "", business: "", app: "" },
    notice: "",
    showContact: true,
    headline: "",
    intro: "",
    button: "",
    packages: {
      launch: { for: "", line: "", items: [] },
      business: { for: "", line: "", items: [] },
      app: { for: "", line: "", items: [] },
    },
    hiddenWork: [],
    faq: [],
  },
  site: {
    available: SITE.available,
    availableLabel: "",
    banner: "",
    bannerUrl: "",
    intro: "",
    showSpeaking: true,
    showRecognition: true,
    showReviews: true,
    reviews: [],
    bioLinks: [],
    nowUpdated: "",
    now: [],
  },
  links: [],
};

const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const bool = (v: unknown) => v === true;
const isUrl = (v: string) => /^https:\/\/[^\s]+\.[^\s]+$/.test(v);
// a page on this site, or another https site
const isHref = (v: string) => /^\/(?![/\\])[^\s]*$/.test(v) || isUrl(v);
const obj = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? v : {}) as Record<string, unknown>;
const list = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, max) : []) as unknown[];
const lines = (v: unknown, max: number, n: number) => list(v, max).map((x) => str(x, n)).filter(Boolean);
const onUnlessOff = (v: unknown) => v !== false;

export function normalizeConfig(raw: unknown): SiteConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const projects: Record<string, ProjectOverride> = {};
  if (r.projects && typeof r.projects === "object") {
    for (const [slug, o] of Object.entries(r.projects as Record<string, unknown>).slice(0, 100)) {
      if (!/^[a-z0-9-]{1,40}$/.test(slug) || !o || typeof o !== "object") continue;
      const p = o as Record<string, unknown>;
      const out: ProjectOverride = {};
      if (p.hidden === true) out.hidden = true;
      if (typeof p.featured === "boolean") out.featured = p.featured;
      const badge = str(p.badge, 24);
      if (badge) out.badge = badge;
      if (Object.keys(out).length) projects[slug] = out;
    }
  }
  const extra: ExtraProject[] = Array.isArray(r.extra)
    ? (r.extra as unknown[]).slice(0, 30).flatMap((x) => {
        if (!x || typeof x !== "object") return [];
        const e = x as Record<string, unknown>;
        const name = str(e.name, 60);
        const url = str(e.url, 200);
        if (!name || !isUrl(url)) return [];
        const group = e.group === "product" || e.group === "lab" ? e.group : "client";
        const slug =
          str(e.slug, 40).toLowerCase().replace(/[^a-z0-9-]/g, "") ||
          name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
        return [
          {
            slug: `x-${slug.replace(/^x-/, "")}`,
            name,
            url,
            tagline: str(e.tagline, 160),
            group,
            year: str(e.year, 12) || String(new Date().getFullYear()),
            ...(str(e.badge, 24) ? { badge: str(e.badge, 24) } : {}),
            ...(e.hidden === true ? { hidden: true } : {}),
          } satisfies ExtraProject,
        ];
      })
    : [];
  const h = (r.hire && typeof r.hire === "object" ? r.hire : {}) as Record<string, unknown>;
  const pr = (h.prices && typeof h.prices === "object" ? h.prices : {}) as Record<string, unknown>;
  const slots = Number(h.slotsOpen);
  const pk = obj(h.packages);
  const pack = (k: PackageKey): PackageText => {
    const p = obj(pk[k]);
    return { for: str(p.for, 80), line: str(p.line, 120), items: lines(p.items, 8, 90) };
  };
  const s = obj(r.site);
  return {
    projects,
    extra,
    hire: {
      slotsOpen: Number.isFinite(slots) ? Math.max(0, Math.min(20, Math.round(slots))) : DEFAULT_CONFIG.hire.slotsOpen,
      showSlots: h.showSlots === undefined ? DEFAULT_CONFIG.hire.showSlots : bool(h.showSlots),
      showPrices: bool(h.showPrices),
      prices: { launch: str(pr.launch, 24), business: str(pr.business, 24), app: str(pr.app, 24) },
      notice: str(h.notice, 140),
      showContact: onUnlessOff(h.showContact),
      headline: str(h.headline, 120),
      intro: str(h.intro, 400),
      button: str(h.button, 30),
      packages: { launch: pack("launch"), business: pack("business"), app: pack("app") },
      hiddenWork: list(h.hiddenWork, 20).filter((x): x is string => typeof x === "string" && /^[a-z0-9-]{1,40}$/.test(x)),
      faq: list(h.faq, 10).flatMap((x) => {
        const [q, a] = Array.isArray(x) ? [str(x[0], 140), str(x[1], 600)] : ["", ""];
        return q && a ? [[q, a] as [string, string]] : [];
      }),
    },
    site: {
      available: s.available === undefined ? DEFAULT_CONFIG.site.available : bool(s.available),
      availableLabel: str(s.availableLabel, 40),
      banner: str(s.banner, 90),
      bannerUrl: isHref(str(s.bannerUrl, 200)) ? str(s.bannerUrl, 200) : "",
      intro: str(s.intro, 320),
      showSpeaking: onUnlessOff(s.showSpeaking),
      showRecognition: onUnlessOff(s.showRecognition),
      showReviews: onUnlessOff(s.showReviews),
      reviews: list(s.reviews, 12).flatMap((x) => {
        const v = obj(x);
        const out = { quote: str(v.quote, 500), name: str(v.name, 60), context: str(v.context, 60) };
        return out.quote && out.name ? [out] : [];
      }),
      bioLinks: list(s.bioLinks, 10).flatMap((x) => {
        const v = obj(x);
        const out = { label: str(v.label, 60), note: str(v.note, 60), href: str(v.href, 200) };
        return out.label && isHref(out.href) ? [out] : [];
      }),
      nowUpdated: str(s.nowUpdated, 30),
      now: list(s.now, 6).flatMap((x) => {
        const v = obj(x);
        const out = { heading: str(v.heading, 40), items: lines(v.items, 8, 260) };
        return out.heading && out.items.length ? [out] : [];
      }),
    },
    links: list(r.links, 40).flatMap((x) => {
      const v = obj(x);
      const path = str(v.path, 80);
      const out: TrackedLink = {
        label: str(v.label, 60),
        path: /^\/[a-z0-9/_-]*$/i.test(path) ? path.toLowerCase() : "/hire",
        source: utm(v.source),
        medium: utm(v.medium),
        campaign: utm(v.campaign),
        content: utm(v.content),
      };
      return out.label && out.source && out.medium ? [out] : [];
    }),
  };
}

export const CONFIG_TAG = "site-config";

/* Apps Script now and then answers with an error page, so a bad answer gets
   one more try under a different address (and so a different cache entry)
   before the page falls back to the defaults. */
export const getSiteConfig = cache(async (): Promise<SiteConfig> => {
  const url = process.env.CONTACT_SCRIPT_URL;
  if (!url) return DEFAULT_CONFIG;
  for (const again of ["", "&again=1"]) {
    try {
      const res = await fetch(`${url}?action=config${again}`, {
        next: { revalidate: 300, tags: [CONFIG_TAG] },
        redirect: "follow",
        signal: AbortSignal.timeout(6000),
      });
      const data = (await res.json()) as { ok?: boolean; config?: unknown };
      if (data.ok) return normalizeConfig(data.config);
    } catch {}
  }
  return DEFAULT_CONFIG;
});

export type LiveProject = Project & { badge?: string };

/* Static projects with the admin's overrides applied, plus any projects
   added from the admin panel. */
export function applyConfig(projects: Project[], cfg: SiteConfig): LiveProject[] {
  const base: LiveProject[] = projects
    .filter((p) => !cfg.projects[p.slug]?.hidden)
    .map((p) => {
      const o = cfg.projects[p.slug];
      if (!o) return p;
      return { ...p, featured: o.featured ?? p.featured, ...(o.badge ? { badge: o.badge } : {}) };
    });
  const extras: LiveProject[] = cfg.extra
    .filter((e) => !e.hidden)
    .map((e) => ({
      slug: e.slug,
      name: e.name,
      tagline: e.tagline,
      year: e.year,
      role: e.group === "client" ? "Freelance · Design, build & deploy" : "Build",
      featured: false,
      body: e.tagline ? [e.tagline] : [],
      tech: [],
      highlights: [],
      links: [{ label: e.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), href: e.url }],
      group: e.group,
      ...(e.badge ? { badge: e.badge } : {}),
    }));
  // newest client work first: extras go to the top of their group
  return [...extras, ...base];
}
