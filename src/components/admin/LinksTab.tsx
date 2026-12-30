"use client";

import { useEffect, useMemo, useState } from "react";
import { utm, type Lead, type LinkStat, type Stats } from "@/lib/admin-types";
import type { SiteConfig, TrackedLink } from "@/lib/site-config";
import { SKIP_KEY } from "@/lib/track";
import { sourceName } from "@/components/admin/OverviewTab";
import { ago, Card, CopyButton, GHOST, INPUT, plural, RangePicker, SOLID, Switch, type Say } from "@/components/admin/ui";

const BUILT_IN: TrackedLink[] = [
  ["Instagram bio", "instagram", "bio"],
  ["Instagram ads", "instagram", "paid"],
  ["Facebook ads", "facebook", "paid"],
  ["Google Ads", "google", "cpc"],
  ["WhatsApp", "whatsapp", "message"],
  ["LinkedIn", "linkedin", "post"],
].map(([label, source, medium]) => ({ label, path: "/hire", source, medium, campaign: "freelance", content: "" }));

// The two QR codes on my laptop. The codes are pictures, so these tags must
// stay exactly as they are or their scans stop being counted here.
BUILT_IN.push(
  { label: "Laptop screensaver QR code", path: "/", source: "screensaver", medium: "qr", campaign: "", content: "" },
  { label: "Laptop lock screen QR code", path: "/links", source: "lock-screen", medium: "qr", campaign: "", content: "" },
);

const PAGES = [
  ["/hire", "Hire page"],
  ["/", "Home"],
  ["/projects", "Projects"],
  ["/work-with-me", "Work with me"],
  ["/speaking", "Speaking"],
  ["/links", "Links"],
  ["/contact", "Contact"],
];
const SOURCES = ["instagram", "facebook", "google", "whatsapp", "linkedin", "youtube", "email", "qr-code", "business-card"];
const KINDS = [
  ["paid", "Paid ad"],
  ["post", "Post"],
  ["reel", "Reel or video"],
  ["story", "Story"],
  ["bio", "Bio or profile"],
  ["message", "Message"],
  ["print", "Printed or QR"],
];

type Tags = Pick<TrackedLink, "source" | "medium" | "campaign" | "content">;
const tagKey = (l: Tags) => [l.source, l.medium, l.campaign, l.content].join("|");
const urlOf = (site: string, l: TrackedLink) => {
  const q = new URLSearchParams({ utm_source: l.source, utm_medium: l.medium });
  if (l.campaign) q.set("utm_campaign", l.campaign);
  if (l.content) q.set("utm_content", l.content);
  return `${site}${l.path === "/" ? "/" : l.path}?${q}`;
};
const leadKey = (source: string) => {
  const get = (k: string) => source.match(new RegExp(`(?:^| )${k}=(.*?)(?= (?:source|medium|campaign|content|term)=|$)`))?.[1].toLowerCase() ?? "";
  return tagKey({ source: get("source"), medium: get("medium"), campaign: get("campaign"), content: get("content") });
};

const EMPTY: TrackedLink = { label: "", path: "/hire", source: "instagram", medium: "paid", campaign: "freelance", content: "" };

export function LinksTab({
  siteUrl,
  config,
  saveLinks,
  stats,
  busy,
  error,
  days,
  setDays,
  leads,
  say,
}: {
  siteUrl: string;
  config: SiteConfig;
  saveLinks: (links: TrackedLink[]) => Promise<boolean>;
  stats: Stats | null;
  busy: boolean;
  error: string;
  days: number;
  setDays: (d: number) => void;
  leads: Lead[] | null;
  say: Say;
}) {
  const [draft, setDraft] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [skip, setSkip] = useState(false);
  useEffect(() => {
    try {
      setSkip(localStorage.getItem(SKIP_KEY) === "1");
    } catch {}
  }, []);

  const leadCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of leads ?? []) m.set(leadKey(l.source ?? ""), (m.get(leadKey(l.source ?? "")) ?? 0) + 1);
    return m;
  }, [leads]);

  const known = [...config.links, ...BUILT_IN];
  const statOf = (l: TrackedLink) => stats?.links.find((x) => x.landed === l.path && tagKey(x) === tagKey(l));
  // tagged links that were opened but aren't in either list, e.g. typed by hand
  const others: TrackedLink[] = (stats?.links ?? [])
    .filter((x) => !known.some((l) => l.path === x.landed && tagKey(l) === tagKey(x)))
    .slice(0, 30)
    .map((x) => ({ label: [sourceName(x.source), x.medium, x.content || x.campaign].filter(Boolean).join(" · "), path: x.landed || "/", source: x.source, medium: x.medium, campaign: x.campaign, content: x.content }));

  const next: TrackedLink = {
    ...draft,
    label: draft.label.trim(),
    source: utm(draft.source),
    medium: utm(draft.medium),
    campaign: utm(draft.campaign),
    content: utm(draft.content),
  };
  const twin = known.find((l) => tagKey(l) === tagKey(next));
  const ready = Boolean(next.label && next.source && next.medium && !twin);

  async function add() {
    setSaving(true);
    if (await saveLinks([next, ...config.links])) {
      setDraft(EMPTY);
      say(`${next.label} added. Copy it from the list.`);
    }
    setSaving(false);
  }

  const row = (l: TrackedLink, onRemove?: () => void) => (
    <LinkRow key={l.label + tagKey(l) + l.path} link={l} url={urlOf(siteUrl, l)} stat={statOf(l)} loaded={Boolean(stats)} days={days} leads={leadCount.get(tagKey(l)) ?? 0} say={say} onRemove={onRemove} />
  );

  return (
    <div className="grid gap-8">
      <Card
        title="Make a tracked link"
        note="Use a different link for every ad, post or poster. Then you can see which one people clicked, and which one brought a lead."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Your name for it">
            <input className={INPUT} maxLength={60} placeholder="e.g. Diwali ad, video 2" value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
          </Field>
          <Field label="Where you'll put it">
            <input className={INPUT} list="link-sources" maxLength={40} value={draft.source} onChange={(e) => setDraft({ ...draft, source: e.target.value })} />
            <datalist id="link-sources">
              {SOURCES.map((x) => (
                <option key={x} value={x} />
              ))}
            </datalist>
          </Field>
          <Field label="What kind">
            <select className={INPUT} value={draft.medium} onChange={(e) => setDraft({ ...draft, medium: e.target.value })}>
              {KINDS.map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Opens this page">
            <select className={INPUT} value={draft.path} onChange={(e) => setDraft({ ...draft, path: e.target.value })}>
              {PAGES.map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Campaign">
            <input className={INPUT} maxLength={40} placeholder="e.g. diwali" value={draft.campaign} onChange={(e) => setDraft({ ...draft, campaign: e.target.value })} />
          </Field>
          <Field label="Which ad or post (optional)">
            <input className={INPUT} maxLength={40} placeholder="e.g. video-2" value={draft.content} onChange={(e) => setDraft({ ...draft, content: e.target.value })} />
          </Field>
        </div>
        {twin && draft.label && (
          <p className="text-[13.5px] text-[var(--accent)]">
            &ldquo;{twin.label}&rdquo; already uses these tags. Change the campaign, or say which ad or post it is, so their clicks stay apart.
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <code className="min-w-0 flex-1 basis-[240px] break-all font-[family-name:var(--font-mono)] text-[12.5px] text-[var(--ink-3)]">{urlOf(siteUrl, next)}</code>
          <button className={SOLID} disabled={!ready || saving} onClick={add}>
            {saving ? "Adding…" : "Add link"}
          </button>
        </div>
      </Card>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[18px] font-medium">Your links</h2>
          <RangePicker days={days} setDays={setDays} busy={busy} />
        </div>
        {error && !stats && <p className="mb-3 text-[14px] text-[var(--ink-3)]">Couldn&apos;t load the click counts. The links still work. Press Refresh to try again.</p>}
        <ul className="grid gap-3">
          {config.links.map((l) => row(l, async () => (await saveLinks(config.links.filter((x) => x !== l))) && say(`${l.label} removed from the list`)))}
          {BUILT_IN.map((l) => row(l))}
        </ul>
        {others.length > 0 && (
          <>
            <h3 className="mb-3 mt-8 text-[14.5px] text-[var(--ink-2)]">Other tagged links people opened</h3>
            <ul className="grid gap-3">{others.map((l) => row(l))}</ul>
          </>
        )}
        <p className="mt-4 max-w-[72ch] text-[13px] leading-relaxed text-[var(--ink-3)]">
          An open is counted when the page loads from the link. Refreshing it doesn&apos;t count again. Instagram and Facebook count taps themselves, and
          their number is usually a bit higher, because some people leave before the page loads.
        </p>
      </section>

      <Card title="Your own visits">
        <Switch
          title="Don't count me on this browser"
          note="Turn it on here and on your phone, so testing your own links doesn't add clicks."
          on={skip}
          onChange={(v) => {
            try {
              if (v) localStorage.setItem(SKIP_KEY, "1");
              else localStorage.removeItem(SKIP_KEY);
              setSkip(v);
              say(v ? "Your visits on this browser won't count" : "Your visits on this browser count again");
            } catch {
              say("This browser wouldn't save that.", true);
            }
          }}
        />
      </Card>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-[13px] text-[var(--ink-2)]">{label}</span>
      {children}
    </label>
  );
}

function LinkRow({
  link,
  url,
  stat,
  loaded,
  days,
  leads,
  say,
  onRemove,
}: {
  link: TrackedLink;
  url: string;
  stat?: LinkStat;
  loaded: boolean;
  days: number;
  leads: number;
  say: Say;
  onRemove?: () => void;
}) {
  const facts = !loaded
    ? "…"
    : !stat?.allOpens
      ? "Not opened yet"
      : [
          `${plural(stat.opens, "open")} in ${days} days`,
          stat.opens ? `${stat.visitors === 1 ? "1 person" : `${stat.visitors} people`}` : "",
          stat.taps ? plural(stat.taps, "WhatsApp or call tap") : "",
          `${stat.allOpens.toLocaleString("en-IN")} in total`,
          `last opened ${ago(stat.last)}`,
        ]
          .filter(Boolean)
          .join(" · ");
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[var(--radius-md)] border border-[var(--rule)] bg-[var(--bg-raised)] p-4">
      <span className="w-[58px] shrink-0 text-center">
        <span className="block text-[26px] font-semibold leading-none tracking-[-0.02em]">{loaded ? (stat?.opens ?? 0) : "…"}</span>
        <span className="mt-1 block text-[11.5px] text-[var(--ink-3)]">opens</span>
      </span>
      <span className="min-w-0 flex-1 basis-[180px]">
        <span className="block text-[15.5px] font-medium">
          {link.label}
          {leads > 0 && <span className="ml-2 rounded-full bg-[var(--accent)] px-2 py-0.5 text-[11.5px] font-normal text-[var(--accent-ink)]">{plural(leads, "lead")}</span>}
        </span>
        <span className="mt-0.5 block text-[13px] text-[var(--ink-3)]">{facts}</span>
        <code className="mt-1 block truncate font-[family-name:var(--font-mono)] text-[12px] text-[var(--ink-3)]" title={url}>
          {url}
        </code>
      </span>
      <span className="flex gap-2">
        <CopyButton text={url} name={link.label} say={say} />
        {onRemove && (
          <button type="button" className={GHOST} onClick={onRemove} aria-label={`Remove ${link.label}`}>
            Remove
          </button>
        )}
      </span>
    </li>
  );
}
