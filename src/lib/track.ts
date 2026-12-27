"use client";

import { track as vercelTrack } from "@vercel/analytics";

/* One call fans out to every analytics tool that's switched on:
   Google Analytics 4 (NEXT_PUBLIC_GA_ID), Meta Pixel
   (NEXT_PUBLIC_META_PIXEL_ID) and Vercel Analytics, plus the site's own
   counter behind /admin (/api/seen). Missing ones are skipped silently. */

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
  if (event === "contact_click") record(params.method === "call" ? "call" : "whatsapp", { detail: params.place });
  else if (event === "cta_click") record("quote", { detail: params.label });
  else if (event === "form_start") record("form", { detail: params.form });
  else if (event === "view_work") record("work", { detail: params.site });
}

/* Where a visitor came from, kept for the session so the lead row in the
   sheet says which ad, post or site sent them. The first source sticks,
   unless they come back through another tagged link: that one counts. */
const KEY = "sg_src";
const ORIGIN = "sg_origin";
const OPENED = "sg_opened";

type Origin = { source: string; medium: string; campaign: string; content: string; landed: string };

export function captureSource() {
  if (typeof window === "undefined") return;
  try {
    const q = new URLSearchParams(window.location.search);
    const tag = (k: string) => (q.get(`utm_${k}`) ?? "").slice(0, 60);
    const tagged = Boolean(tag("source"));
    if (sessionStorage.getItem(KEY) && !tagged) return;

    const parts: string[] = [];
    for (const k of ["source", "medium", "campaign", "content", "term"]) if (tag(k)) parts.push(`${k}=${tag(k)}`);
    if (q.get("gclid")) parts.push("google-ads");
    if (q.get("fbclid")) parts.push("meta");
    let ref = "";
    try {
      const host = document.referrer ? new URL(document.referrer).hostname : "";
      if (host && host !== window.location.hostname) ref = host;
    } catch {}
    if (!parts.length && ref) parts.push(`ref=${ref}`);
    sessionStorage.setItem(KEY, parts.join(" ") || "direct");

    const origin: Origin = {
      source: tag("source") || (q.get("gclid") ? "google" : q.get("fbclid") ? "facebook" : ref || "direct"),
      medium: tag("medium") || (q.get("gclid") ? "cpc" : tagged || (!ref && !q.get("fbclid")) ? "" : "referral"),
      campaign: tag("campaign"),
      content: tag("content"),
      landed: window.location.pathname,
    };
    sessionStorage.setItem(ORIGIN, JSON.stringify(origin));
  } catch {}
}

export function getSource(): string {
  try {
    return sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

/* The site's own counter. No cookies and nothing that identifies a person:
   the server turns each request into a row like "someone in Hyderabad, on a
   phone, opened /hire from the Instagram ad". */

// set from /admin → Links on browsers whose visits shouldn't count
export const SKIP_KEY = "sg_nocount";

export function record(event: string, extra: { detail?: string | number; opened?: boolean } = {}) {
  if (typeof window === "undefined") return;
  try {
    if (localStorage.getItem(SKIP_KEY) === "1" || navigator.webdriver) return;
    const origin = JSON.parse(sessionStorage.getItem(ORIGIN) ?? "{}") as Partial<Origin>;
    const body = JSON.stringify({ event, path: window.location.pathname, ...origin, ...extra });
    // a beacon still leaves when the tap opens WhatsApp or the dialler
    if (navigator.sendBeacon?.("/api/seen", new Blob([body], { type: "application/json" }))) return;
    void fetch("/api/seen", { method: "POST", body, keepalive: true }).catch(() => {});
  } catch {}
}

/* One page view. `opened` marks the first page of a session, or a new tagged
   link, so refreshing the page doesn't count as another click on the link. */
export function recordView() {
  captureSource();
  let opened = false;
  try {
    const now = sessionStorage.getItem(ORIGIN) ?? "";
    opened = sessionStorage.getItem(OPENED) !== now;
    sessionStorage.setItem(OPENED, now);
  } catch {}
  record("view", { opened });
}
