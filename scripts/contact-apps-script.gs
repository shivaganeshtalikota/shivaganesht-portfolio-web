/**
 * Portfolio contact form -> your inbox + a Google Sheet of every lead.
 *
 * Setup (about 3 minutes, once):
 *  1. Create a new Google Sheet, name it "Portfolio leads".
 *  2. Extensions -> Apps Script. Delete what's there, paste this file.
 *  3. Set SECRET below to the value of CONTACT_SECRET in Vercel.
 *  4. Deploy -> New deployment -> type "Web app".
 *     Execute as: Me. Who has access: Anyone. Deploy, then Authorize.
 *  5. Copy the Web app URL (ends in /exec) and set it as CONTACT_SCRIPT_URL
 *     in the Vercel project, then redeploy.
 *
 * After editing this script later: Deploy -> Manage deployments -> edit ->
 * Version: New version, so the same URL serves the new code.
 */

const TO = "shivaganesht@icloud.com";
const SECRET = "PASTE_CONTACT_SECRET_HERE";

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (!SECRET || d.secret !== SECRET) return json_({ ok: false, error: "forbidden" });

    const sheet = sheet_();
    sheet.appendRow([new Date(), d.topic, d.name, d.email, d.organisation || "", d.message, d.page || ""]);

    const rows = [["Topic", d.topic], ["Name", d.name], ["Email", d.email], ["Organisation", d.organisation || "-"]];
    const html =
      '<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:14px">' +
      rows.map(function (r) { return '<tr><td style="color:#666">' + r[0] + "</td><td>" + esc_(r[1]) + "</td></tr>"; }).join("") +
      '</table><p style="font-family:Arial,sans-serif;font-size:15px;white-space:pre-wrap">' + esc_(d.message) + "</p>" +
      '<p style="font-family:Arial,sans-serif;font-size:12px;color:#888">Logged in: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl() + "</p>";

    MailApp.sendEmail({
      to: TO,
      replyTo: d.email,
      name: "Portfolio contact",
      subject: d.topic + " from " + d.name,
      htmlBody: html,
      body: rows.map(function (r) { return r[0] + ": " + r[1]; }).join("\n") + "\n\n" + d.message,
    });
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet() {
  return json_({ ok: true, service: "portfolio-contact" });
}

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheets()[0];
  if (sh.getLastRow() === 0) {
    sh.appendRow(["When", "Topic", "Name", "Email", "Organisation", "Message", "Page"]);
    sh.setFrozenRows(1);
  }
  return sh;
}

function esc_(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
