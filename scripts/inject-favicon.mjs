#!/usr/bin/env node
/**
 * Insert partials/site-favicon.html after <meta name="viewport" …> on site pages.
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

const marker = 'rel="apple-touch-icon"';
const viewportRe = /(<meta name="viewport"[^>]*\/>)/;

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
  if (html.includes(marker)) continue;
  const m = html.match(viewportRe);
  if (!m) continue;
  const next = html.replace(viewportRe, `${m[1]}\n${snippet}`);
  if (next !== html) {
    fs.writeFileSync(file, next);
    updated++;
  }
}

console.log(`Favicon links added to ${updated} HTML file(s).`);