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
      ...(d.email ? { reply_to: d.email } : {}),
      subject: `${d.topic} from ${d.name}`,
      html,
      text: `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${d.message}`,
    }),
    signal: AbortSignal.timeout(8000),
  });
  return res.ok;
}

const page = (ok: boolean, status: number) =>
  new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${ok ? "Got it" : "Not sent"}</title><body style="font:17px/1.6 system-ui,sans-serif;max-width:34em;margin:18vh auto;padding:0 24px;color-scheme:light dark"><h1 style="font-size:28px">${
      ok ? "Got it, thank you." : "That didn't go through."
    }</h1><p>${
      ok
        ? "I'll message you within 24 hours to set up a quick call, then send a written quote."
        : `Please go back and check your name and number, or email me at <a href="mailto:${SITE.email}">${SITE.email}</a>.`
    }</p><p><a href="/hire">Back to the page</a></p></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8" } },
  );

export async function POST(req: Request) {
  // A tap on "send" before the page's script has loaded arrives as an
  // ordinary form post. It counts the same, and gets a small page back.
  const plain = /form/.test(req.headers.get("content-type") ?? "");
  const answer = (ok: boolean, status: number, error?: string) =>
    plain ? page(ok, status) : Response.json(ok ? { ok } : { ok, error }, { status });

  let body: Payload;
  try {
    if (plain) {
      const f = Object.fromEntries((await req.formData()).entries()) as Record<string, string>;
      body = { ...f, topic: "Hire: website / app", organisation: f.organization, botcheck: f.botcheck === "on", page: "/hire" };
    } else {
      body = (await req.json()) as Payload;
    }
  } catch {
    return answer(false, 400, "bad-json");
  }

  // bots tick the invisible box; tell them it worked and drop it
  if (body.botcheck) return answer(true, 200);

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
  // Someone has to be reachable: by phone, or by email with something to say.
  // The hire form asks only for a number; a given email still has to be real.
  const phoneOk = d.phone.replace(/\D/g, "").length >= 10;
  const emailOk = EMAIL_RE.test(d.email);
  if (d.name.length < 2 || (d.email ? !emailOk : !phoneOk) || (!phoneOk && d.message.length < 10)) {
    return answer(false, 422, "invalid");
  }

  for (const send of [viaAppsScript, viaResend]) {
    try {
      if (await send(d)) return answer(true, 200);
    } catch {
      // timed out or failed: try the next provider
    }
  }
  return answer(false, 502, "undelivered");
}
