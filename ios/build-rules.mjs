import { readFileSync, writeFileSync } from "node:fs";

// Convert the desktop request list into WebKit content blocker rules. Match
// the request host, never a domain string inside a legitimate video URL.
const patterns = JSON.parse(readFileSync(new URL("../src/ipc/blockedHosts.json", import.meta.url)));
// The desktop list also filters fonts and YouTube avatars. Keep those assets available.
const assets = new Set(["*://yt3.ggpht.com/ytc/*", "*://fonts.googleapis.com/*", "*://fonts.gstatic.com/*",
  "*://googleapis.com/*", "*://gstatic.com/*"]);
const domains = new Set(["shopee.ph", "shopee.sg", "shopee.com", "shp.ee", "tiktok.com", "tiktokshop.com"]);
for (const pattern of patterns) {
  if (assets.has(pattern)) continue;
  const match = pattern.match(/^\*:\/\/(?:\*\.)?([a-z0-9.-]+)\/\*$/i);
  if (!match) throw new Error("Unexpected host pattern: " + pattern);
  domains.add(match[1]);
}

const rules = Array.from(domains, (domain) => ({
  trigger: { "url-filter": "^https?://([^/]+\\.)?" + domain.replaceAll(".", "\\.") + "[:/]" },
  action: { type: "block" },
}));
writeFileSync(new URL("./EnziMovies/BlockRules.json", import.meta.url), JSON.stringify(rules));
console.log("Compiled " + rules.length + " domain filters for WebKit.");
