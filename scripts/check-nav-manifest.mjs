#!/usr/bin/env node
/**
 * Ensures every sitemap HTML page includes site header/footer markers and core nav links.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const sitemap = path.join(root, "sitemap.xml");
const xml = fs.readFileSync(sitemap, "utf8");
const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const host = "https://cherrypick.tolgahanbora.com";

const requiredSnippets = [
  'class="site-header"',
  'data-site-nav',
  'href="/projects/"',
  'href="/compare/"',
  "site-footer-global",
];

let failed = 0;

for (const url of locs) {
  if (!url.startsWith(host)) continue;
  const pathname = url.replace(host, "") || "/";
  let file = path.join(root, pathname);
  if (pathname.endsWith("/")) file = path.join(file, "index.html");
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, "utf8");
  for (const snippet of requiredSnippets) {
    if (!html.includes(snippet)) {
      console.error(path.relative(root, file), "missing:", snippet);
      failed++;
    }
  }
}

if (failed) {
  console.error(`${failed} nav manifest error(s).`);
  process.exit(1);
}
console.log(`Nav manifest OK for ${locs.length} sitemap pages.`);