"use client";

import { useMemo, useState } from "react";
import type { GoogleRange, Lead, Stats } from "@/lib/admin-types";
import { ago, Card, GHOST, plural, RangePicker, SOLID } from "@/components/admin/ui";

export type Tools = { analytics: string; search: string; script: string; vercel: string };

const SOURCE_NAMES: Record<string, string> = {
  direct: "Typed in or no source",
  instagram: "Instagram",
  facebook: "Facebook",
  google: "Google",
  linkedin: "LinkedIn",
  whatsapp: "WhatsApp",
  youtube: "YouTube",
  chatgpt: "ChatGPT",
  x: "X",
};
export const sourceName = (s: string) => SOURCE_NAMES[s] ?? s;
const pageName = (p: string) => (p === "/" ? "Home" : p);
const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const istDay = (ms: number) => Math.floor((ms + 19_800_000) / 86_400_000);

export function OverviewTab({
  stats,
  busy,
  error,
  days,
  setDays,
  leads,
  tools,
  openLeads,
  openLinks,
}: {
  stats: Stats | null;
  busy: boolean;
  error: string;
  days: number;
  setDays: (d: number) => void;
  leads: Lead[] | null;
  tools: Tools;
  openLeads: () => void;
  openLinks: () => void;
}) {
  const requests = useMemo(() => {
    const today = istDay(Date.now());
    const age = (l: Lead) => today - istDay(new Date(l.when).getTime());
    const ls = leads ?? [];
    return {
      now: ls.filter((l) => age(l) < days).length,
      before: ls.filter((l) => age(l) >= days && age(l) < days * 2).length,
    };
  }, [leads, days]);

  // a change is only fair to show once the whole earlier period was counted
  const compare = Boolean(stats?.since && istDay(new Date(stats.since).getTime()) <= istDay(Date.now()) - days * 2 + 1);
  const s = stats;
  const google = s?.google?.ranges?.[String(days)] ?? null;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <RangePicker days={days} setDays={setDays} busy={busy} />
        {s?.since && <span className="text-[13px] text-[var(--ink-3)]">Counting since {new Date(s.since).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>}
      </div>

      {error && !s && (
        <Card title="Couldn't load your numbers">
          <p className="text-[14.5px] text-[var(--ink-2)]">
            {error === "unknown-action"
              ? "The Google script behind this panel needs its newest version deployed."
              : `The Google script didn't answer (${error}). Press Refresh to try again.`}
          </p>
        </Card>
      )}

      <div className={`grid gap-6 transition-opacity ${busy && s ? "opacity-60" : ""}`}>
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile label="Visitors" value={s?.now.visitors} before={compare ? s?.before.visitors : undefined} note={s ? plural(s.now.views, "page view") : ""} />
          <Tile label="Tracked link opens" value={s?.now.opens} before={compare ? s?.before.opens : undefined} note="See each link" onClick={openLinks} />
          <Tile
            label="WhatsApp and call taps"
            value={s ? s.now.whatsapp + s.now.call : undefined}
            before={compare && s ? s.before.whatsapp + s.before.call : undefined}
            note={s ? `${s.now.whatsapp} WhatsApp, ${s.now.call} call` : ""}
          />
          <Tile label="Leads" value={leads ? requests.now : undefined} before={leads && leads.length ? requests.before : undefined} note="Open leads" onClick={openLeads} />
        </section>

        {s && (
          <>
            <VisitorChart stats={s} />
            <Funnel stats={s} leads={leads ? requests.now : null} />
            <section className="grid gap-6 md:grid-cols-2">
              <Bars title="Where visitors came from" unit="visitor" rows={s.sources.map(([k, n]) => [sourceName(k), n])} />
              <Bars title="Pages they opened" unit="view" rows={s.pages.map(([k, n]) => [pageName(k), n])} />
              <Bars title="Cities" unit="visitor" rows={s.cities} />
              <Bars title="Phone or computer" unit="visitor" rows={s.devices} />
              {s.work.length > 0 && (
                <div className="grid md:col-span-2">
                  <Bars title="Client sites they opened from /hire" unit="click" rows={s.work} />
                </div>
              )}
            </section>
            <Google google={google} at={s.google?.at ?? ""} errors={s.google?.errors ?? []} tools={tools} />
          </>
        )}
      </div>

      <Card title="Open the full tools" note="For anything deeper than the numbers above.">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["Google Analytics", tools.analytics],
              ["Search Console", tools.search],
              ["Leads sheet", s?.sheet ?? ""],
              ["Vercel", tools.vercel],
            ] as const
          )
            .filter(([, href]) => href)
            .map(([label, href]) => (
              <a key={label} href={href} target="_blank" rel="noreferrer" className={GHOST}>
                {label}
              </a>
            ))}
        </div>
      </Card>
    </div>
  );
}

function Tile({
  label,
  value,
  before,
  note,
  onClick,
}: {
  label: string;
  value: number | string | undefined;
  before?: number;
  note?: string;
  onClick?: () => void;
}) {
  const diff = before === undefined || typeof value !== "number" ? null : value - before;
  return (
    <div className="flex flex-col rounded-[var(--radius-md)] border border-[var(--rule)] bg-[var(--bg-raised)] p-4">
      <span className="text-[13px] text-[var(--ink-3)]">{label}</span>
      <span className="mt-1.5 text-[30px] font-semibold leading-none tracking-[-0.02em]">
        {value === undefined ? "…" : typeof value === "number" ? value.toLocaleString("en-IN") : value}
      </span>
      {diff !== null && (
        <span className={`mt-2 text-[12.5px] ${diff > 0 ? "text-[var(--ink)]" : "text-[var(--ink-3)]"}`}>
          {diff === 0 ? "Same as the period before" : `${diff > 0 ? "▲" : "▼"} ${Math.abs(diff).toLocaleString("en-IN")} on the period before`}
        </span>
      )}
      {note &&
        (onClick ? (
          <button type="button" onClick={onClick} className="mt-2 self-start text-[12.5px] text-[var(--ink-2)] underline underline-offset-2 hover:text-[var(--ink)]">
            {note}
          </button>
        ) : (
          <span className="mt-2 text-[12.5px] text-[var(--ink-3)]">{note}</span>
        ))}
    </div>
  );
}

/* Where /hire loses people, in the order things happen. */
function Funnel({ stats, leads }: { stats: Stats; leads: number | null }) {
  const opened = stats.pages.find(([p]) => p === "/hire")?.[1] ?? 0;
  const steps: [string, number | null, string][] = [
    ["Opened /hire", opened, "page views"],
    ["Started the quote form", stats.now.form, "tapped into a box"],
    ["Tapped WhatsApp or call", stats.now.whatsapp + stats.now.call, "these don't show up as leads"],
    ["Sent you a request", leads, "all leads in this period"],
  ];
  return (
    <Card title="From visit to lead" note="If many people open the page and few start the form, the ad is reaching the wrong people or the first screen isn't convincing them.">
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(([label, n, note]) => (
          <li key={label} className="rounded-[var(--radius-sm)] border border-[var(--rule)] p-3.5">
            <span className="block text-[13.5px] text-[var(--ink-2)]">{label}</span>
            <span className="mt-1.5 flex items-baseline gap-2">
              <strong className="text-[24px] font-semibold leading-none tabular-nums">{n === null ? "…" : n.toLocaleString("en-IN")}</strong>
              {opened > 0 && n !== null && label !== "Opened /hire" && (
                <span className="text-[13px] text-[var(--ink-3)]">{Math.round((n / opened) * 100)}% of opens</span>
              )}
            </span>
            <span className="mt-1.5 block text-[12.5px] text-[var(--ink-3)]">{note}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

const nice = (n: number) => {
  if (n <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 4, 5, 8, 10].map((x) => x * p).find((x) => x >= n) ?? n;
};

/* Visitors per day as columns; per week over 90 days, where daily columns
   would be hairlines on a phone. */
function VisitorChart({ stats }: { stats: Stats }) {
  const [at, setAt] = useState<number | null>(null);
  const weekly = stats.days === 90;
  const bars = useMemo(() => {
    if (!weekly) return stats.daily.map((d) => ({ label: day(d.day), visitors: d.visitors, views: d.views }));
    const out: { label: string; visitors: number; views: number }[] = [];
    // count back from today so the last column is always a full seven days
    for (let end = stats.daily.length; end > 0; end -= 7) {
      const part = stats.daily.slice(Math.max(0, end - 7), end);
      out.unshift({
        label: `${day(part[0].day)} to ${day(part[part.length - 1].day)}`,
        visitors: part.reduce((a, d) => a + d.visitors, 0),
        views: part.reduce((a, d) => a + d.views, 0),
      });
    }
    return out;
  }, [stats, weekly]);
  const top = nice(Math.max(...bars.map((b) => b.visitors)));
  const empty = bars.every((b) => !b.visitors);
  const hot = at === null ? null : bars[at];
  const x = at === null ? 0 : ((at + 0.5) / bars.length) * 100;

  return (
    <Card title={weekly ? "Visitors each week" : "Visitors each day"} note="Each person is counted once a day.">
      {empty ? (
        <p className="py-10 text-center text-[14.5px] text-[var(--ink-3)]">No visits in this period yet.</p>
      ) : (
        <div className="grid grid-cols-[auto_1fr] gap-x-3">
          <div className="flex h-[180px] flex-col justify-between text-right text-[11.5px] tabular-nums leading-none text-[var(--ink-3)]" aria-hidden>
            <span>{top}</span>
            <span>{top / 2}</span>
            <span>0</span>
          </div>
          <div className="relative h-[180px]" onPointerLeave={() => setAt(null)}>
            <div className="absolute inset-0 flex flex-col justify-between" aria-hidden>
              <i className="h-px bg-[var(--rule)]" />
              <i className="h-px bg-[var(--rule)]" />
              <i className="h-px bg-[var(--rule-strong)]" />
            </div>
            <div className="absolute inset-0 flex">
              {bars.map((b, i) => (
                <button
                  key={b.label}
                  type="button"
                  aria-label={`${b.label}: ${plural(b.visitors, "visitor")}, ${plural(b.views, "page view")}`}
                  className="flex h-full min-w-0 flex-1 items-end justify-center px-px outline-none"
                  onPointerEnter={() => setAt(i)}
                  onFocus={() => setAt(i)}
                  onBlur={() => setAt(null)}
                >
                  <span
                    className="block w-full max-w-[24px] rounded-t-[4px] bg-[var(--accent)] transition-opacity"
                    style={{ height: `${(b.visitors / top) * 100}%`, opacity: at === null || at === i ? 1 : 0.45 }}
                  />
                </button>
              ))}
            </div>
            {hot && (
              <div
                className="pointer-events-none absolute -top-2 z-10 whitespace-nowrap rounded-[var(--radius-sm)] border border-[var(--rule-strong)] bg-[var(--bg-raised)] px-3 py-2 text-[12.5px] shadow-[var(--shadow-lg)]"
                style={{ left: `${x}%`, transform: `translate(${x < 25 ? "0" : x > 75 ? "-100%" : "-50%"}, -60%)` }}
              >
                <strong className="block text-[14px]">{plural(hot.visitors, "visitor")}</strong>
                <span className="text-[var(--ink-3)]">
                  {hot.label} · {plural(hot.views, "page view")}
                </span>
              </div>
            )}
          </div>
          <span />
          <div className="mt-2 flex justify-between text-[11.5px] text-[var(--ink-3)]" aria-hidden>
            <span>{bars[0].label.split(" to ")[0]}</span>
            <span>Today</span>
          </div>
        </div>
      )}
      <details className="text-[13px]">
        <summary className="cursor-pointer text-[var(--ink-3)] hover:text-[var(--ink)]">Show as a table</summary>
        <div className="mt-3 max-h-[260px] overflow-auto">
          <table className="w-full text-left tabular-nums">
            <thead className="text-[var(--ink-3)]">
              <tr>
                <th className="py-1 font-normal">{weekly ? "Week" : "Day"}</th>
                <th className="py-1 text-right font-normal">Visitors</th>
                <th className="py-1 text-right font-normal">Page views</th>
              </tr>
            </thead>
            <tbody>
              {[...bars].reverse().map((b) => (
                <tr key={b.label} className="border-t border-[var(--rule)]">
                  <td className="py-1.5">{b.label}</td>
                  <td className="py-1.5 text-right">{b.visitors}</td>
                  <td className="py-1.5 text-right">{b.views}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Card>
  );
}

function Bars({ title, unit, rows }: { title: string; unit: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <Card title={title}>
      {rows.length === 0 ? (
        <p className="text-[14px] text-[var(--ink-3)]">Nothing yet.</p>
      ) : (
        <ul className="grid gap-3">
          {rows.map(([label, n]) => (
            <li key={label} title={`${label}: ${plural(n, unit)}`}>
              <span className="flex items-baseline justify-between gap-4 text-[14px]">
                <span className="min-w-0 truncate">{label}</span>
                <span className="tabular-nums text-[var(--ink-2)]">{n.toLocaleString("en-IN")}</span>
              </span>
              <span className="mt-1.5 block h-2 rounded-r-[4px] bg-[var(--accent)]" style={{ width: `${Math.max(1.5, (n / max) * 100)}%` }} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

const cell = (v: string | number | undefined, dp = 0) =>
  typeof v === "number" ? v.toLocaleString("en-IN", { maximumFractionDigits: dp }) : (v ?? "");

function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13.5px] tabular-nums">
        <thead className="text-[12.5px] text-[var(--ink-3)]">
          <tr>
            {head.map((h, i) => (
              <th key={h} className={`py-1.5 font-normal ${i ? "pl-4 text-right" : ""}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-[var(--rule)]">
              {r.map((v, j) => (
                <td key={j} className={`py-2 ${j ? "whitespace-nowrap pl-4 text-right" : "max-w-[240px] truncate"}`}>
                  {cell(v, 1)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Google({ google, at, errors, tools }: { google: GoogleRange | null; at: string; errors: string[]; tools: Tools }) {
  if (!google) {
    return (
      <Card
        title="Connect Google Analytics and Search"
        note="Google has to hear from you that this panel may read your numbers. You do this once."
      >
        <ol className="grid gap-2 text-[14.5px] text-[var(--ink-2)]">
          <li>1. Open the Google script with the button below.</li>
          <li>
            2. At the top, next to Debug, choose <strong className="font-medium text-[var(--ink)]">connectGoogle</strong>, then press{" "}
            <strong className="font-medium text-[var(--ink)]">Run</strong>.
          </li>
          <li>3. Press Review permissions, pick your account and allow it.</li>
          <li>4. Come back here and press Refresh.</li>
        </ol>
        <a href={tools.script} target="_blank" rel="noreferrer" className={`${SOLID} justify-self-start`}>
          Open the Google script
        </a>
      </Card>
    );
  }
  const t = google.totals?.now;
  const f = google.search?.now;
  const perPerson = t && t[0] ? Math.round(t[3] / t[0]) : 0;
  const searchFailed = google.search === null;
  return (
    <section className="grid gap-6 md:grid-cols-2">
      <Card title="Google Analytics" note={`From Google, updated ${ago(at)}. It counts a little differently, so expect small gaps from the numbers above.`}>
        {t ? (
          <div className="grid grid-cols-3 gap-3">
            <Tile label="People" value={t[0]} />
            <Tile label="Visits" value={t[1]} />
            <Tile label="Time each" value={perPerson >= 60 ? `${Math.floor(perPerson / 60)}m ${perPerson % 60}s` : `${perPerson}s`} />
          </div>
        ) : (
          <p className="text-[14px] text-[var(--ink-3)]">Google has nothing for this period.</p>
        )}
        {google.campaigns && google.campaigns.length > 0 && (
          <Table
            head={["Source and campaign", "Visits", "People"]}
            rows={google.campaigns.map(([src, camp, sessions, users]) => [
              /^\((direct|organic|referral|not set)\)$/.test(String(camp)) ? String(src) : `${src}, ${camp}`,
              sessions,
              users,
            ])}
          />
        )}
      </Card>
      <Card title="Google Search" note="How the site does in Google results. Google adds these two to three days late.">
        {f ? (
          <div className="grid grid-cols-3 gap-3">
            <Tile label="Clicks" value={f[0]} />
            <Tile label="Times shown" value={f[1]} />
            <Tile label="Average place" value={f[2] ? f[2].toFixed(1) : "–"} />
          </div>
        ) : (
          <p className="text-[14px] text-[var(--ink-3)]">
            {searchFailed ? "Google Analytics can't see Search Console yet. A new link between them takes a day or two to fill." : "Nothing from Google Search in this period yet."}
          </p>
        )}
        {google.searchPages && google.searchPages.some((r) => Number(r[2]) > 0) && (
          <Table
            head={["Page", "Clicks", "Shown", "Place"]}
            rows={google.searchPages.filter((r) => Number(r[2]) > 0).map(([p, c, i, pos]) => [pageName(String(p)), c, i, pos])}
          />
        )}
        <a href={tools.search} target="_blank" rel="noreferrer" className={`${GHOST} justify-self-start`}>
          See the words people searched
        </a>
      </Card>
      {errors.length > 0 && !searchFailed && <p className="text-[12.5px] text-[var(--ink-3)] md:col-span-2">Google left out: {errors[0]}</p>}
    </section>
  );
}
