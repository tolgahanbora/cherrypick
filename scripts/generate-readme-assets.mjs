#!/usr/bin/env node
/**
 * Generate optimized README assets under docs/assets/readme/.
 * Run from repo root: node scripts/generate-readme-assets.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "docs/assets/readme");
const require = createRequire(import.meta.url);
const sharp = require(path.join(root, "mcp-server/node_modules/sharp"));

fs.mkdirSync(outDir, { recursive: true });

const BRAND = {
  bg: "#f8f7f3",
  ink: "#20211e",
  muted: "#65645e",
  cherry: "#a72e41",
  cherryDark: "#8f2838",
  green: "#4a7c44",
  border: "#e4e2db",
};

function heroSvg() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1600" height="640" viewBox="0 0 1600 640" xmlns="http://www.w3.org/2000/svg">
  <rect width="1600" height="640" fill="${BRAND.bg}"/>
  <rect x="80" y="80" width="1440" height="480" rx="24" fill="#fffefb" stroke="${BRAND.border}" stroke-width="2"/>
  <g transform="translate(140 168)">
    <rect width="96" height="96" rx="22" fill="${BRAND.bg}" stroke="${BRAND.border}"/>
    <circle cx="38" cy="62" r="18" fill="${BRAND.cherry}"/>
    <circle cx="58" cy="64" r="18" fill="${BRAND.cherryDark}"/>
    <path d="M48 28v16M48 28c-6 6-12 12-12 22" fill="none" stroke="${BRAND.green}" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="32" cy="54" rx="4" ry="5" fill="#fff" opacity="0.45"/>
  </g>
  <text x="260" y="220" font-family="Georgia, 'Times New Roman', serif" font-size="56" font-weight="600" fill="${BRAND.ink}" letter-spacing="-2">cherrypick</text>
  <text x="140" y="310" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="52" font-weight="700" fill="${BRAND.ink}" letter-spacing="-1.5">Visual context for AI coding.</text>
  <text x="140" y="380" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="28" fill="${BRAND.muted}">Capture, annotate, compare, and connect visual references to your AI agent.</text>
  <text x="140" y="470" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" font-size="22" fill="${BRAND.muted}">Local-first · Open source · cherrypick.tolgahanbora.com</text>
</svg>`;
}

function chromeBadgeSvg() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="248" height="60" viewBox="0 0 248 60" xmlns="http://www.w3.org/2000/svg">
  <rect width="248" height="60" rx="6" fill="#fff" stroke="#dadce0"/>
  <circle cx="30" cy="30" r="14" fill="#4285F4"/>
  <circle cx="30" cy="30" r="9" fill="#fff"/>
  <circle cx="30" cy="30" r="6" fill="#4285F4"/>
  <text x="52" y="25" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="11" fill="#5f6368">Available on the</text>
  <text x="52" y="43" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="16" font-weight="600" fill="#3c4043">Chrome Web Store</text>
</svg>`;
}

function workflowSvg() {
  const steps = [
    ["Capture", "Import and capture"],
    ["Pick", "Select regions"],
    ["Annotate", "Notes and tokens"],
    ["Build", "Export and MCP"],
  ];
  const cards = steps.map(([title, sub], i) => {
    const x = 80 + i * 280;
    return `<rect x="${x}" y="48" width="220" height="184" rx="12" fill="#fffefb" stroke="${BRAND.border}"/>
    <text x="${x + 24}" y="100" font-family="-apple-system, sans-serif" font-size="22" font-weight="700" fill="${BRAND.ink}">${title}</text>
    <text x="${x + 24}" y="136" font-family="-apple-system, sans-serif" font-size="16" fill="${BRAND.muted}">${sub}</text>`;
  }).join("");
  const arrows = [0, 1, 2].map((i) =>
    `<path d="M ${300 + i * 280} 140 L ${348 + i * 280} 140" stroke="${BRAND.green}" stroke-width="2"/>`
  ).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="280" viewBox="0 0 1200 280" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="280" rx="16" fill="${BRAND.bg}" stroke="${BRAND.border}"/>
  ${cards}${arrows}
</svg>`;
}

async function writeRaster(name, svg, { width, webpQuality = 82 } = {}) {
  const pngPath = path.join(outDir, name.replace(/\.webp$/, ".png"));
  let pipe = sharp(Buffer.from(svg));
  if (width) pipe = pipe.resize(width);
  const pngBuf = await pipe.png({ compressionLevel: 9 }).toBuffer();
  fs.writeFileSync(pngPath, pngBuf);
  if (name.endsWith(".webp")) {
    const webpBuf = await sharp(pngBuf).webp({ quality: webpQuality }).toBuffer();
    fs.writeFileSync(path.join(outDir, name), webpBuf);
  }
  return pngBuf.length;
}

async function main() {
  const sizes = [];
  sizes.push(["hero-light.png", await writeRaster("hero-light.png", heroSvg(), { width: 1600 })]);
  sizes.push(["chrome-web-store-badge.png", await writeRaster("chrome-web-store-badge.png", chromeBadgeSvg())]);
  sizes.push(["workflow.png", await writeRaster("workflow.png", workflowSvg(), { width: 1200 })]);

  const productSrc = path.join(root, "docs/assets/readme/product-preview-source.png");
  if (fs.existsSync(productSrc)) {
    const webp = await sharp(productSrc)
      .resize(1400, null, { withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    fs.writeFileSync(path.join(outDir, "product-preview.webp"), webp);
    sizes.push(["product-preview.webp", webp.length]);
    const demo = await sharp(productSrc)
      .resize(1280, 720, { fit: "cover", position: "top" })
      .composite([{
        input: Buffer.from(`<svg width="1280" height="720"><circle cx="640" cy="360" r="52" fill="#20211ecc"/><polygon points="620,330 620,390 670,360" fill="#fff"/></svg>`),
        top: 0,
        left: 0,
      }])
      .webp({ quality: 82 })
      .toBuffer();
    fs.writeFileSync(path.join(outDir, "demo-thumbnail.webp"), demo);
    sizes.push(["demo-thumbnail.webp", demo.length]);
    for (const [name, crop] of [
      ["features-annotation.webp", { left: 0, top: 0, width: 700, height: 500 }],
      ["features-mcp.webp", { left: 0, top: 200, width: 700, height: 400 }],
      ["features-compare.webp", { left: 300, top: 0, width: 600, height: 450 }],
    ]) {
      const buf = await sharp(productSrc).extract(crop).resize(800, null).webp({ quality: 80 }).toBuffer();
      fs.writeFileSync(path.join(outDir, name), buf);
      sizes.push([name, buf.length]);
    }
    const extIcon = path.join(root, "extension/icons/icon128.png");
    const extBuf = await sharp(extIcon)
      .extend({ top: 40, bottom: 40, left: 80, right: 80, background: BRAND.bg })
      .webp({ quality: 80 })
      .toBuffer();
    fs.writeFileSync(path.join(outDir, "features-extension.webp"), extBuf);
    sizes.push(["features-extension.webp", extBuf.length]);
  } else {
    console.warn("Skip product derivatives — missing", productSrc);
    console.warn("Run: npx playwright screenshot http://127.0.0.1:4173/ docs/assets/readme/product-preview-source.png --viewport-size=1400,1000 --full-page");
  }

  console.log("Wrote assets to", outDir);
  for (const [n, b] of sizes) console.log(`  ${n}: ${(b / 1024).toFixed(1)} KB`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});