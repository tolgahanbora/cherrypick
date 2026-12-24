#!/usr/bin/env node
/**
 * Inject theme init + token/component stylesheets on site HTML pages.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const themeInit = fs
  .readFileSync(path.join(root, "partials/site-theme-init.html"), "utf8")
  .trim();
const styles = fs
  .readFileSync(path.join(root, "partials/site-styles.html"), "utf8")
  .trim();

const themeInitRe =
  /<script>\s*\(function \(\) \{\s*var k = "cherrypick-theme-v1";[\s\S]*?<\/script>/;

const legacyStyleRe =
  /    <link rel="stylesheet" href="\/tokens.css" \/>\n    <link rel="stylesheet" href="\/components.css" \/>\n    <link rel="stylesheet" href="\/style.css" \/>\n    <link rel="stylesheet" href="\/site-pages.css" \/>/;

const oldStylePairRe =
  /    <link rel="stylesheet" href="\/style.css" \/>\n    <link rel="stylesheet" href="\/site-pages.css" \/>/;

const themeModuleRe =
  /    <script type="module" src="\/js\/theme.mjs"><\/script>\n/;

function walk(dir, out) {
  for (const name of fs.readdirSync(dir)) {
    if (
      name === "node_modules" ||
      name === "test-results" ||
      name === "playwright-report" ||
      name === "extension"
    ) {
      continue;
    }
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith(".html")) out.push(p);
  }
}

const pages = [];
walk(root, pages);

let updated = 0;
for (const file of pages) {
  let html = fs.readFileSync(file, "utf8");
  const before = html;

  if (!html.includes("<html")) continue;

  if (themeInitRe.test(html)) {
    html = html.replace(themeInitRe, themeInit);
  } else if (html.includes("<meta charset=")) {
    html = html.replace(
      /(<meta charset="utf-8" \/>)/i,
      `$1\n    ${themeInit.split("\n").join("\n    ")}`,
    );
  }

  if (legacyStyleRe.test(html)) {
    html = html.replace(
      legacyStyleRe,
      `${styles}\n    <link rel="stylesheet" href="/site-pages.css" />`,
    );
  } else if (oldStylePairRe.test(html)) {
    html = html.replace(
      oldStylePairRe,
      `${styles}\n    <link rel="stylesheet" href="/site-pages.css" />`,
    );
  }

  const moduleBundle = `    <script type="module" src="/js/theme.mjs"></script>\n    <script type="module" src="/js/growth.mjs"></script>\n`;

  if (!html.includes('src="/js/growth.mjs"')) {
    if (html.includes('src="/js/theme.mjs"') && !html.includes('src="/js/growth.mjs"')) {
      html = html.replace(
        /    <script type="module" src="\/js\/theme.mjs"><\/script>\n/,
        moduleBundle,
      );
    } else if (html.includes('src="/js/site-nav.js"')) {
      html = html.replace(
        /    <script defer src="\/js\/site-nav.js"><\/script>/,
        `${moduleBundle}    <script defer src="/js/site-nav.js"></script>`,
      );
    } else if (html.includes('src="/js/analytics.mjs"')) {
      html = html.replace(
        /    <script type="module" src="\/js\/analytics.mjs"><\/script>/,
        `${moduleBundle}    <script type="module" src="/js/analytics.mjs"></script>`,
      );
    } else if (html.includes("</body>")) {
      html = html.replace(
        /<\/body>/i,
        `    <script type="module" src="/js/theme.mjs"></script>\n    <script type="module" src="/js/growth.mjs"></script>\n  </body>`,
      );
    }
  }

  if (html !== before) {
    fs.writeFileSync(file, html);
    updated++;
  }
}

console.log(`Synced styles/theme on ${updated} HTML file(s).`);