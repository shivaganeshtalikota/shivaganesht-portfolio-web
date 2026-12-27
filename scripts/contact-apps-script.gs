/**
 * Portfolio backend on Google Apps Script.
 *  - Contact / hire form  -> email to my inbox + a row in the "Leads" tab
 *  - Admin panel (/admin) -> read and update leads, and the site config
 *    (which projects show, booking slots, prices) stored in the "Config" tab
 *  - Admin sign-in -> keeps the sealed auth state, counts attempts, and mails
 *    the forgot-PIN code. Only ever to TO, never to an address in the request.
 *
 * Only the site's server talks to this script, always with SECRET.
 * The one exception is GET ?action=config, which returns public display
 * settings so the site can cache them.
 *
 * Setup (once):
 *  1. Create a Google Sheet named "Portfolio leads".
 *  2. Extensions -> Apps Script. Delete what's there, paste this file.
 *  3. Set SECRET below to the value of CONTACT_SECRET in Vercel.
 *  4. Deploy -> New deployment -> Web app. Execute as: Me.
 *     Who has access: Anyone. Deploy, then Authorize.
 *  5. Put the Web app URL (ends in /exec) in CONTACT_SCRIPT_URL on Vercel.
 *
 * After editing later: Deploy -> Manage deployments -> edit (pencil) ->
 * Version: New version -> Deploy. The URL stays the same.
 */

const TO = "shivaganesht@icloud.com";
const SECRET = "PASTE_CONTACT_SECRET_HERE";

const LEAD_COLS = [
  "ID", "When", "Topic", "Name", "Email", "Phone", "Organisation", "Need", "Budget",
  "Message", "Source", "Page", "Status", "Notes", "Value", "Updated",
];

function doPost(e) {
  let d;
  try {
    d = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (err) {
    return json_({ ok: false, error: "bad-json" });
  }
  if (!SECRET || SECRET.indexOf("PASTE_") === 0 || d.secret !== SECRET) {
    return json_({ ok: false, error: "forbidden" });
  }
  try {
    switch (d.action || "lead") {
      case "lead": return json_(addLead_(d));
      case "leads": return json_({ ok: true, leads: listLeads_() });
      case "updateLead": return json_(updateLead_(d));
      case "getConfig": return json_({ ok: true, config: getConfig_() });
      case "setConfig": return json_(setConfig_(d.config));
      case "authGet": return json_(authGet_());
      case "authBegin": return json_(authBegin_(d));
      case "authSave": return json_(authSave_(d));
      case "notify": return json_(notify_(d));
      case "ping": return json_({ ok: true, at: new Date().toISOString() });
      default: return json_({ ok: false, error: "unknown-action" });
    }
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet(e) {
  const action = e && e.parameter && e.parameter.action;
  if (action === "config") return json_({ ok: true, config: getConfig_() });
  return json_({ ok: true, service: "portfolio-backend" });
}

/* -- leads ------------------------------------------------------- */

function addLead_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  let id;
  try {
    const sh = leadsSheet_();
    id = Utilities.getUuid().slice(0, 8);
    const row = {
      ID: id, When: new Date(), Topic: d.topic, Name: d.name, Email: d.email,
      Phone: d.phone || "", Organisation: d.organisation || "", Need: d.need || "",
      Budget: d.budget || "", Message: d.message || "", Source: d.source || "",
      Page: d.page || "", Status: "new", Notes: "", Value: "", Updated: new Date(),
    };
    sh.appendRow(LEAD_COLS.map(function (c) { return cell_(row[c]); }));
  } finally {
    lock.releaseLock();
  }

  const rows = [
    ["Topic", d.topic], ["Name", d.name], ["Email", d.email], ["Phone", d.phone || "-"],
    ["Organisation", d.organisation || "-"], ["Need", d.need || "-"], ["Budget", d.budget || "-"],
    ["Source", d.source || "-"], ["Page", d.page || "-"],
  ];
  const html =
    '<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:14px">' +
    rows.map(function (r) { return '<tr><td style="color:#666">' + r[0] + "</td><td>" + esc_(r[1]) + "</td></tr>"; }).join("") +
    '</table><p style="font-family:Arial,sans-serif;font-size:15px;white-space:pre-wrap">' + esc_(d.message || "") + "</p>" +
    '<p style="font-family:Arial,sans-serif;font-size:12px;color:#888">Manage it: https://shivaganeshtalikota.vercel.app/admin</p>';

  MailApp.sendEmail({
    to: TO,
    replyTo: d.email,
    name: "Portfolio leads",
    subject: "New lead: " + (d.need || d.topic) + " from " + d.name,
    htmlBody: html,
    body: rows.map(function (r) { return r[0] + ": " + r[1]; }).join("\n") + "\n\n" + (d.message || ""),
  });
  return { ok: true, id: id };
}

function listLeads_() {
  const sh = leadsSheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  const values = sh.getRange(2, 1, n, LEAD_COLS.length).getValues();
  return values.map(function (v) {
    const o = {};
    LEAD_COLS.forEach(function (c, i) {
      const x = v[i];
      o[c.toLowerCase()] = x instanceof Date ? x.toISOString() : String(x).replace(/^'/, "");
    });
    return o;
  }).reverse();
}

function updateLead_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = leadsSheet_();
    const n = sh.getLastRow() - 1;
    if (n < 1) return { ok: false, error: "not-found" };
    const ids = sh.getRange(2, 1, n, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === String(d.id)) {
        const r = i + 2;
        const col = function (name) { return LEAD_COLS.indexOf(name) + 1; };
        if (d.status != null) sh.getRange(r, col("Status")).setValue(String(d.status).slice(0, 40));
        if (d.notes != null) sh.getRange(r, col("Notes")).setValue(cell_(String(d.notes).slice(0, 5000)));
        if (d.value != null) sh.getRange(r, col("Value")).setValue(String(d.value).slice(0, 40));
        sh.getRange(r, col("Updated")).setValue(new Date());
        return { ok: true };
      }
    }
    return { ok: false, error: "not-found" };
  } finally {
    lock.releaseLock();
  }
}

function leadsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName("Leads");
  if (!sh) {
    // first run: reuse the empty default tab if it's untouched
    const first = ss.getSheets()[0];
    if (first && first.getLastRow() === 0 && first.getName() !== "Config") {
      sh = first.setName("Leads");
    } else {
      sh = ss.insertSheet("Leads");
    }
  }
  if (sh.getLastRow() === 0) {
    sh.appendRow(LEAD_COLS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, LEAD_COLS.length).setFontWeight("bold");
  }
  return sh;
}

/* -- config (what the site shows) --------------------------------- */

function getConfig_() {
  const raw = configCell_().getValue();
  if (!raw) return {};
  try { return JSON.parse(raw); } catch (err) { return {}; }
}

function setConfig_(config) {
  if (!config || typeof config !== "object") return { ok: false, error: "bad-config" };
  const s = JSON.stringify(config);
  if (s.length > 45000) return { ok: false, error: "too-large" };
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    configCell_().setValue(s);
    configCell_().offset(0, 1).setValue(new Date());
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

function configCell_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName("Config");
  if (!sh) {
    sh = ss.insertSheet("Config");
    sh.getRange("A1:B1").setValues([["config (JSON, edited from /admin)", "updated"]]).setFontWeight("bold");
  }
  return sh.getRange("A2");
}

/* -- admin sign-in ------------------------------------------------ */

// The site encrypts the state before it gets here, so this script (and anyone
// who can open it) only ever holds an opaque string plus a revision number.

function authRead_(props) {
  return {
    state: props.getProperty("ADMIN_STATE") || "",
    rev: Number(props.getProperty("ADMIN_REV") || 0),
  };
}

function authGet_() {
  const a = authRead_(PropertiesService.getScriptProperties());
  return { ok: true, state: a.state, rev: a.rev };
}

// Count the attempt before anything is checked. One lock for every caller, so
// a thousand parallel guesses still only get `max` answers per window.
function authBegin_(d) {
  const bucket = String(d.bucket || "").replace(/[^a-z]/g, "").slice(0, 12);
  if (!bucket) return { ok: false, error: "bad-bucket" };
  const max = Math.min(Math.max(Number(d.max) || 5, 1), 50);
  const windowMs = Math.min(Math.max(Number(d.windowMs) || 86400000, 60000), 7 * 86400000);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const props = PropertiesService.getScriptProperties();
    const name = "ADMIN_HITS_" + bucket;
    const now = Date.now();
    const hits = JSON.parse(props.getProperty(name) || "[]").filter(function (t) { return t > now - windowMs; });
    if (hits.length >= max) {
      return { ok: true, allowed: false, retryAt: hits[hits.length - max] + windowMs };
    }
    hits.push(now);
    props.setProperty(name, JSON.stringify(hits));
    const a = authRead_(props);
    return { ok: true, allowed: true, state: a.state, rev: a.rev };
  } finally {
    lock.releaseLock();
  }
}

// Saves only if nobody else saved since `rev` was read.
function authSave_(d) {
  if (typeof d.state !== "string" || !d.state || d.state.length > 8000) return { ok: false, error: "bad-state" };
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const props = PropertiesService.getScriptProperties();
    const rev = Number(props.getProperty("ADMIN_REV") || 0);
    if (rev !== Number(d.rev)) return { ok: false, error: "conflict" };
    props.setProperties({ ADMIN_STATE: d.state, ADMIN_REV: String(rev + 1) });
    (d.clear || []).slice(0, 5).forEach(function (b) {
      props.deleteProperty("ADMIN_HITS_" + String(b).replace(/[^a-z]/g, ""));
    });
    return { ok: true, rev: rev + 1 };
  } finally {
    lock.releaseLock();
  }
}

function notify_(d) {
  const text = String(d.text || "").slice(0, 2000);
  if (!text) return { ok: false, error: "empty" };
  MailApp.sendEmail({
    to: TO,
    name: "Portfolio admin",
    subject: String(d.subject || "Portfolio admin").slice(0, 150),
    body: text,
    htmlBody: String(d.html || "").slice(0, 6000) || undefined,
  });
  return { ok: true };
}

/* -- helpers ----------------------------------------------------- */

// user text never runs as a formula: "+91 ..." or "=HYPERLINK(...)" stay text
function cell_(v) {
  if (typeof v !== "string") return v;
  return /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
}

function esc_(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
