"use client";

import { track as vercelTrack } from "@vercel/analytics";

/* One call fans out to every analytics tool that's switched on:
   Google Analytics 4 (NEXT_PUBLIC_GA_ID), Meta Pixel
   (NEXT_PUBLIC_META_PIXEL_ID) and Vercel Analytics. Missing ones are
   skipped silently. */

type Params = Record<string, string | number | undefined>;
type W = Window & {
  gtag?: (...a: unknown[]) => void;
  fbq?: (...a: unknown[]) => void;
};

const META_EVENT: Record<string, string> = {
  generate_lead: "Lead",
  begin_checkout: "InitiateCheckout",
  contact_click: "Contact",
};

export function track(event: string, params: Params = {}) {
  if (typeof window === "undefined") return;
  const w = window as W;
  try {
    w.gtag?.("event", event, params);
  } catch {}
  try {
    const m = META_EVENT[event];
    if (m) w.fbq?.("track", m, params);
    else w.fbq?.("trackCustom", event, params);
  } catch {}
  try {
    const clean: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(params)) if (v !== undefined) clean[k] = v;
    vercelTrack(event, clean);
  } catch {}
}

/* Where a visitor came from, kept for the session so the lead row in the
   sheet says which ad, post or site sent them. */
const KEY = "sg_src";

export function captureSource() {
  if (typeof window === "undefined") return;
  try {
    if (sessionStorage.getItem(KEY)) return;
    const q = new URLSearchParams(window.location.search);
    const parts: string[] = [];
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
      const v = q.get(k);
      if (v) parts.push(`${k.replace("utm_", "")}=${v.slice(0, 60)}`);
    }
    if (q.get("gclid")) parts.push("google-ads");
    if (q.get("fbclid")) parts.push("meta");
    if (!parts.length && document.referrer) {
      try {
        const host = new URL(document.referrer).hostname;
        if (host !== window.location.hostname) parts.push(`ref=${host}`);
      } catch {}
    }
    sessionStorage.setItem(KEY, parts.join(" ") || "direct");
  } catch {}
}

export function getSource(): string {
  try {
    return sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}
