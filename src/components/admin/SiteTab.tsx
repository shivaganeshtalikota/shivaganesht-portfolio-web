"use client";

import type { SiteConfig } from "@/lib/site-config";
import type { Originals } from "@/components/admin/AdminApp";
import { Card, GHOST, INPUT, Lines, Switch, Wording } from "@/components/admin/ui";

export function SiteTab({
  config,
  setConfig,
  originals,
}: {
  config: SiteConfig;
  setConfig: (c: SiteConfig) => void;
  originals: Originals;
}) {
  const s = config.site;
  const set = (patch: Partial<SiteConfig["site"]>) => setConfig({ ...config, site: { ...s, ...patch } });
  const now = s.now.length ? s.now : originals.now;
  // editing the list means it's fresh, so the date moves with it
  const setNow = (next: typeof now) =>
    set({ now: next, nowUpdated: new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" }) });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Availability badge" note="Shown on the home and contact pages, and told to Google.">
        <Switch title="Show it" on={s.available} onChange={(v) => set({ available: v })} />
        <Wording label="What it says" max={40} value={s.availableLabel} original={originals.availableLabel} onChange={(v) => set({ availableLabel: v })} />
      </Card>

      <Card title="Announcement" note="A thin bar above the menu on every page except /hire, which has its own notice bar.">
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-[var(--ink-2)]">What it says</span>
          <input className={INPUT} maxLength={90} placeholder="e.g. Speaking at T-Hub on 18 January. Come say hi." value={s.banner} onChange={(e) => set({ banner: e.target.value })} />
          <span className="mt-1 block text-[12px] text-[var(--ink-3)]">Leave empty to hide it.</span>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-[var(--ink-2)]">Where it goes (optional)</span>
          <input className={INPUT} maxLength={200} placeholder="/hire or https://…" value={s.bannerUrl} onChange={(e) => set({ bannerUrl: e.target.value.trim() })} />
          {badHref(s.bannerUrl) && <Bad />}
        </label>
      </Card>

      <Card wide title="Home page">
        <Wording label="Text under the big headline" rows={3} max={320} value={s.intro} original={originals.homeIntro} onChange={(v) => set({ intro: v })} />
        <div className="grid gap-4 md:grid-cols-3 md:gap-8">
          <Switch title="Speaking section" on={s.showSpeaking} onChange={(v) => set({ showSpeaking: v })} />
          <Switch title="Awards section" on={s.showRecognition} onChange={(v) => set({ showRecognition: v })} />
          <Switch title="Reviews section" on={s.showReviews} onChange={(v) => set({ showReviews: v })} />
        </div>
      </Card>

      <Card
        wide
        title="Now page"
        note={
          <>
            What you&apos;re doing at the moment, on /now. It says updated {s.nowUpdated || originals.nowUpdated}. The month changes by itself when you edit.
          </>
        }
      >
        <div className="grid gap-5 md:grid-cols-2">
          {now.map((sec, i) => (
            <div key={i} className="grid content-start gap-2">
              <input
                className={`${INPUT} font-medium`}
                maxLength={40}
                aria-label={`Section ${i + 1} heading`}
                value={sec.heading}
                onChange={(e) => setNow(now.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x)))}
              />
              <Lines
                label=""
                rows={5}
                value={sec.items}
                hint="One per line. Empty a section to take it off the page."
                onChange={(items) => setNow(now.map((x, j) => (j === i ? { ...x, items } : x)))}
              />
            </div>
          ))}
        </div>
        {now.length < 6 && (
          <button type="button" className={`${GHOST} justify-self-start`} onClick={() => setNow([...now, { heading: "", items: [] }])}>
            Add a section
          </button>
        )}
      </Card>

      <Card wide title="Reviews" note="Real words from real clients and students only. New ones show before the two already on the site.">
        {s.reviews.map((r, i) => {
          const edit = (patch: Partial<typeof r>) => set({ reviews: s.reviews.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
          return (
            <div key={i} className="grid gap-2 border-t border-[var(--rule)] pt-4 md:grid-cols-2">
              <textarea
                className={`${INPUT} resize-y md:col-span-2`}
                rows={3}
                maxLength={500}
                placeholder="What they said"
                aria-label={`Review ${i + 1}`}
                value={r.quote}
                onChange={(e) => edit({ quote: e.target.value })}
              />
              <input className={INPUT} maxLength={60} placeholder="Their name" aria-label={`Review ${i + 1} name`} value={r.name} onChange={(e) => edit({ name: e.target.value })} />
              <input
                className={INPUT}
                maxLength={60}
                placeholder="Who they are, e.g. Owner, Phone Revive"
                aria-label={`Review ${i + 1} context`}
                value={r.context}
                onChange={(e) => edit({ context: e.target.value })}
              />
              <button type="button" className={`${GHOST} justify-self-start`} onClick={() => set({ reviews: s.reviews.filter((_, j) => j !== i) })}>
                Remove
              </button>
            </div>
          );
        })}
        {s.reviews.length < 12 && (
          <button type="button" className={`${GHOST} justify-self-start`} onClick={() => set({ reviews: [...s.reviews, { quote: "", name: "", context: "" }] })}>
            Add a review
          </button>
        )}
      </Card>

      <Card wide title="Links page" note="The page for your Instagram bio, at /links. What you add here goes above the buttons already there.">
        {s.bioLinks.map((l, i) => {
          const edit = (patch: Partial<typeof l>) => set({ bioLinks: s.bioLinks.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
          return (
            <div key={i} className="grid items-start gap-2 border-t border-[var(--rule)] pt-4 md:grid-cols-[1fr_1fr_1.3fr_auto]">
              <input className={INPUT} maxLength={60} placeholder="Button text" aria-label={`Link ${i + 1} text`} value={l.label} onChange={(e) => edit({ label: e.target.value })} />
              <input className={INPUT} maxLength={60} placeholder="Small text (optional)" aria-label={`Link ${i + 1} small text`} value={l.note} onChange={(e) => edit({ note: e.target.value })} />
              <span>
                <input className={INPUT} maxLength={200} placeholder="/hire or https://…" aria-label={`Link ${i + 1} address`} value={l.href} onChange={(e) => edit({ href: e.target.value.trim() })} />
                {badHref(l.href) && <Bad />}
              </span>
              <button type="button" className={GHOST} onClick={() => set({ bioLinks: s.bioLinks.filter((_, j) => j !== i) })}>
                Remove
              </button>
            </div>
          );
        })}
        {s.bioLinks.length < 10 && (
          <button type="button" className={`${GHOST} justify-self-start`} onClick={() => set({ bioLinks: [...s.bioLinks, { label: "", note: "", href: "" }] })}>
            Add a link
          </button>
        )}
      </Card>
    </div>
  );
}

const badHref = (v: string) => Boolean(v) && !/^\/(?!\/)\S*$/.test(v) && !/^https:\/\/\S+\.\S+$/.test(v);
const Bad = () => <span className="mt-1 block text-[12px] text-[var(--accent)]">Start with / for a page here, or https:// for another site. It won&apos;t be saved like this.</span>;
