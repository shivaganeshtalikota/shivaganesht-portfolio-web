"use client";

import { useRef, useState } from "react";

/* Shared bits of the admin panel. */

export const INPUT =
  "w-full rounded-[var(--radius-sm)] border border-[var(--rule-strong)] bg-[var(--bg)] px-3 py-2 text-[14.5px] text-[var(--ink)] outline-none focus:border-[var(--ink-3)]";
export const BTN =
  "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-[13.5px] transition-all active:scale-[0.97] disabled:opacity-50";
export const SOLID = `${BTN} bg-[var(--ink)] text-[var(--bg)] hover:opacity-85`;
export const GHOST = `${BTN} border border-[var(--rule-strong)] text-[var(--ink)] hover:bg-[var(--fill)]`;

export type Say = (text: string, bad?: boolean) => void;

export function ago(iso: string) {
  const t = new Date(iso).getTime();
  if (!t) return "";
  const s = (Date.now() - t) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const num = (v: unknown) => Number(String(v ?? "").replace(/[^\d.]/g, "")) || 0;
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-[var(--accent)]" : "bg-[var(--rule-strong)]"}`}
    >
      <span
        className={`absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-[22px]" : "translate-x-0.5"}`}
      />
    </button>
  );
}

export function Switch({
  title,
  note,
  on,
  onChange,
}: {
  title: string;
  note?: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span>
        <span className="block text-[14.5px]">{title}</span>
        {note && <span className="mt-0.5 block text-[12.5px] text-[var(--ink-3)]">{note}</span>}
      </span>
      <Toggle on={on} label={title} onChange={onChange} />
    </div>
  );
}

export function Card({
  title,
  note,
  wide,
  children,
}: {
  title: string;
  note?: React.ReactNode;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className={`surface grid min-w-0 content-start gap-4 p-5 md:p-6 ${wide ? "lg:col-span-2" : ""}`}>
      <div>
        <h2 className="text-[18px] font-medium">{title}</h2>
        {note && <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--ink-3)]">{note}</p>}
      </div>
      {children}
    </section>
  );
}

/* Text the site already has a version of. The box opens with whatever is live;
   putting it back to the original, or emptying it, saves nothing, so the
   original from the code is used. */
export function Wording({
  label,
  value,
  original,
  onChange,
  max,
  rows,
  hint,
}: {
  label: string;
  value: string;
  original: string;
  onChange: (v: string) => void;
  max: number;
  rows?: number;
  hint?: string;
}) {
  const [text, setText] = useState(value || original);
  const change = (v: string) => {
    setText(v);
    onChange(v.trim() === original ? "" : v);
  };
  const props = {
    className: `${INPUT} ${rows ? "resize-y leading-relaxed" : ""}`,
    value: text,
    maxLength: max,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(e.target.value),
  };
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-[13px] text-[var(--ink-2)]">{label}</span>
        {text.trim() !== original && (
          <button
            type="button"
            className="text-[12px] text-[var(--ink-3)] underline underline-offset-2 hover:text-[var(--ink)]"
            onClick={() => change(original)}
          >
            Put back the original
          </button>
        )}
      </span>
      {rows ? <textarea rows={rows} {...props} /> : <input {...props} />}
      {hint && <span className="mt-1 block text-[12px] text-[var(--ink-3)]">{hint}</span>}
    </label>
  );
}

/* A list typed one per line. */
export function Lines({
  label,
  value,
  onChange,
  rows = 4,
  hint = "One per line.",
}: {
  label: string;
  value: string[];
  onChange: (v: string[]) => void;
  rows?: number;
  hint?: string;
}) {
  const [text, setText] = useState(value.join("\n"));
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] text-[var(--ink-2)]">{label}</span>
      <textarea
        rows={rows}
        className={`${INPUT} resize-y leading-relaxed`}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(e.target.value.split("\n").map((x) => x.trim()).filter(Boolean));
        }}
      />
      {hint && <span className="mt-1 block text-[12px] text-[var(--ink-3)]">{hint}</span>}
    </label>
  );
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // no clipboard permission: the older way still works on a click
    const t = document.createElement("textarea");
    t.value = text;
    t.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(t);
    t.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {}
    t.remove();
    return ok;
  }
}

export function CopyButton({ text, name, say }: { text: string; name: string; say: Say }) {
  const [done, setDone] = useState(false);
  const timer = useRef(0);
  return (
    <button
      type="button"
      aria-label={`Copy ${name} link`}
      className={`${BTN} min-w-[96px] border ${
        done
          ? "border-[#16a34a] bg-[#16a34a] text-white"
          : "border-[var(--rule-strong)] text-[var(--ink)] hover:bg-[var(--fill)]"
      }`}
      onClick={async () => {
        if (!(await copyText(text))) return say("Couldn't copy. Press and hold the link to copy it.", true);
        setDone(true);
        say(`Copied the ${name} link`);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setDone(false), 2200);
      }}
    >
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {done ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M9 9h11v11H9zM5 15H4V4h11v1" />}
      </svg>
      {done ? "Copied" : "Copy"}
    </button>
  );
}

export function RangePicker({ days, setDays, busy }: { days: number; setDays: (d: number) => void; busy: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Time range">
      {[7, 28, 90].map((d) => (
        <button
          key={d}
          type="button"
          aria-pressed={days === d}
          onClick={() => setDays(d)}
          className={`rounded-full border px-3.5 py-1.5 text-[13px] ${
            days === d ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]" : "border-[var(--rule)] text-[var(--ink-2)]"
          }`}
        >
          Last {d} days
        </button>
      ))}
      {busy && <span className="text-[13px] text-[var(--ink-3)]">Loading…</span>}
    </div>
  );
}
