"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { STATUSES, type Lead } from "@/lib/admin-types";
import type { ExtraProject, SiteConfig } from "@/lib/site-config";
import { SecurityTab } from "@/components/admin/SecurityTab";

type ProjectRow = { slug: string; name: string; group: string; featured: boolean; href: string };
type Tab = "leads" | "projects" | "hire" | "security";

const INPUT =
  "w-full rounded-[var(--radius-sm)] border border-[var(--rule-strong)] bg-[var(--bg)] px-3 py-2 text-[14.5px] text-[var(--ink)] outline-none focus:border-[var(--ink-3)]";
const BTN =
  "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-[13.5px] transition-all active:scale-[0.97] disabled:opacity-50";
const SOLID = `${BTN} bg-[var(--ink)] text-[var(--bg)] hover:opacity-85`;
const GHOST = `${BTN} border border-[var(--rule-strong)] text-[var(--ink)] hover:bg-[var(--fill)]`;

const STATUS_TONE: Record<string, string> = {
  new: "bg-[var(--accent)] text-[var(--accent-ink)]",
  contacted: "bg-[#2563eb] text-white",
  "call booked": "bg-[#7c3aed] text-white",
  quoted: "bg-[#d97706] text-white",
  won: "bg-[#16a34a] text-white",
  lost: "bg-[var(--fill-2)] text-[var(--ink-3)]",
};

function ago(iso: string) {
  const t = new Date(iso).getTime();
  if (!t) return "";
  const s = (Date.now() - t) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const num = (v: unknown) => Number(String(v ?? "").replace(/[^\d.]/g, "")) || 0;

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative inline-block h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-[var(--accent)]" : "bg-[var(--fill-2)]"}`}
    >
      <span
        className={`absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-[22px]" : "translate-x-0.5"}`}
      />
    </button>
  );
}

function Toast({ msg }: { msg: { text: string; bad?: boolean } | null }) {
  if (!msg) return null;
  return (
    <div
      role="status"
      className={`fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 text-[14px] shadow-[var(--shadow-lg)] ${
        msg.bad ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "bg-[var(--ink)] text-[var(--bg)]"
      }`}
    >
      {msg.text}
    </div>
  );
}

export function AdminApp({
  projects,
  siteUrl,
  hasAuthenticator,
}: {
  projects: ProjectRow[];
  siteUrl: string;
  hasAuthenticator: boolean;
}) {
  const [tab, setTab] = useState<Tab>("leads");
  const [authOn, setAuthOn] = useState(hasAuthenticator);
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [leadsErr, setLeadsErr] = useState("");
  const [config, setConfig] = useState<SiteConfig | null>(null);
  const [savedConfig, setSavedConfig] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ text: string; bad?: boolean } | null>(null);

  const say = useCallback((text: string, bad = false) => {
    setToast({ text, bad });
    window.setTimeout(() => setToast(null), 2600);
  }, []);

  const signOutIfExpired = (status: number) => {
    if (status === 401) window.location.reload();
  };

  const load = useCallback(async () => {
    setLoading(true);
    setLeadsErr("");
    const [l, c] = await Promise.allSettled([
      fetch("/api/admin/leads", { cache: "no-store" }),
      fetch("/api/admin/config", { cache: "no-store" }),
    ]);
    if (l.status === "fulfilled") {
      signOutIfExpired(l.value.status);
      const d = (await l.value.json().catch(() => ({}))) as { ok?: boolean; leads?: Lead[]; error?: string };
      if (d.ok) setLeads(d.leads ?? []);
      else setLeadsErr(d.error ?? "Couldn't load leads");
    } else setLeadsErr("Couldn't reach the server");
    if (c.status === "fulfilled") {
      const d = (await c.value.json().catch(() => ({}))) as { ok?: boolean; config?: SiteConfig };
      if (d.ok && d.config) {
        setConfig(d.config);
        setSavedConfig(JSON.stringify(d.config));
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // refresh leads when you come back to the tab
  useEffect(() => {
    const onVis = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [load]);

  const dirty = config ? JSON.stringify(config) !== savedConfig : false;

  async function saveConfig() {
    if (!config) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      });
      signOutIfExpired(res.status);
      const d = (await res.json().catch(() => ({}))) as { ok?: boolean; config?: SiteConfig };
      if (d.ok && d.config) {
        setConfig(d.config);
        setSavedConfig(JSON.stringify(d.config));
        say("Saved. Live on the site now.");
      } else say("Couldn't save. Try again.", true);
    } catch {
      say("Couldn't reach the server.", true);
    }
    setSaving(false);
  }

  async function updateLead(id: string, patch: Partial<Pick<Lead, "status" | "notes" | "value">>) {
    const before = leads;
    setLeads((ls) => ls?.map((l) => (l.id === id ? { ...l, ...patch } : l)) ?? ls);
    try {
      const res = await fetch("/api/admin/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      signOutIfExpired(res.status);
      const d = (await res.json().catch(() => ({}))) as { ok?: boolean };
      if (!d.ok) throw new Error();
      say("Updated");
    } catch {
      setLeads(before);
      say("Couldn't update that lead.", true);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    window.location.reload();
  }

  return (
    <div className="min-h-[100svh] pb-24">
      <header className="sticky top-0 z-40 border-b border-[var(--rule)] bg-[var(--glass)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div className="flex items-baseline gap-3">
            <span className="font-[family-name:var(--font-serif)] text-[24px] leading-none">Admin</span>
            <span className="mono-sm hidden text-[11px] text-[var(--ink-3)] sm:inline">shivaganeshtalikota</span>
          </div>
          <nav className="order-last flex w-full items-center justify-between gap-1 rounded-full border border-[var(--rule)] p-1 sm:order-none sm:w-auto sm:justify-start">
            {(
              [
                ["leads", "Leads"],
                ["projects", "Projects"],
                ["hire", "Hire page"],
                ["security", "Security"],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] transition-colors sm:px-4 sm:text-[13.5px] ${
                  tab === k ? "bg-[var(--ink)] text-[var(--bg)]" : "text-[var(--ink-2)] hover:text-[var(--ink)]"
                }`}
              >
                {l}
                {k === "leads" && leads && leads.filter((x) => x.status === "new").length > 0 && (
                  <span className="ml-1.5 rounded-full bg-[var(--accent)] px-1.5 text-[11px] text-[var(--accent-ink)]">
                    {leads.filter((x) => x.status === "new").length}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button onClick={load} className={GHOST} disabled={loading} aria-label="Refresh">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={loading ? "animate-spin" : ""} aria-hidden>
                <path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5" />
              </svg>
              <span className="hidden sm:inline">{loading ? "Loading" : "Refresh"}</span>
            </button>
            <a href="/hire" target="_blank" className={GHOST}>
              View /hire
            </a>
            <button onClick={logout} className={GHOST}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-5 pt-8">
        {!authOn && tab !== "security" && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--accent)] bg-[var(--accent-wash)] px-5 py-3.5">
            <p className="text-[14.5px]">Your authenticator isn&apos;t set up yet, so a PIN is all it takes to get in here.</p>
            <button className={SOLID} onClick={() => setTab("security")}>
              Set it up
            </button>
          </div>
        )}
        {tab === "leads" && <LeadsTab leads={leads} error={leadsErr} onUpdate={updateLead} />}
        {tab === "projects" && config && (
          <ProjectsTab projects={projects} config={config} setConfig={setConfig} />
        )}
        {tab === "hire" && config && <HireTab config={config} setConfig={setConfig} siteUrl={siteUrl} />}
        {tab === "security" && <SecurityTab on={authOn} setOn={setAuthOn} say={say} />}
        {(tab === "projects" || tab === "hire") && !config && <p className="text-[var(--ink-3)]">{loading ? "Loading…" : "Couldn't load settings. Refresh."}</p>}
      </main>

      {(tab === "projects" || tab === "hire") && dirty && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--rule)] bg-[var(--glass)] backdrop-blur-xl">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-5 py-3">
            <span className="text-[14px] text-[var(--ink-2)]">Unsaved changes</span>
            <div className="flex gap-2">
              <button className={GHOST} onClick={() => setConfig(JSON.parse(savedConfig))}>
                Discard
              </button>
              <button className={SOLID} onClick={saveConfig} disabled={saving}>
                {saving ? "Saving…" : "Save & publish"}
              </button>
            </div>
          </div>
        </div>
      )}
      <Toast msg={toast} />
    </div>
  );
}

/* ── leads ─────────────────────────────────────────────────────── */

function LeadsTab({
  leads,
  error,
  onUpdate,
}: {
  leads: Lead[] | null;
  error: string;
  onUpdate: (id: string, patch: Partial<Pick<Lead, "status" | "notes" | "value">>) => void;
}) {
  const [filter, setFilter] = useState<string>("open");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const ls = leads ?? [];
    const week = Date.now() - 7 * 86400_000;
    const won = ls.filter((l) => l.status === "won");
    const decided = ls.filter((l) => l.status === "won" || l.status === "lost").length;
    return {
      total: ls.length,
      fresh: ls.filter((l) => l.status === "new").length,
      week: ls.filter((l) => new Date(l.when).getTime() > week).length,
      pipeline: ls.filter((l) => !["won", "lost"].includes(l.status)).reduce((a, l) => a + num(l.value), 0),
      revenue: won.reduce((a, l) => a + num(l.value), 0),
      rate: decided ? Math.round((won.length / decided) * 100) : 0,
    };
  }, [leads]);

  const sources = useMemo(() => {
    const m = new Map<string, number>();
    for (const l of leads ?? []) {
      const s = (l.source || "direct").match(/source=([^\s]+)/)?.[1] ?? (l.source || "direct").split(" ")[0];
      m.set(s, (m.get(s) ?? 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [leads]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (leads ?? []).filter((l) => {
      if (filter === "open" && ["won", "lost"].includes(l.status)) return false;
      if (filter !== "open" && filter !== "all" && l.status !== filter) return false;
      if (!t) return true;
      return [l.name, l.email, l.phone, l.organisation, l.message, l.need, l.notes].join(" ").toLowerCase().includes(t);
    });
  }, [leads, filter, q]);

  if (error && !leads) {
    return (
      <div className="surface p-6">
        <p className="text-[15px]">Couldn&apos;t load leads ({error}).</p>
        <p className="mt-2 text-[14px] text-[var(--ink-3)]">
          Check CONTACT_SCRIPT_URL and CONTACT_SECRET in Vercel, and that the Apps Script deployment is live.
        </p>
      </div>
    );
  }

  return (
    <div>
      <section className="grid grid-cols-2 gap-3 md:grid-cols-6">
        {[
          ["New", String(stats.fresh), true],
          ["This week", String(stats.week)],
          ["All leads", String(stats.total)],
          ["Pipeline", inr(stats.pipeline)],
          ["Won", inr(stats.revenue)],
          ["Win rate", `${stats.rate}%`],
        ].map(([l, v, hot]) => (
          <div key={l as string} className={`rounded-[var(--radius-md)] border p-4 ${hot ? "border-[var(--accent)]" : "border-[var(--rule)]"}`}>
            <span className="block text-[12px] uppercase tracking-wider text-[var(--ink-3)]">{l}</span>
            <span className="mt-1.5 block font-[family-name:var(--font-serif)] text-[30px] leading-none">{leads ? v : "…"}</span>
          </div>
        ))}
      </section>

      {sources.length > 0 && (
        <p className="mt-4 flex flex-wrap items-center gap-2 text-[13px] text-[var(--ink-3)]">
          Where leads come from:
          {sources.map(([s, n]) => (
            <span key={s} className="rounded-full border border-[var(--rule)] px-2.5 py-0.5 text-[var(--ink-2)]">
              {s} · {n}
            </span>
          ))}
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-2">
        {["open", "all", ...STATUSES].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-full border px-3.5 py-1.5 text-[13px] capitalize ${
              filter === s ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]" : "border-[var(--rule)] text-[var(--ink-2)]"
            }`}
          >
            {s}
          </button>
        ))}
        <input
          className={`${INPUT} ml-auto max-w-[260px]`}
          placeholder="Search name, phone, notes…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <ul className="mt-5 grid gap-3">
        {leads === null && <li className="text-[var(--ink-3)]">Loading leads…</li>}
        {leads && shown.length === 0 && (
          <li className="rounded-[var(--radius-md)] border border-dashed border-[var(--rule-strong)] p-8 text-center text-[var(--ink-3)]">
            {leads.length === 0 ? "No leads yet. Share /hire and they'll land here." : "Nothing matches this filter."}
          </li>
        )}
        {shown.map((l) => (
          <LeadCard key={l.id} lead={l} open={openId === l.id} onToggle={() => setOpenId(openId === l.id ? null : l.id)} onUpdate={onUpdate} />
        ))}
      </ul>
    </div>
  );
}

function LeadCard({
  lead: l,
  open,
  onToggle,
  onUpdate,
}: {
  lead: Lead;
  open: boolean;
  onToggle: () => void;
  onUpdate: (id: string, patch: Partial<Pick<Lead, "status" | "notes" | "value">>) => void;
}) {
  const [notes, setNotes] = useState(l.notes ?? "");
  const [value, setValue] = useState(String(l.value ?? ""));
  useEffect(() => {
    setNotes(l.notes ?? "");
    setValue(String(l.value ?? ""));
  }, [l.notes, l.value]);

  const digits = String(l.phone ?? "").replace(/\D/g, "");
  const wa = digits ? `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}?text=${encodeURIComponent(`Hi ${String(l.name).split(" ")[0]}, this is Shiva Ganesh. Thanks for reaching out about your ${l.need ? String(l.need).toLowerCase() : "project"}. When's a good time for a quick call?`)}` : "";
  const mail = `mailto:${l.email}?subject=${encodeURIComponent(`Your ${l.need || "website"} enquiry`)}&body=${encodeURIComponent(`Hi ${String(l.name).split(" ")[0]},\n\nThanks for getting in touch. `)}`;

  return (
    <li className={`overflow-hidden rounded-[var(--radius-md)] border bg-[var(--bg-raised)] ${l.status === "new" ? "border-[var(--accent)]" : "border-[var(--rule)]"}`}>
      <button onClick={onToggle} className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 p-4 text-left">
        <span className={`rounded-full px-2.5 py-0.5 text-[11.5px] capitalize ${STATUS_TONE[l.status] ?? STATUS_TONE.new}`}>{l.status || "new"}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-medium">
            {l.name}
            {l.organisation && <span className="font-normal text-[var(--ink-3)]"> · {l.organisation}</span>}
          </span>
          <span className="block truncate text-[13px] text-[var(--ink-3)]">
            {[l.need || l.topic, l.budget, l.source].filter(Boolean).join(" · ")}
          </span>
        </span>
        {num(l.value) > 0 && <span className="text-[14px] text-[var(--ink-2)]">{inr(num(l.value))}</span>}
        <span className="text-[13px] text-[var(--ink-3)]">{ago(l.when)}</span>
      </button>

      {open && (
        <div className="grid gap-5 border-t border-[var(--rule)] p-4 md:grid-cols-[1.2fr_1fr]">
          <div className="grid content-start gap-3 text-[14.5px]">
            <div className="flex flex-wrap gap-2">
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" className={`${BTN} bg-[#25D366] text-white`}>
                  WhatsApp
                </a>
              )}
              {digits && (
                <a href={`tel:${l.phone}`} className={GHOST}>
                  Call {l.phone}
                </a>
              )}
              <a href={mail} className={GHOST}>
                Email
              </a>
            </div>
            <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 text-[14px]">
              <dt className="text-[var(--ink-3)]">Email</dt>
              <dd className="break-all">{l.email}</dd>
              <dt className="text-[var(--ink-3)]">Topic</dt>
              <dd>{l.topic}</dd>
              <dt className="text-[var(--ink-3)]">Came from</dt>
              <dd className="break-all">{l.source || "direct"}</dd>
              <dt className="text-[var(--ink-3)]">Page</dt>
              <dd className="break-all">{l.page}</dd>
              <dt className="text-[var(--ink-3)]">Received</dt>
              <dd>{new Date(l.when).toLocaleString("en-IN")}</dd>
            </dl>
            {l.message && <p className="whitespace-pre-wrap rounded-[var(--radius-sm)] bg-[var(--fill)] p-3 leading-relaxed">{l.message}</p>}
          </div>
          <div className="grid content-start gap-3">
            <label className="block">
              <span className="mb-1.5 block text-[12.5px] text-[var(--ink-3)]">Status</span>
              <div className="flex flex-wrap gap-1.5">
                {STATUSES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => s !== l.status && onUpdate(l.id, { status: s })}
                    className={`rounded-full px-3 py-1 text-[12.5px] capitalize ${
                      l.status === s ? STATUS_TONE[s] : "border border-[var(--rule)] text-[var(--ink-2)] hover:border-[var(--ink-3)]"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[12.5px] text-[var(--ink-3)]">Deal value (₹)</span>
              <input className={INPUT} inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ""))} placeholder="e.g. 25000" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[12.5px] text-[var(--ink-3)]">Notes</span>
              <textarea className={`${INPUT} min-h-[96px]`} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Call notes, what they want, next step…" />
            </label>
            <button
              className={SOLID}
              disabled={notes === (l.notes ?? "") && value === String(l.value ?? "")}
              onClick={() => onUpdate(l.id, { notes, value })}
            >
              Save notes
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

/* ── projects ──────────────────────────────────────────────────── */

const EMPTY_EXTRA: ExtraProject = { slug: "", name: "", url: "https://", tagline: "", group: "client", year: String(new Date().getFullYear()) };

function ProjectsTab({
  projects,
  config,
  setConfig,
}: {
  projects: ProjectRow[];
  config: SiteConfig;
  setConfig: (c: SiteConfig) => void;
}) {
  const [draft, setDraft] = useState<ExtraProject>(EMPTY_EXTRA);
  const o = config.projects;

  const setOverride = (slug: string, patch: Partial<{ hidden: boolean; featured: boolean; badge: string }>) => {
    const next = { ...(o[slug] ?? {}), ...patch };
    if (!next.hidden) delete next.hidden;
    if (!next.badge) delete next.badge;
    setConfig({ ...config, projects: { ...o, [slug]: next } });
  };

  const addExtra = () => {
    if (!draft.name.trim() || !/^https:\/\/\S+\.\S+/.test(draft.url)) return;
    setConfig({ ...config, extra: [{ ...draft, slug: draft.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") }, ...config.extra] });
    setDraft(EMPTY_EXTRA);
  };

  const groups = ["client", "product", "lab", "earlier"];

  return (
    <div className="grid gap-10">
      <section className="surface p-5 md:p-6">
        <h2 className="text-[18px] font-medium">Add a new client project</h2>
        <p className="mt-1 text-[13.5px] text-[var(--ink-3)]">Shows at the top of its section on /projects as soon as you save. Live links only.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_1.2fr_110px_90px]">
          <input className={INPUT} placeholder="Name, e.g. Sri Sai Clinic" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          <input className={INPUT} placeholder="https://their-site.com" value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value.trim() })} />
          <select className={INPUT} value={draft.group} onChange={(e) => setDraft({ ...draft, group: e.target.value as ExtraProject["group"] })}>
            <option value="client">Client</option>
            <option value="product">Product</option>
            <option value="lab">Lab</option>
          </select>
          <input className={INPUT} placeholder="Year" value={draft.year} onChange={(e) => setDraft({ ...draft, year: e.target.value })} />
          <input
            className={`${INPUT} md:col-span-3`}
            placeholder="One line: what it is and what it does for them"
            value={draft.tagline}
            onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
          />
          <button className={SOLID} onClick={addExtra} disabled={!draft.name.trim() || !/^https:\/\/\S+\.\S+/.test(draft.url)}>
            Add
          </button>
        </div>
      </section>

      {config.extra.length > 0 && (
        <section>
          <h2 className="mb-3 text-[13px] uppercase tracking-wider text-[var(--ink-3)]">Added from admin</h2>
          <ul className="divide-y divide-[var(--rule)] rounded-[var(--radius-md)] border border-[var(--rule)]">
            {config.extra.map((e, i) => (
              <li key={e.slug + i} className="flex flex-wrap items-center gap-3 p-3">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px]">{e.name}</span>
                  <a href={e.url} target="_blank" rel="noreferrer" className="block truncate text-[12.5px] text-[var(--ink-3)] hover:text-[var(--accent)]">
                    {e.url}
                  </a>
                </span>
                <span className="text-[12px] capitalize text-[var(--ink-3)]">{e.group}</span>
                <input
                  className={`${INPUT} !w-[130px]`}
                  placeholder="Badge"
                  value={e.badge ?? ""}
                  onChange={(ev) => setConfig({ ...config, extra: config.extra.map((x, j) => (j === i ? { ...x, badge: ev.target.value } : x)) })}
                />
                <span className="flex items-center gap-2 text-[12.5px] text-[var(--ink-3)]">
                  Visible
                  <Toggle on={!e.hidden} label={`Show ${e.name}`} onChange={(v) => setConfig({ ...config, extra: config.extra.map((x, j) => (j === i ? { ...x, hidden: !v } : x)) })} />
                </span>
                <button className={GHOST} onClick={() => setConfig({ ...config, extra: config.extra.filter((_, j) => j !== i) })}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {groups.map((g) => {
        const rows = projects.filter((p) => p.group === g);
        if (!rows.length) return null;
        return (
          <section key={g}>
            <h2 className="mb-3 text-[13px] uppercase tracking-wider text-[var(--ink-3)]">{g}</h2>
            <ul className="divide-y divide-[var(--rule)] rounded-[var(--radius-md)] border border-[var(--rule)]">
              {rows.map((p) => {
                const ov = o[p.slug] ?? {};
                const visible = !ov.hidden;
                const featured = ov.featured ?? p.featured;
                return (
                  <li key={p.slug} className={`flex flex-wrap items-center gap-3 p-3 ${visible ? "" : "opacity-55"}`}>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px]">{p.name}</span>
                      {p.href ? (
                        <a href={p.href} target="_blank" rel="noreferrer" className="block truncate text-[12.5px] text-[var(--ink-3)] hover:text-[var(--accent)]">
                          {p.href.replace(/^https?:\/\/(www\.)?/, "")}
                        </a>
                      ) : (
                        <span className="block text-[12.5px] text-[var(--ink-4)]">no live link</span>
                      )}
                    </span>
                    <input
                      className={`${INPUT} !w-[130px]`}
                      placeholder="Badge, e.g. New"
                      value={ov.badge ?? ""}
                      onChange={(e) => setOverride(p.slug, { badge: e.target.value })}
                    />
                    <span className="flex items-center gap-2 text-[12.5px] text-[var(--ink-3)]">
                      Featured
                      <Toggle on={featured} label={`Feature ${p.name}`} onChange={(v) => setOverride(p.slug, { featured: v })} />
                    </span>
                    <span className="flex items-center gap-2 text-[12.5px] text-[var(--ink-3)]">
                      Visible
                      <Toggle on={visible} label={`Show ${p.name}`} onChange={(v) => setOverride(p.slug, { hidden: !v })} />
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/* ── hire page ─────────────────────────────────────────────────── */

function HireTab({ config, setConfig, siteUrl }: { config: SiteConfig; setConfig: (c: SiteConfig) => void; siteUrl: string }) {
  const h = config.hire;
  const set = (patch: Partial<SiteConfig["hire"]>) => setConfig({ ...config, hire: { ...h, ...patch } });
  const link = (src: string, medium: string) => `${siteUrl}/hire?utm_source=${src}&utm_medium=${medium}&utm_campaign=freelance`;
  const links = [
    ["Instagram bio", link("instagram", "bio")],
    ["Instagram ads", link("instagram", "paid")],
    ["Facebook ads", link("facebook", "paid")],
    ["Google Ads", link("google", "cpc")],
    ["WhatsApp", link("whatsapp", "message")],
    ["LinkedIn", link("linkedin", "post")],
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="surface grid content-start gap-5 p-6">
        <h2 className="text-[18px] font-medium">Availability</h2>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[14.5px]">Show &quot;slots open this month&quot;</span>
          <Toggle on={h.showSlots} label="Show slots" onChange={(v) => set({ showSlots: v })} />
        </div>
        <label className="flex items-center justify-between gap-4">
          <span className="text-[14.5px]">Slots open</span>
          <span className="flex items-center gap-2">
            <button className={GHOST} onClick={() => set({ slotsOpen: Math.max(0, h.slotsOpen - 1) })} aria-label="One fewer">
              −
            </button>
            <span className="w-8 text-center font-[family-name:var(--font-serif)] text-[26px]">{h.slotsOpen}</span>
            <button className={GHOST} onClick={() => set({ slotsOpen: Math.min(20, h.slotsOpen + 1) })} aria-label="One more">
              +
            </button>
          </span>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[14.5px]">Notice bar at the top</span>
          <input
            className={INPUT}
            maxLength={140}
            value={h.notice}
            onChange={(e) => set({ notice: e.target.value })}
            placeholder="e.g. Diwali offer: free logo with every Business site this month"
          />
          <span className="mt-1 block text-[12px] text-[var(--ink-3)]">Leave empty to hide it.</span>
        </label>
      </section>

      <section className="surface grid content-start gap-5 p-6">
        <h2 className="text-[18px] font-medium">Prices</h2>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[14.5px]">Show &quot;from&quot; prices on packages</span>
          <Toggle on={h.showPrices} label="Show prices" onChange={(v) => set({ showPrices: v })} />
        </div>
        {(["launch", "business", "app"] as const).map((k) => (
          <label key={k} className="flex items-center justify-between gap-4">
            <span className="text-[14.5px] capitalize">{k === "app" ? "Custom" : k}</span>
            <input
              className={`${INPUT} max-w-[180px]`}
              value={h.prices[k]}
              onChange={(e) => set({ prices: { ...h.prices, [k]: e.target.value } })}
              placeholder="e.g. ₹9,999"
            />
          </label>
        ))}
        <p className="text-[12.5px] text-[var(--ink-3)]">When prices are off, packages say &quot;Quote in 24 hours&quot;.</p>
      </section>

      <section className="surface grid content-start gap-3 p-6 lg:col-span-2">
        <h2 className="text-[18px] font-medium">Tracked links</h2>
        <p className="text-[13.5px] text-[var(--ink-3)]">
          Use these instead of the plain link, so every lead shows where it came from here and in Google Analytics.
        </p>
        <ul className="mt-2 grid gap-2">
          {links.map(([label, url]) => (
            <li key={label} className="flex flex-wrap items-center gap-3 rounded-[var(--radius-sm)] border border-[var(--rule)] p-2.5">
              <span className="w-[120px] text-[13.5px] text-[var(--ink-2)]">{label}</span>
              <code className="min-w-0 flex-1 truncate font-[family-name:var(--font-mono)] text-[12.5px]">{url}</code>
              <button className={GHOST} onClick={() => navigator.clipboard?.writeText(url)}>
                Copy
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
