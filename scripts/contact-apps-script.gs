/**
 * Portfolio backend on Google Apps Script.
 *  - Contact / hire form  -> email to my inbox + a row in the "Leads" tab
 *  - Admin panel (/admin) -> read and update leads, and the site config
 *    (which projects show, booking slots, prices) stored in the "Config" tab
 *  - Admin sign-in -> keeps the sealed auth state, counts attempts, and mails
 *    the forgot-PIN code. Only ever to TO, never to an address in the request.
 *  - Visits -> one row per page view, link open or button tap in the "Visits"
 *    tab, added up for the admin's Overview and Links tabs. No names, no IP
 *    addresses: a visitor is a code that changes every day.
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
 *
 * Google Analytics and Search numbers come from a second file in the same
 * project, scripts/google-stats.gs. Read the warning at the top of it before
 * deploying a new version of this one.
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
      case "addManual": return json_(addManual_(d));
      case "deleteLead": return json_(deleteLead_(d));
      case "visits": return json_(addVisits_(d));
      case "stats": return json_(stats_(d));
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

// A lead that came by phone, WhatsApp or in person, typed in from /admin.
function addManual_(d) {
  if (!String(d.name || "").trim()) return { ok: false, error: "no-name" };
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const id = Utilities.getUuid().slice(0, 8);
    const row = {
      ID: id, When: new Date(), Topic: "Added by hand", Name: d.name, Email: d.email || "",
      Phone: d.phone || "", Organisation: d.organisation || "", Need: d.need || "", Budget: "",
      Message: "", Source: d.source || "", Page: "", Status: "new", Notes: d.notes || "",
      Value: d.value || "", Updated: new Date(),
    };
    leadsSheet_().appendRow(LEAD_COLS.map(function (c) { return cell_(row[c]); }));
    return { ok: true, id: id };
  } finally {
    lock.releaseLock();
  }
}

// Moves the row to a "Deleted leads" tab, so a slip can be undone in the sheet.
function deleteLead_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = leadsSheet_();
    const n = sh.getLastRow() - 1;
    const ids = n > 0 ? sh.getRange(2, 1, n, 1).getValues() : [];
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) !== String(d.id)) continue;
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const bin = ss.getSheetByName("Deleted leads") || ss.insertSheet("Deleted leads");
      if (bin.getLastRow() === 0) bin.appendRow(LEAD_COLS);
      const row = sh.getRange(i + 2, 1, 1, LEAD_COLS.length).getValues()[0];
      bin.appendRow(row.map(function (v) { return cell_(v); }));
      sh.deleteRow(i + 2);
      return { ok: true };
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

/* -- visits ------------------------------------------------------- */

const VISIT_COLS = [
  "When", "Event", "Path", "Landed on", "Source", "Medium", "Campaign", "Content",
  "Device", "City", "Country", "Visitor", "Opened", "Detail",
];
const VISIT_EVENTS = ["view", "whatsapp", "call", "quote", "form", "work"];
const VISIT_KEEP = 40000;

function visitsSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName("Visits");
  if (!sh) {
    sh = ss.insertSheet("Visits");
    sh.appendRow(VISIT_COLS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, VISIT_COLS.length).setFontWeight("bold");
    // plain text, or Sheets turns a campaign called "jan-5" into a date
    sh.getRange("B:N").setNumberFormat("@");
  }
  return sh;
}

function plain_(v, n) {
  return String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, "").replace(/^[=+\-@'\s]+/, "").slice(0, n);
}

function addVisits_(d) {
  const list = (Array.isArray(d.visits) ? d.visits : []).slice(0, 50);
  const sh = visitsSheet_();
  const now = Date.now();
  let added = 0;
  list.forEach(function (v) {
    if (!v || VISIT_EVENTS.indexOf(v.event) < 0) return;
    const at = Number(v.at);
    sh.appendRow([
      new Date(at > now - 600000 && at <= now ? at : now), v.event,
      plain_(v.path, 80), plain_(v.landed, 80), plain_(v.source, 60), plain_(v.medium, 60),
      plain_(v.campaign, 60), plain_(v.content, 60), plain_(v.device, 10), plain_(v.city, 60),
      plain_(v.country, 2), plain_(v.visitor, 16), v.opened ? "1" : "", plain_(v.detail, 60),
    ]);
    added++;
  });
  // keep the tab quick to read: drop the oldest quarter when it fills up
  if (sh.getLastRow() > VISIT_KEEP) {
    const lock = LockService.getScriptLock();
    if (lock.tryLock(2000)) {
      try {
        if (sh.getLastRow() > VISIT_KEEP) sh.deleteRows(2, VISIT_KEEP / 4);
      } finally {
        lock.releaseLock();
      }
    }
  }
  return { ok: true, added: added };
}

// Days are counted in India time, whatever zone the sheet is set to.
function istDay_(ms) { return Math.floor((ms + 19800000) / 86400000); }
function dayLabel_(day) { return new Date(day * 86400000).toISOString().slice(0, 10); }

function stats_(d) {
  const days = [7, 28, 90].indexOf(Number(d.days)) >= 0 ? Number(d.days) : 28;
  const sh = visitsSheet_();
  const n = sh.getLastRow() - 1;
  const rows = n > 0 ? sh.getRange(2, 1, n, VISIT_COLS.length).getValues() : [];
  const today = istDay_(Date.now());
  const start = today - days + 1;

  const blank = function () { return { views: 0, opens: 0, whatsapp: 0, call: 0, quote: 0, form: 0, people: new Set() }; };
  const cur = blank(), prev = blank();
  const daily = {};
  for (let i = start; i <= today; i++) daily[i] = { day: dayLabel_(i), views: 0, people: new Set() };
  const links = new Map(), pages = new Map(), sources = new Map(), cities = new Map(), devices = new Map(), work = new Map();
  const addTo = function (map, key, who) {
    if (!key) return;
    if (!map.has(key)) map.set(key, new Set());
    map.get(key).add(who);
  };

  rows.forEach(function (r) {
    const ms = r[0] instanceof Date ? r[0].getTime() : new Date(r[0]).getTime();
    if (!ms) return;
    const day = istDay_(ms);
    const event = String(r[1]);
    const who = day + ":" + r[11];
    const tagged = String(r[4]) && String(r[5]) !== "referral" && String(r[4]) !== "direct";
    const inRange = day >= start && day <= today;

    if (tagged) {
      const key = [r[3], r[4], r[5], r[6], r[7]].map(String).join("|");
      if (!links.has(key)) {
        links.set(key, {
          landed: String(r[3]), source: String(r[4]), medium: String(r[5]), campaign: String(r[6]),
          content: String(r[7]), opens: 0, taps: 0, allOpens: 0, last: 0, people: new Set(),
        });
      }
      const l = links.get(key);
      if (event === "view" && String(r[12]) === "1") {
        l.allOpens++;
        l.last = Math.max(l.last, ms);
        if (inRange) { l.opens++; l.people.add(who); }
      }
      if (inRange && (event === "whatsapp" || event === "call")) l.taps++;
    }

    const bucket = inRange ? cur : day >= start - days && day < start ? prev : null;
    if (!bucket) return;
    if (event === "view") {
      bucket.views++;
      bucket.people.add(who);
      if (tagged && String(r[12]) === "1") bucket.opens++;
    } else if (event in bucket) {
      bucket[event]++;
    }
    if (!inRange) return;
    if (event === "work") work.set(String(r[13]), (work.get(String(r[13])) || 0) + 1);
    if (event !== "view") return;
    daily[day].views++;
    daily[day].people.add(who);
    pages.set(String(r[2]), (pages.get(String(r[2])) || 0) + 1);
    addTo(sources, String(r[4]) || "direct", who);
    addTo(cities, String(r[9]), who);
    addTo(devices, String(r[8]), who);
  });

  const total = function (b) {
    return { views: b.views, visitors: b.people.size, opens: b.opens, whatsapp: b.whatsapp, call: b.call, quote: b.quote, form: b.form };
  };
  const top = function (map, size) {
    return Array.from(map.entries())
      .map(function (e) { return [e[0], e[1] instanceof Set ? e[1].size : e[1]]; })
      .sort(function (a, b) { return b[1] - a[1]; })
      .slice(0, size);
  };
  return {
    ok: true,
    days: days,
    since: rows.length ? new Date(rows[0][0]).toISOString() : "",
    now: total(cur),
    before: total(prev),
    daily: Object.keys(daily).map(Number).sort(function (a, b) { return a - b; }).map(function (k) {
      return { day: daily[k].day, views: daily[k].views, visitors: daily[k].people.size };
    }),
    links: Array.from(links.values())
      .sort(function (a, b) { return b.last - a.last; })
      .slice(0, 200)
      .map(function (l) {
        return {
          landed: l.landed, source: l.source, medium: l.medium, campaign: l.campaign, content: l.content,
          opens: l.opens, visitors: l.people.size, taps: l.taps, allOpens: l.allOpens,
          last: l.last ? new Date(l.last).toISOString() : "",
        };
      }),
    pages: top(pages, 8), sources: top(sources, 8), cities: top(cities, 8), devices: top(devices, 3), work: top(work, 6),
    google: googleStats_(),
    sheet: SpreadsheetApp.getActiveSpreadsheet().getUrl(),
  };
}

// Written every hour by google-stats.gs; empty until that is connected.
function googleStats_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Google");
  if (!sh) return null;
  try { return JSON.parse(sh.getRange("A2").getValue()) || null; } catch (err) { return null; }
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
