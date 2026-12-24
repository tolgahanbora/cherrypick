#!/usr/bin/env node
/** Copy Geist variable woff2 from fontsource packages into /fonts (run after npm install). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "fonts");
fs.mkdirSync(out, { recursive: true });

const pairs = [
  [
    "@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
    "geist-latin-wght-normal.woff2",
  ],
  [
    "@fontsource-variable/geist/files/geist-latin-ext-wght-normal.woff2",
    "geist-latin-ext-wght-normal.woff2",
  ],
  [
    "@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2",
    "geist-mono-latin-wght-normal.woff2",
  ],
  [
    "@fontsource-variable/geist-mono/files/geist-mono-latin-ext-wght-normal.woff2",
    "geist-mono-latin-ext-wght-normal.woff2",
  ],
];

for (const [from, name] of pairs) {
  const src = path.join(root, "node_modules", from);
  fs.copyFileSync(src, path.join(out, name));
}
console.log(`Copied ${pairs.length} font file(s) to fonts/`);