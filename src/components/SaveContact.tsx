"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/track";

/* One tap adds me to a phone's contacts. A real tap first gets a short-lived
   pass, and only the card opened with that pass has my number. Without
   JavaScript, or if the pass doesn't come, the plain link still saves the
   public card, which is the same without my number. */
export function SaveContact() {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function save(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    if (state === "busy") return;
    const person = e.nativeEvent.isTrusted && !navigator.webdriver;
    setState("busy");
    let pass = "";
    if (person) {
      try {
        const r = await fetch("/api/card", { method: "POST", cache: "no-store", signal: AbortSignal.timeout(6000) });
        pass = r.ok ? (((await r.json()) as { pass?: string }).pass ?? "") : "";
      } catch {}
    }
    window.location.assign(pass ? `/api/card?p=${encodeURIComponent(pass)}` : "/api/card");
    track("save_contact", { place: "links" });
    setState("done");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 8000);
  }

  return (
    <a
      href="/api/card"
      rel="nofollow"
      onClick={save}
      aria-busy={state === "busy"}
      className="group flex items-center justify-between gap-4 rounded-[var(--radius-md)] bg-[var(--accent)] px-5 py-4 text-[var(--accent-ink)] transition-all duration-300 hover:-translate-y-0.5 hover:opacity-95 active:scale-[0.99]"
    >
      <span className="min-w-0">
        <span className="block text-[17px] font-medium leading-snug">Save my contact</span>
        <span className="mono-sm mt-0.5 block text-[11px] opacity-80" aria-live="polite">
          {state === "busy" ? "getting my card…" : state === "done" ? "now tap Create or Save on your phone" : "saves my number, photo and links"}
        </span>
      </span>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
        <circle cx="10" cy="8" r="4" />
        <path d="M3 20.5c.6-3.7 3.4-6 7-6 1.5 0 2.9.4 4 1.1M18.5 14.5v6M15.5 17.5h6" />
      </svg>
    </a>
  );
}
