#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { writeCherryPng } from "./cherry-icon-draw.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

const targets = [
  { dir: path.join(root, "icons"), files: [
    ["favicon-16.png", 16],
    ["favicon-32.png", 32],
    ["favicon-48.png", 48],
    ["apple-touch-icon.png", 180],
  ]},
  { dir: path.join(root, "extension", "icons"), files: [
    ["icon16.png", 16],
    ["icon48.png", 48],
    ["icon128.png", 128],
  ]},
];

for (const { dir, files } of targets) {
  fs.mkdirSync(dir, { recursive: true });
  const profile = dir.includes(`${path.sep}extension${path.sep}icons`) ? "extension" : "site";
  for (const [name, size] of files) {
    fs.writeFileSync(path.join(dir, name), writeCherryPng(size, { profile }));
    console.log("wrote", path.join(dir, name), size, profile);
  }
}