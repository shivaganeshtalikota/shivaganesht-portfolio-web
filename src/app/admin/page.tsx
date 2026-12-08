import type { Metadata } from "next";
import { AdminApp } from "@/components/admin/AdminApp";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { BareMode } from "@/components/BareMode";
import { PROJECTS, SITE } from "@/data/site";
import { adminConfigured, isAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Admin" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default async function AdminPage() {
  const ok = await isAdmin();
  return (
    <>
      <BareMode />
      {ok ? (
        <AdminApp
          siteUrl={SITE.url}
          projects={PROJECTS.map((p) => ({
            slug: p.slug,
            name: p.name,
            group: p.group,
            featured: p.featured,
            href: p.links[0]?.href ?? "",
          }))}
        />
      ) : (
        <AdminLogin configured={adminConfigured()} />
      )}
    </>
  );
}
