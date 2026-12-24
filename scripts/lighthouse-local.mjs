#!/usr/bin/env node
/**
 * Local Lighthouse (Phase 6). Requires Google Chrome and npx lighthouse.
 * Writes JSON to .lighthouse/ (gitignored).
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = process.env.CP_PORT || "4173";
const baseURL = `http://127.0.0.1:${PORT}`;
const outDir = path.join(root, ".lighthouse");

const urls = [
  { slug: "home", path: "/" },
  { slug: "guide-mcp-setup", path: "/guides/mcp-setup/" },
];

function startServer() {
  return spawn("python3", ["-m", "http.server", PORT], {
    cwd: root,
    stdio: "ignore",
  });
}

async function serverUp() {
  try {
    const res = await fetch(baseURL, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}

async function waitServer() {
  const start = Date.now();
  while (Date.now() - start < 120_000) {
    if (await serverUp()) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Server not ready");
}

function runLighthouse(url, outfile) {
  return new Promise((resolve, reject) => {
    const args = [
      "lighthouse",
      url,
      "--quiet",
      "--chrome-flags=--headless",
      "--only-categories=performance,accessibility,best-practices,seo",
      `--output=json`,
      `--output-path=${outfile}`,
    ];
    const child = spawn("npx", args, { cwd: root, stdio: "inherit" });
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`lighthouse ${code}`))));
  });
}

fs.mkdirSync(outDir, { recursive: true });

let child = null;
if (!(await serverUp())) {
  child = startServer();
  await waitServer();
}

const summary = [];
for (const { slug, path: p } of urls) {
  const outfile = path.join(outDir, `${slug}.json`);
  const url = `${baseURL}${p}`;
  console.log("Lighthouse:", url);
  try {
    await runLighthouse(url, outfile);
    const report = JSON.parse(fs.readFileSync(outfile, "utf8"));
    const c = report.categories;
    summary.push({
      slug,
      performance: Math.round((c.performance?.score ?? 0) * 100),
      accessibility: Math.round((c.accessibility?.score ?? 0) * 100),
      bestPractices: Math.round((c["best-practices"]?.score ?? 0) * 100),
      seo: Math.round((c.seo?.score ?? 0) * 100),
    });
  } catch (e) {
    console.warn(`Skipped ${slug}:`, e.message);
    summary.push({ slug, error: String(e.message) });
  }
}

if (child) child.kill("SIGTERM");

const md = path.join(root, "docs/redesign/lighthouse-local.json");
fs.writeFileSync(md, `${JSON.stringify(summary, null, 2)}\n`);
console.log("Summary:", summary);
console.log("Wrote", path.relative(root, md));