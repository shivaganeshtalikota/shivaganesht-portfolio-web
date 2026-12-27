import type { Metadata } from "next";
import { AdminApp } from "@/components/admin/AdminApp";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { BareMode } from "@/components/BareMode";
import { HIRE_BUTTON, HIRE_HEADLINE, HIRE_INTRO, PACKAGES, WORK } from "@/data/hire";
import { HERO, NOW, PROJECTS, SITE } from "@/data/site";
import { adminConfigured, isAdmin } from "@/lib/admin-auth";
import { readState } from "@/lib/admin-state";

// only sent to a signed-in browser
const TOOLS = {
  analytics: "https://analytics.google.com/analytics/web/#/p568265837/reports/intelligenthome",
  search: `https://search.google.com/search-console/performance/search-analytics?resource_id=${encodeURIComponent(`${SITE.url}/`)}`,
  script: "https://script.google.com/home/projects/1Z87oMLjgd0-FSvW_WAiz-9iflI52zKMJiBdCP2_pinXkh7xXt6KoaYvU/edit",
  vercel: "https://vercel.com/stable-phishers-projects/shivaganeshtalikota",
};

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Admin" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default async function AdminPage() {
  const configured = adminConfigured();
  const ok = configured && (await isAdmin());
  const hasAuthenticator = Boolean(configured && (await readState())?.totp);
  return (
    <>
      <BareMode />
      {ok ? (
        <AdminApp
          siteUrl={SITE.url}
          hasAuthenticator={hasAuthenticator}
          tools={TOOLS}
          originals={{
            availableLabel: SITE.availableLabel,
            homeIntro: HERO.sub,
            nowUpdated: NOW.updated,
            now: NOW.sections.map((x) => ({ heading: x.heading, items: [...x.items] })),
            hireHeadline: HIRE_HEADLINE,
            hireIntro: HIRE_INTRO,
            hireButton: HIRE_BUTTON,
            packages: PACKAGES.map(({ key, name, for: who, line, items }) => ({ key, name, for: who, line, items })),
            work: WORK.map(({ img, name }) => ({ img, name })),
          }}
          projects={PROJECTS.map((p) => ({
            slug: p.slug,
            name: p.name,
            group: p.group,
            featured: p.featured,
            href: p.links[0]?.href ?? "",
          }))}
        />
      ) : (
        <AdminLogin configured={configured} hasAuthenticator={hasAuthenticator} email={SITE.email} />
      )}
    </>
  );
}
