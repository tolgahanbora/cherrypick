#!/usr/bin/env node
/**
 * Adds a compact "Related in this workflow" block to tool/guide pages that lack one.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const block = `
      <section class="doc-section" aria-labelledby="workflow-related">
        <h2 id="workflow-related">Related in this workflow</h2>
        <ul class="doc-related-list">
          <li><a href="/">Reference board</a> — crop regions and notes</li>
          <li><a href="/compare/">Compare</a> — reference vs implementation review</li>
          <li><a href="/guides/visual-references-for-cursor/">Visual references for Cursor</a></li>
        </ul>
      </section>`;

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (name === "index.html") out.push(p);
  }
  return out;
}

let updated = 0;
for (const file of walk(path.join(root, "tools")).concat(
  walk(path.join(root, "guides")),
  walk(path.join(root, "features")),
)) {
  let html = fs.readFileSync(file, "utf8");
  if (html.includes("workflow-related") || html.includes('id="related"')) continue;
  if (!html.includes("</main>")) continue;
  const next = html.replace("</main>", `${block}\n    </main>`);
  if (next !== html) {
    fs.writeFileSync(file, next);
    updated++;
  }
}
console.log(`Added related workflow block to ${updated} page(s).`);