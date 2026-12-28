/**
 * Google Analytics and Google Search numbers for /admin.
 *
 * Lives in the same Apps Script project as contact-apps-script.gs, as a
 * second file named "Google". Every hour it reads the site's Google Analytics
 * property (which is linked to Search Console, so it holds the search clicks
 * too) and leaves a summary in the "Google" tab of the leads sheet. The admin
 * panel reads that tab. It only ever reads from Google Analytics.
 *
 * Setup (once), in this order:
 *  1. Services (+) -> "Google Analytics Data API" -> Add (name: AnalyticsData).
 *  2. Pick connectGoogle in the toolbar -> Run -> Review permissions -> Allow.
 *
 * WARNING: don't deploy a new web app version until step 2 is done. This file
 * needs a permission the web app doesn't have before then, and a version
 * deployed without it would stop the contact form and the admin sign-in.
 */

const GA_PROPERTY = "properties/568265837";

function connectGoogle() {
  const mine = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === "pullGoogle"; });
  if (!mine.length) ScriptApp.newTrigger("pullGoogle").timeBased().everyHours(1).create();
  pullGoogle();
  console.log("Connected. Google Analytics now shows in /admin and refreshes every hour.");
}

function pullGoogle() {
  const out = { at: new Date().toISOString(), ranges: {}, errors: [] };
  [7, 28, 90].forEach(function (days) { out.ranges[days] = gaRange_(days, out.errors); });

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName("Google") || ss.insertSheet("Google");
  sh.getRange("A1:B1").setValues([["summary (JSON, refreshed every hour)", "updated"]]);
  sh.getRange("A2").setValue(JSON.stringify(out));
  sh.getRange("B2").setValue(new Date());
}

function gaRange_(days, errors) {
  const now = [{ startDate: days - 1 + "daysAgo", endDate: "today" }];
  const both = now.concat([{ startDate: 2 * days - 1 + "daysAgo", endDate: days + "daysAgo" }]);
  const m = function (names) { return names.map(function (n) { return { name: n }; }); };
  const most = function (name) { return [{ metric: { metricName: name }, desc: true }]; };

  // Each report stands alone: one that fails (say, Search isn't linked yet)
  // leaves a gap instead of taking the rest down with it.
  const run = function (label, req) {
    try {
      const r = AnalyticsData.Properties.runReport(req, GA_PROPERTY);
      return (r.rows || []).map(function (row) {
        return (row.dimensionValues || []).map(function (v) { return v.value; })
          .concat((row.metricValues || []).map(function (v) { return Math.round(Number(v.value) * 1000) / 1000; }));
      });
    } catch (err) {
      errors.push(days + "d " + label + ": " + String(err).slice(0, 200));
      return null;
    }
  };

  // with two date ranges, each row starts with the range it belongs to
  const pair = function (rows) {
    if (!rows) return null;
    const pick = function (id) {
      const r = rows.filter(function (x) { return x[0] === id; })[0];
      return r ? r.slice(1) : null;
    };
    return { now: pick("date_range_0"), before: pick("date_range_1") };
  };

  // Google refuses search numbers without a page next to them, so the totals are
  // added up here. A page shown more often counts for more in the average place.
  const search = function (label, range) {
    return run(label, {
      dateRanges: [range], dimensions: m(["landingPagePlusQueryString"]),
      metrics: m(["organicGoogleSearchClicks", "organicGoogleSearchImpressions", "organicGoogleSearchAveragePosition"]),
      orderBys: most("organicGoogleSearchImpressions"), limit: 1000,
    });
  };
  const sum = function (rows) {
    let clicks = 0, shown = 0, place = 0;
    (rows || []).forEach(function (r) { clicks += r[1]; shown += r[2]; place += r[3] * r[2]; });
    return shown ? [clicks, shown, Math.round((place / shown) * 1000) / 1000] : null;
  };
  const found = search("search", both[0]);
  const foundBefore = search("search before", both[1]);

  return {
    totals: pair(run("totals", { dateRanges: both, metrics: m(["activeUsers", "sessions", "screenPageViews", "userEngagementDuration"]) })),
    campaigns: run("campaigns", {
      dateRanges: now, dimensions: m(["sessionSourceMedium", "sessionCampaignName"]),
      metrics: m(["sessions", "activeUsers"]), orderBys: most("sessions"), limit: 10,
    }),
    pages: run("pages", {
      dateRanges: now, dimensions: m(["pagePath"]), metrics: m(["screenPageViews", "activeUsers"]),
      orderBys: most("screenPageViews"), limit: 8,
    }),
    search: found && { now: sum(found), before: sum(foundBefore) },
    searchPages: found && found.slice(0, 8),
  };
}
