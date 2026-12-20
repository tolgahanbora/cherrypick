#!/usr/bin/env node
/**
 * Insert partials/site-favicon.html after <meta name="viewport" …> on site pages.
 * Replaces an existing favicon link block when present.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const snippet = fs
  .readFileSync(path.join(root, "partials/site-favicon.html"), "utf8")
  .trim()
  .split("\n")
  .map((line) => `    ${line}`)
  .join("\n");

const viewportRe = /(<meta name="viewport"[^>]*\/>)/;
const faviconBlockRe =
  /    <link rel="icon"[^>]*\/>\n    <link rel="icon"[^>]*\/>\n    <link rel="icon"[^>]*\/>\n    <link rel="apple-touch-icon"[^>]*\/>\n|    <link rel="icon"[^>]*\/>\n    <link rel="icon"[^>]*\/>\n    <link rel="apple-touch-icon"[^>]*\/>\n/;

function walk(dir, out) {
  for (const name of fs.readdirSync(dir)) {
    if (name === "node_modules" || name === "test-results" || name === "e2e") continue;
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith(".html")) out.push(p);
  }
}

const pages = [];
walk(root, pages);

let updated = 0;
for (const file of pages) {
  if (file.includes(`${path.sep}extension${path.sep}`)) continue;
  let html = fs.readFileSync(file, "utf8");
  const before = html;
  if (faviconBlockRe.test(html)) {
    html = html.replace(faviconBlockRe, `${snippet}\n`);
  } else if (html.includes('rel="apple-touch-icon"')) {
    continue;
  } else {
    const m = html.match(viewportRe);
    if (!m) continue;
    html = html.replace(viewportRe, `${m[1]}\n${snippet}`);
  }
  if (html !== before) {
    fs.writeFileSync(file, html);
    updated++;
  }
}

console.log(`Favicon links updated on ${updated} HTML file(s).`);