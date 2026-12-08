// Tell Bing (which powers ChatGPT search), Yandex, Seznam and other IndexNow
// engines that the site's pages changed. Run after a deploy:
//   node scripts/indexnow.mjs            -> every URL in the live sitemap
//   node scripts/indexnow.mjs /hire /    -> just these paths
import { readdirSync, readFileSync } from "node:fs";

const SITE = "https://shivaganeshtalikota.vercel.app";
const keyFile = readdirSync(new URL("../public/", import.meta.url)).find((f) => /^[a-f0-9]{32}\.txt$/.test(f));
if (!keyFile) throw new Error("No IndexNow key file in public/");
const key = readFileSync(new URL(`../public/${keyFile}`, import.meta.url), "utf8").trim();

let urls = process.argv.slice(2).map((p) => SITE + (p === "/" ? "" : p));
if (!urls.length) {
  const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
  urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => u.startsWith(SITE));
}

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}/${keyFile}`, urlList: urls }),
});
console.log(`IndexNow: ${res.status} ${res.statusText} for ${urls.length} URLs`);
