#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const extDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(extDir, "cherrypick-capture.zip");
const include = [
  "manifest.json",
  "background.js",
  "popup.html",
  "popup.js",
  "popup.css",
  "cherrypick-bridge.js",
  "capture",
  "lib",
  "icons",
];
const staging = path.join(extDir, ".release-staging");
if (fs.existsSync(staging)) fs.rmSync(staging, { recursive: true });
fs.mkdirSync(staging, { recursive: true });
for (const name of include) {
  const src = path.join(extDir, name);
  const dest = path.join(staging, name);
  fs.cpSync(src, dest, { recursive: true });
}
if (fs.existsSync(out)) fs.unlinkSync(out);
execSync(`cd "${staging}" && zip -r "${out}" .`, { stdio: "inherit" });
fs.rmSync(staging, { recursive: true });
console.log("Wrote", out);