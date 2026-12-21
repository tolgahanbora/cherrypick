#!/usr/bin/env node
/** GitHub-style README preview screenshots for QA. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";
import { chromium } from "@playwright/test";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
const htmlBody = execSync("npx --yes marked --gfm", { input: readme, encoding: "utf8" });
const outDir = path.join(root, "docs/assets/readme/preview");
fs.mkdirSync(outDir, { recursive: true });

function shell(theme, width) {
  const css =
    theme === "dark"
      ? "https://cdnjs.cloudflare.com/ajax/libs/github-markdown-css/5.5.1/github-markdown-dark.min.css"
      : "https://cdnjs.cloudflare.com/ajax/libs/github-markdown-css/5.5.1/github-markdown-light.min.css";
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"/><meta name="viewport" content="width=${width}"/>
<link rel="stylesheet" href="${css}"/>
<style>
body{margin:0;padding:16px;background:${theme === "dark" ? "#0d1117" : "#fff"};}
.markdown-body{box-sizing:border-box;max-width:980px;margin:0 auto;}
.markdown-body img{max-width:100%;height:auto;}
</style></head><body><article class="markdown-body">${htmlBody}</article></body></html>`;
}

const browser = await chromium.launch();
for (const theme of ["light", "dark"]) {
  for (const width of [375, 768, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.setContent(shell(theme, width), { waitUntil: "networkidle" });
    const h = await page.evaluate(() => document.body.scrollHeight);
    await page.setViewportSize({ width, height: Math.min(h + 40, 12000) });
    const file = path.join(outDir, `readme-${theme}-${width}.png`);
    await page.screenshot({ path: file, fullPage: true });
    await page.close();
    console.log("wrote", file);
  }
}
await browser.close();