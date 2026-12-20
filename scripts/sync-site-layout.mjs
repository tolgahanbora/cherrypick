#!/usr/bin/env node
/**
 * Sync partials/site-header.html and site-footer.html into HTML pages.
 * Replaces first <header class="site-header">…</header> and optional global footer.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const header = fs.readFileSync(path.join(root, "partials/site-header.html"), "utf8").trim();
const footer = fs.readFileSync(path.join(root, "partials/site-footer.html"), "utf8").trim();

const pages = [];
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p);
    else if (name === "index.html") pages.push(p);
  }
}
walk(root);
pages.push(path.join(root, "404.html"));

const headerRe = /<header class="site-header">[\s\S]*?<\/header>/;
const footerRe =
  /<footer class="site-meta(?: site-footer-global)?"[\s\S]*?<\/footer>/;

let updated = 0;
for (const file of pages) {
  let html = fs.readFileSync(file, "utf8");
  if (!headerRe.test(html)) continue;
  let next = html.replace(headerRe, header);
  if (footerRe.test(next)) next = next.replace(footerRe, footer);
  else next = next.replace(/<\/body>/i, `    ${footer}\n  </body>`);
  if (next !== html) {
    fs.writeFileSync(file, next);
    updated++;
  }
}
console.log(`Synced layout on ${updated} page(s).`);