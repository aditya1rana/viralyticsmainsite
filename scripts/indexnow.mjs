// Tells Bing (which feeds ChatGPT search and Copilot), Yandex and other IndexNow engines that the
// site's pages changed, so they recrawl within hours instead of weeks. Run after a deploy that
// changes public pages:  node scripts/indexnow.mjs
// It reads both live sitemaps and submits every URL. The key file is public/<key>.txt.
import { readdirSync } from "node:fs";

const key = readdirSync(new URL("../public/", import.meta.url))
  .map((f) => f.match(/^([0-9a-f]{32})\.txt$/)?.[1])
  .find(Boolean);
if (!key) throw new Error("No IndexNow key file (32 hex characters + .txt) in public/.");

const hosts = ["brands.viralytics.online", "www.viralytics.online"];
for (const host of hosts) {
  const xml = await (await fetch(`https://${host}/sitemap.xml`)).text();
  const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => new URL(u).host === host);
  if (!urlList.length) {
    console.log(`${host}: no URLs in its sitemap, skipped`);
    continue;
  }
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key, keyLocation: `https://${host}/${key}.txt`, urlList }),
  });
  console.log(`${host}: submitted ${urlList.length} URLs, IndexNow answered ${res.status}`);
}
