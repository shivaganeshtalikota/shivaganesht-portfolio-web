// Tell Google's hub that the feed changed, so the pages in it are looked at sooner. Run it once
// after a deploy that changed pages (the dates in src/lib/updated.ts), not on a timer.
//   node scripts/websub.mjs
const FEED = "https://shivaganeshtalikota.vercel.app/feed.xml";
const HUB = "https://pubsubhubbub.appspot.com/";

const feed = await fetch(FEED);
if (!feed.ok) {
  console.log(`The feed is not live yet (HTTP ${feed.status}). Nothing sent.`);
  process.exit(1);
}
const res = await fetch(HUB, { method: "POST", body: new URLSearchParams({ "hub.mode": "publish", "hub.url": FEED }) });
console.log(`Hub: HTTP ${res.status} ${res.statusText}${res.status === 204 ? " (accepted)" : ` ${(await res.text()).slice(0, 200)}`}`);
process.exitCode = res.status === 204 ? 0 : 1;
