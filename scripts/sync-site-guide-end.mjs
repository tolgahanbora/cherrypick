#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const snippet = fs
  .readFileSync(path.join(root, "partials/site-guide-end.html"), "utf8")
  .trim();
const marker = 'class="guide-star-line"';
const guidesDir = path.join(root, "guides");

let updated = 0;
for (const slug of fs.readdirSync(guidesDir)) {
  const file = path.join(guidesDir, slug, "index.html");
  if (!fs.existsSync(file)) continue;
  let html = fs.readFileSync(file, "utf8");
  if (html.includes(marker)) {
    const blockRe = /<p class="guide-star-line">[\s\S]*?<\/p>\s*/;
    html = html.replace(blockRe, `${snippet}\n`);
  } else if (html.includes("</main>")) {
    html = html.replace("</main>", `${snippet}\n    </main>`);
  } else continue;
  fs.writeFileSync(file, html);
  updated++;
}
console.log(`Guide end line synced on ${updated} guide(s).`);