#!/usr/bin/env node
/**
 * Phase 0 baseline screenshots (redesign). Not part of CI.
 * Usage: node scripts/capture-redesign-before.mjs
 * Expects static server on CP_PORT (default 4173) or starts one briefly.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "docs/redesign/before");
const PORT = process.env.CP_PORT || "4173";
const baseURL = `http://127.0.0.1:${PORT}`;

const viewports = [
  { w: 375, h: 812, tag: "375" },
  { w: 768, h: 1024, tag: "768" },
  { w: 1280, h: 900, tag: "1280" },
  { w: 1440, h: 900, tag: "1440" },
];

const pages = [
  { slug: "home", path: "/" },
  { slug: "projects", path: "/projects/" },
  { slug: "compare", path: "/compare/" },
  { slug: "tool-screenshot-annotator", path: "/tools/screenshot-annotator/" },
  { slug: "guide-mcp-setup", path: "/guides/mcp-setup/" },
  { slug: "changelog", path: "/changelog/" },
];

async function serverUp() {
  try {
    const res = await fetch(baseURL, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}

function startServer() {
  return spawn("python3", ["-m", "http.server", PORT], {
    cwd: root,
    stdio: "ignore",
  });
}

async function waitServer(ms = 120_000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if (await serverUp()) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Server not up at ${baseURL}`);
}

fs.mkdirSync(outDir, { recursive: true });

let child = null;
if (!(await serverUp())) {
  child = startServer();
  await waitServer();
}

const browser = await chromium.launch();
const context = await browser.newContext();

for (const { slug, path: pagePath } of pages) {
  for (const { w, h, tag } of viewports) {
    const page = await context.newPage();
    await page.setViewportSize({ width: w, height: h });
    if (slug === "home") {
      await page.addInitScript(() => {
        try {
          localStorage.setItem("cherrypick-onboarding-v1", "skipped");
        } catch {}
      });
    }
    await page.goto(`${baseURL}${pagePath}`, { waitUntil: "networkidle" });
    if (slug === "home") {
      await page.waitForFunction(
        () => !document.body.classList.contains("booting"),
        null,
        { timeout: 30_000 },
      );
    }
    const file = path.join(outDir, `${slug}-${tag}.png`);
    await page.screenshot({ path: file, fullPage: true });
    await page.close();
    console.log("wrote", path.relative(root, file));
  }
}

await browser.close();
if (child) child.kill("SIGTERM");
console.log("Done.");