#!/usr/bin/env node
/**
 * Phase 4: guide layout shell, assets, body data-guide.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const guidesDir = path.join(root, "guides");

const guidesCss = '<link rel="stylesheet" href="/guides.css" />';
const guideScripts = `    <script type="module" src="/js/distribution-dom.mjs"></script>
    <script type="module" src="/js/guide-toc.mjs"></script>
    <script type="module" src="/js/guide-pager.mjs"></script>`;

function ensureAssets(html) {
  if (!html.includes("/guides.css")) {
    html = html.replace(
      '<link rel="stylesheet" href="/site-pages.css" />',
      `<link rel="stylesheet" href="/site-pages.css" />\n    ${guidesCss}`,
    );
  }
  if (!html.includes("guide-toc.mjs")) {
    html = html.replace(
      '<script type="module" src="/js/analytics.mjs"></script>',
      `${guideScripts}\n    <script type="module" src="/js/analytics.mjs"></script>`,
    );
  }
  return html;
}

function ensureBodyGuide(html, slug) {
  const attr = `data-guide="${slug}"`;
  if (html.includes("data-guide=")) return html;
  return html.replace("<body>", `<body ${attr}>`);
}

function wrapGuideMain(html) {
  if (html.includes("guide-layout")) return html;
  const re = /<main class="doc-main guide-main">([\s\S]*?)<\/main>/;
  const m = html.match(re);
  if (!m) return html;
  let inner = m[1];

  const tocRe = /(\s*)<nav class="guide-toc"[\s\S]*?<\/nav>\s*/;
  let toc = "";
  const tocMatch = inner.match(tocRe);
  if (tocMatch) {
    toc = tocMatch[0].trimStart();
    inner = inner.replace(tocRe, "\n");
  }

  const sidebarToc =
    toc ||
    '      <nav class="guide-toc" aria-label="Table of contents" data-guide-toc-auto></nav>\n';

  const wrapped = `<main class="doc-main guide-main">
      <div class="guide-layout">
        <aside class="guide-sidebar" aria-label="On this page">
${sidebarToc.split("\n").map((l) => (l ? `          ${l.trim()}` : l)).join("\n")}
        </aside>
        <div class="guide-article">
${inner.trim()}
          <nav class="guide-pager" aria-label="Guide navigation" data-guide-pager hidden></nav>
        </div>
      </div>
    </main>`;

  return html.replace(re, wrapped);
}

let updated = 0;
for (const slug of fs.readdirSync(guidesDir)) {
  const file = path.join(guidesDir, slug, "index.html");
  if (!fs.existsSync(file)) continue;
  let html = fs.readFileSync(file, "utf8");
  const next = wrapGuideMain(ensureBodyGuide(ensureAssets(html), slug));
  if (next !== html) {
    fs.writeFileSync(file, next);
    updated++;
  }
}
console.log(`Guides migrated: ${updated}`);