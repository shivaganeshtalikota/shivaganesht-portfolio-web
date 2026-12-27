"use client";

import type { PackageKey, SiteConfig } from "@/lib/site-config";
import type { Originals } from "@/components/admin/AdminApp";
import { Card, GHOST, INPUT, Lines, Switch, Toggle, Wording } from "@/components/admin/ui";

export function HireTab({
  config,
  setConfig,
  originals,
}: {
  config: SiteConfig;
  setConfig: (c: SiteConfig) => void;
  originals: Originals;
}) {
  const h = config.hire;
  const set = (patch: Partial<SiteConfig["hire"]>) => setConfig({ ...config, hire: { ...h, ...patch } });
  const setPack = (k: PackageKey, patch: Partial<SiteConfig["hire"]["packages"][PackageKey]>) =>
    set({ packages: { ...h.packages, [k]: { ...h.packages[k], ...patch } } });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="Availability">
        <Switch title={'Show "slots open this month"'} on={h.showSlots} onChange={(v) => set({ showSlots: v })} />
        <div className="flex items-center justify-between gap-4">
          <span className="text-[14.5px]">Slots open</span>
          <span className="flex items-center gap-2">
            <button className={GHOST} onClick={() => set({ slotsOpen: Math.max(0, h.slotsOpen - 1) })} aria-label="One fewer">
              −
            </button>
            <span className="w-8 text-center text-[24px] font-semibold tabular-nums">{h.slotsOpen}</span>
            <button className={GHOST} onClick={() => set({ slotsOpen: Math.min(20, h.slotsOpen + 1) })} aria-label="One more">
              +
            </button>
          </span>
        </div>
        <Switch
          title="WhatsApp and call buttons"
          note="Off hides your number and every WhatsApp and call button. The quote form stays."
          on={h.showContact}
          onChange={(v) => set({ showContact: v })}
        />
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-[var(--ink-2)]">Notice bar at the top</span>
          <input
            className={INPUT}
            maxLength={140}
            value={h.notice}
            onChange={(e) => set({ notice: e.target.value })}
            placeholder="e.g. Diwali offer: free logo with every Business site this month"
          />
          <span className="mt-1 block text-[12px] text-[var(--ink-3)]">Leave empty to hide it.</span>
        </label>
      </Card>

      <Card title="Prices" note={'When prices are off, packages say "Quote in 24 hours".'}>
        <Switch title={'Show "from" prices on packages'} on={h.showPrices} onChange={(v) => set({ showPrices: v })} />
        {originals.packages.map((p) => (
          <label key={p.key} className="flex items-center justify-between gap-4">
            <span className="text-[14.5px]">{p.name}</span>
            <input
              className={`${INPUT} max-w-[180px]`}
              maxLength={24}
              value={h.prices[p.key]}
              onChange={(e) => set({ prices: { ...h.prices, [p.key]: e.target.value } })}
              placeholder="e.g. ₹9,999"
            />
          </label>
        ))}
      </Card>

      <Card wide title="First thing people read">
        <Wording
          label="Headline"
          max={120}
          value={h.headline}
          original={originals.hireHeadline}
          onChange={(v) => set({ headline: v })}
          hint="Put *stars* around a word to make it orange."
        />
        <Wording label="Text under it" rows={3} max={400} value={h.intro} original={originals.hireIntro} onChange={(v) => set({ intro: v })} />
        <Wording label="Main button" max={30} value={h.button} original={originals.hireButton} onChange={(v) => set({ button: v })} />
      </Card>

      {originals.packages.map((p) => (
        <Card key={p.key} title={`${p.name} package`}>
          <Wording label="Who it's for" max={80} value={h.packages[p.key].for} original={p.for} onChange={(v) => setPack(p.key, { for: v })} />
          <Wording label="One line about it" max={120} value={h.packages[p.key].line} original={p.line} onChange={(v) => setPack(p.key, { line: v })} />
          <Lines
            label="What's included"
            value={h.packages[p.key].items.length ? h.packages[p.key].items : p.items}
            onChange={(v) => setPack(p.key, { items: v.join("\n") === p.items.join("\n") ? [] : v })}
            hint="One per line, up to 8. Empty the box to bring the original list back."
          />
        </Card>
      ))}

      <Card title="Client sites on the page">
        <ul className="divide-y divide-[var(--rule)]">
          {originals.work.map((w) => {
            const on = !h.hiddenWork.includes(w.img);
            return (
              <li key={w.img} className="flex items-center justify-between gap-4 py-2.5">
                <span className={`min-w-0 truncate text-[14.5px] ${on ? "" : "text-[var(--ink-3)]"}`}>{w.name}</span>
                <Toggle
                  on={on}
                  label={`Show ${w.name}`}
                  onChange={(v) => set({ hiddenWork: v ? h.hiddenWork.filter((x) => x !== w.img) : [...h.hiddenWork, w.img] })}
                />
              </li>
            );
          })}
        </ul>
      </Card>

      <Card wide title="Extra questions" note="Shown after the ones already on the page, and read by Google and AI assistants.">
        {h.faq.map(([q, a], i) => (
          <div key={i} className="grid gap-2 border-t border-[var(--rule)] pt-4">
            <input
              className={INPUT}
              maxLength={140}
              placeholder="Question"
              aria-label={`Question ${i + 1}`}
              value={q}
              onChange={(e) => set({ faq: h.faq.map((x, j) => (j === i ? [e.target.value, x[1]] : x)) })}
            />
            <textarea
              className={`${INPUT} resize-y`}
              rows={3}
              maxLength={600}
              placeholder="Answer"
              aria-label={`Answer ${i + 1}`}
              value={a}
              onChange={(e) => set({ faq: h.faq.map((x, j) => (j === i ? [x[0], e.target.value] : x)) })}
            />
            <button type="button" className={`${GHOST} justify-self-start`} onClick={() => set({ faq: h.faq.filter((_, j) => j !== i) })}>
              Remove
            </button>
          </div>
        ))}
        {h.faq.length < 10 && (
          <button type="button" className={`${GHOST} justify-self-start`} onClick={() => set({ faq: [...h.faq, ["", ""]] })}>
            Add a question
          </button>
        )}
      </Card>
    </div>
  );
}
