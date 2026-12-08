import { SITE } from "@/data/site";

/* Contact form delivery, server side, so it's fast and never depends on the
   visitor's mail app. Two providers, tried in this order:

   1. Google Apps Script (CONTACT_SCRIPT_URL + CONTACT_SECRET): emails me from
      my own Gmail and logs every enquiry as a row in a Google Sheet.
      Setup: scripts/contact-apps-script.gs.
   2. Resend (RESEND_API_KEY, optional RESEND_FROM / RESEND_TO).

   Each attempt is capped at 8 seconds. If neither is configured or both
   fail, the client shows my email address so nothing is lost. */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Payload = {
  topic?: string;
  name?: string;
  email?: string;
  organisation?: string;
  message?: string;
  botcheck?: boolean;
  page?: string;
  phone?: string;
  need?: string;
  budget?: string;
  source?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

type Lead = Required<Omit<Payload, "botcheck">>;

async function viaAppsScript(d: Lead) {
  const url = process.env.CONTACT_SCRIPT_URL;
  if (!url) return false;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ ...d, action: "lead", secret: process.env.CONTACT_SECRET ?? "" }),
    redirect: "follow",
    signal: AbortSignal.timeout(8000),
  });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
  return res.ok && data.ok === true;
}

async function viaResend(d: Lead) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const rows: [string, string][] = [
    ["Topic", d.topic],
    ["Name", d.name],
    ["Email", d.email],
    ["Organisation", d.organisation || "-"],
    ["Phone", d.phone || "-"],
    ["Need", d.need || "-"],
    ["Budget", d.budget || "-"],
    ["Source", d.source || "-"],
  ];
  const html =
    `<table cellpadding="6" style="font-family:system-ui,sans-serif;font-size:14px">` +
    rows.map(([k, v]) => `<tr><td style="color:#666">${k}</td><td>${esc(v)}</td></tr>`).join("") +
    `</table><p style="font-family:system-ui,sans-serif;font-size:15px;white-space:pre-wrap">${esc(d.message)}</p>`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || "Portfolio <onboarding@resend.dev>",
      to: [process.env.RESEND_TO || SITE.email],
      reply_to: d.email,
      subject: `${d.topic} from ${d.name}`,
      html,
      text: `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${d.message}`,
    }),
    signal: AbortSignal.timeout(8000),
  });
  return res.ok;
}

export async function POST(req: Request) {
  let body: Payload;
  try {
    body = (await req.json()) as Payload;
  } catch {
    return Response.json({ ok: false, error: "bad-json" }, { status: 400 });
  }

  // bots tick the invisible box; tell them it worked and drop it
  if (body.botcheck) return Response.json({ ok: true });

  const d = {
    topic: clip(body.topic, 60) || "A message",
    name: clip(body.name, 120),
    email: clip(body.email, 200),
    organisation: clip(body.organisation, 200),
    message: clip(body.message, 5000),
    page: clip(body.page, 300),
    phone: clip(body.phone, 30),
    need: clip(body.need, 40),
    budget: clip(body.budget, 40),
    source: clip(body.source, 300),
  };
  // the hire form asks for a phone number instead of a long message
  const reachable = d.message.length >= 10 || d.phone.replace(/\D/g, "").length >= 10;
  if (d.name.length < 2 || !EMAIL_RE.test(d.email) || !reachable) {
    return Response.json({ ok: false, error: "invalid" }, { status: 422 });
  }

  for (const send of [viaAppsScript, viaResend]) {
    try {
      if (await send(d)) return Response.json({ ok: true });
    } catch {
      // timed out or failed: try the next provider
    }
  }
  return Response.json({ ok: false, error: "undelivered" }, { status: 502 });
}
