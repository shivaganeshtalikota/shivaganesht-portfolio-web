import type { Project } from "@/data/site";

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

export type SiteConfig = {
  projects: Record<string, ProjectOverride>;
  extra: ExtraProject[];
  hire: {
    slotsOpen: number;
    showSlots: boolean;
    showPrices: boolean;
    prices: { launch: string; business: string; app: string };
    notice: string;
  };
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
  },
};

const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const bool = (v: unknown) => v === true;
const isUrl = (v: string) => /^https:\/\/[^\s]+\.[^\s]+$/.test(v);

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
  return {
    projects,
    extra,
    hire: {
      slotsOpen: Number.isFinite(slots) ? Math.max(0, Math.min(20, Math.round(slots))) : DEFAULT_CONFIG.hire.slotsOpen,
      showSlots: h.showSlots === undefined ? DEFAULT_CONFIG.hire.showSlots : bool(h.showSlots),
      showPrices: bool(h.showPrices),
      prices: { launch: str(pr.launch, 24), business: str(pr.business, 24), app: str(pr.app, 24) },
      notice: str(h.notice, 140),
    },
  };
}

export const CONFIG_TAG = "site-config";

export async function getSiteConfig(): Promise<SiteConfig> {
  const url = process.env.CONTACT_SCRIPT_URL;
  if (!url) return DEFAULT_CONFIG;
  try {
    const res = await fetch(`${url}?action=config`, {
      next: { revalidate: 300, tags: [CONFIG_TAG] },
      redirect: "follow",
      signal: AbortSignal.timeout(6000),
    });
    const data = (await res.json()) as { ok?: boolean; config?: unknown };
    return data.ok ? normalizeConfig(data.config) : DEFAULT_CONFIG;
  } catch {
    return DEFAULT_CONFIG;
  }
}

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
