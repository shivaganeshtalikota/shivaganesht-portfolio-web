"use client";

import { useEffect } from "react";
import { captureSource, track } from "@/lib/track";

/* Counts quote-button clicks and visits to live client sites, so GA shows
   which parts of the page move people. */
export function CtaTracker() {
  useEffect(() => {
    captureSource();
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        "[data-contact],[data-cta],[data-outbound]",
      );
      if (!el) return;
      if (el.dataset.contact) track("contact_click", { method: el.dataset.contact, place: el.dataset.place });
      else if (el.dataset.outbound) track("view_work", { site: el.dataset.outbound });
      else track("cta_click", { label: (el.textContent ?? "").trim().slice(0, 40) });
    };
    document.addEventListener("click", onClick);

    // the phone CTA bar steps aside once the form itself is on screen
    const bar = document.getElementById("mcta");
    const form = document.getElementById("start");
    let io: IntersectionObserver | undefined;
    if (bar && form && "IntersectionObserver" in window) {
      io = new IntersectionObserver(([e]) => bar.classList.toggle("away", e.isIntersecting), { threshold: 0.15 });
      io.observe(form);
    }
    return () => {
      document.removeEventListener("click", onClick);
      io?.disconnect();
    };
  }, []);
  return null;
}
