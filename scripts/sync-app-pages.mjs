#!/usr/bin/env node
/** Add app-pages.css + tool-page class to tool/feature landings. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const link = '<link rel="stylesheet" href="/app-pages.css" />';

const targets = [];
for (const dir of ["tools", "features"]) {
  const base = path.join(root, dir);
  if (!fs.existsSync(base)) continue;
  for (const name of fs.readdirSync(base)) {
    const file = path.join(base, name, "index.html");
    if (fs.existsSync(file)) targets.push(file);
  }
}

let updated = 0;
for (const file of targets) {
  let html = fs.readFileSync(file, "utf8");
  const before = html;
  if (!html.includes("/app-pages.css") && html.includes("/site-pages.css")) {
    html = html.replace(
      '<link rel="stylesheet" href="/site-pages.css" />',
      `<link rel="stylesheet" href="/site-pages.css" />\n    ${link}`,
    );
  }
  html = html.replace(
    /<main class="doc-main(?: guide-main)?">/g,
    '<main class="doc-main tool-page">',
  );
  html = html.replace(
    /<main class="doc-main tool-page guide-main">/g,
    '<main class="doc-main tool-page">',
  );
  if (html !== before) {
    fs.writeFileSync(file, html);
    updated++;
  }
}
console.log(`app-pages synced on ${updated} page(s).`);