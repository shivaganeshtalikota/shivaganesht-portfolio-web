import type { Metadata } from "next";
import { Crumbs } from "@/components/JsonLd";
import { Button, PageHeader } from "@/components/ui";
import { ProjectCard } from "@/components/ProjectCard";
import { Reveal, Stagger, StaggerItem } from "@/components/Reveal";
import { PROJECTS as STATIC_PROJECTS } from "@/data/site";
import { applyConfig, getSiteConfig } from "@/lib/site-config";
import { pageMeta } from "@/lib/seo";

export const revalidate = 300;

export const metadata: Metadata = pageMeta({
  path: "/projects",
  title: "Live Websites and AI Products | Shiva Ganesh Talikota",
  description:
    "Client websites, AI products and experiments by Shiva Ganesh Talikota, every one live: Phone Revive, VIPL Constructions, Afterself, matriXO, pAIr and more.",
});

const SECTIONS = [
  {
    group: "client",
    label: "Client work",
    note: "Paid work for real businesses, live on their own domains. If you want one of these for your business, the contact form is one click away.",
  },
  {
    group: "lab",
    label: "Lab",
    note: "Experiments that run in a browser. Small, strange, and open right now.",
  },
  {
    group: "earlier",
    label: "Earlier work",
    note: "Competition entries and research builds from earlier in the degree. Some of this lived on a GitHub account I no longer have access to, so there is nothing to open.",
  },
] as const;

export default async function ProjectsPage() {
  const PROJECTS = applyConfig(STATIC_PROJECTS, await getSiteConfig());
  const products = PROJECTS.filter((p) => p.group === "product");
  const live = PROJECTS.filter((p) => p.links.length > 0);
  let n = products.length;

  return (
    <>
      <Crumbs name="Work" path="/projects" />
      <PageHeader
        index="01"
        eyebrow="Selected work"
        title={<>What I built, and <em className="italic">where it runs.</em></>}
        lede="Client sites, products, and a few experiments. Every link below opens the live thing, not a screenshot."
      />

      <section className="shell">
        <Reveal>
          <div className="surface p-6 md:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--rule)] pb-4">
              <span className="label">Live right now</span>
              <span className="mono-sm text-[var(--ink-3)]">{live.length} sites</span>
            </div>
            <ul className="mt-5 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {live.map((p) => (
                <li key={p.slug} className="min-w-0">
                  <span className="safe-text block text-[14.5px] text-[var(--ink-2)]">{p.name}</span>
                  <a
                    href={p.links[0].href}
                    target="_blank"
                    rel="noreferrer"
                    className="mono-sm mt-1 block truncate text-[12.5px] text-[var(--ink)] transition-colors duration-300 hover:text-[var(--accent)]"
                  >
                    {p.links[0].href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-6 border-t border-[var(--rule)] pt-5">
              <Button href="/hire">Start a project</Button>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="shell pt-20 md:pt-28">
        <Reveal>
          <div className="mb-10 flex items-baseline gap-4 border-b border-[var(--rule)] pb-4">
            <span className="label">02</span>
            <span className="label">Products</span>
          </div>
        </Reveal>
        <Stagger className="grid items-stretch gap-5 lg:grid-cols-2">
          {products.map((p, i) => (
            <StaggerItem key={p.slug} className="h-full">
              <ProjectCard project={p} index={i} />
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {SECTIONS.map((sec, si) => {
        const items = PROJECTS.filter((p) => p.group === sec.group);
        const offset = n;
        n += items.length;
        return (
          <section key={sec.group} className="shell py-20 md:py-28">
            <Reveal>
              <div className="flex items-baseline gap-4 border-b border-[var(--rule)] pb-4">
                <span className="label">{String(si + 3).padStart(2, "0")}</span>
                <span className="label">{sec.label}</span>
              </div>
            </Reveal>
            <Reveal delay={0.06}>
              <p className="safe-text mt-8 max-w-[56ch] text-[15.5px] leading-relaxed text-[var(--ink-2)]">{sec.note}</p>
            </Reveal>
            <Stagger className="mt-14 grid items-stretch gap-5 lg:grid-cols-2">
              {items.map((p, i) => (
                <StaggerItem key={p.slug} className="h-full">
                  <ProjectCard project={p} index={offset + i} />
                </StaggerItem>
              ))}
            </Stagger>
          </section>
        );
      })}
    </>
  );
}
