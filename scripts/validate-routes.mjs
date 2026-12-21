#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const sitemap = path.join(root, "sitemap.xml");
const xml = fs.readFileSync(sitemap, "utf8");
const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const host = "https://cherrypick.tolgahanbora.com";
let failed = 0;

for (const url of locs) {
  if (!url.startsWith(host)) {
    console.error("Unexpected URL in sitemap:", url);
    failed++;
    continue;
  }
  const pathname = url.replace(host, "") || "/";
  let file = path.join(root, pathname);
  if (pathname.endsWith("/")) file = path.join(file, "index.html");
  if (!fs.existsSync(file)) {
    console.error("Missing file for", url, "→", path.relative(root, file));
    failed++;
  }
}

const staticAssets = [
  "/style.css",
  "/storage.js",
  "/app.js",
  "/robots.txt",
  "/404.html",
  "/config/distribution.json",
  "/config/analytics.json",
  "/js/analytics.mjs",
  "/lib/analytics.mjs",
  "/lib/distribution.mjs",
  "/icons/chrome-browser.svg",
  "/js/demo-video.js",
  "/icons/favicon.svg",
  "/icons/favicon-16.png",
  "/icons/favicon-32.png",
  "/icons/apple-touch-icon.png",
];
for (const p of staticAssets) {
  if (!fs.existsSync(path.join(root, p.slice(1)))) {
    console.error("Missing asset", p);
    failed++;
  }
}

if (failed) {
  console.error(`${failed} route validation error(s).`);
  process.exit(1);
}
console.log(`Validated ${locs.length} sitemap URLs and core assets.`);