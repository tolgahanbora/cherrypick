#!/usr/bin/env node
/** Insert proof row after site header (except home — hero has its own). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const proof = fs.readFileSync(path.join(root, "partials/site-proof-row.html"), "utf8").trim();
const proofRe = /<div class="site-proof-row"[\s\S]*?<\/div>\s*(?=<main|<section class="site)/;

const home = path.join(root, "index.html");

function walk(dir, out) {
  for (const name of fs.readdirSync(dir)) {
    if (name === "node_modules" || name === "extension") continue;
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (name === "index.html") out.push(p);
  }
}

const pages = [];
walk(root, pages);
pages.push(path.join(root, "404.html"));

let updated = 0;
for (const file of pages) {
  if (path.resolve(file) === path.resolve(home)) continue;
  let html = fs.readFileSync(file, "utf8");
  if (!html.includes('class="site-header"')) continue;
  if (proofRe.test(html)) {
    html = html.replace(proofRe, `${proof}\n`);
  } else if (html.includes("</header>")) {
    html = html.replace(/<\/header>\s*/i, `</header>\n${proof}\n`);
  } else continue;
  fs.writeFileSync(file, html);
  updated++;
}
console.log(`Proof row synced on ${updated} page(s).`);