"use client";

import { useEffect } from "react";
import { captureSource, track } from "@/lib/track";

/* Counts button taps, visits to live client sites and how far down people
   get, so the numbers show which part of the page loses them. */
export function CtaTracker() {
  useEffect(() => {
    captureSource();
    const inApp = /Instagram|FBAN|FBAV/i.test(navigator.userAgent);
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-contact],[data-cta],[data-outbound]");
      if (!el) return;
      if (el.dataset.contact) {
        // Instagram's own browser can swallow links that ask for a new tab
        if (inApp) el.removeAttribute("target");
        track("contact_click", { method: el.dataset.contact, place: el.dataset.place });
      } else if (el.dataset.outbound) track("view_work", { site: el.dataset.outbound });
      else track("cta_click", { label: (el.textContent ?? "").trim().slice(0, 40) });
    };
    document.addEventListener("click", onClick);
    if (!("IntersectionObserver" in window)) return () => document.removeEventListener("click", onClick);

    // the phone button bar steps aside while either form is on screen
    const bar = document.getElementById("mcta");
    const near = new Set<Element>();
    const forms = new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting) near.add(e.target); else near.delete(e.target);
        bar?.classList.toggle("away", near.size > 0);
      },
      { rootMargin: "0px 0px -20% 0px" },
    );
    for (const id of ["start", "quote"]) {
      const el = document.getElementById(id);
      if (el) forms.observe(el);
    }

    // each section once, when it reaches the middle of the screen
    const sections = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (!e.isIntersecting) continue;
          sections.unobserve(e.target);
          track("section_view", { section: (e.target as HTMLElement).dataset.section });
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    document.querySelectorAll("[data-section]").forEach((el) => sections.observe(el));

    return () => {
      document.removeEventListener("click", onClick);
      forms.disconnect();
      sections.disconnect();
    };
  }, []);
  return null;
}
