import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { PNG } = require("../extension/node_modules/pngjs/lib/png.js");

const BG_SITE = [248, 247, 243];
const BG_EXTENSION = [167, 46, 65];

function setPx(png, x, y, r, g, b, a, size) {
  if (x < 0 || y < 0 || x >= size || y >= size) return;
  const i = (size * y + x) << 2;
  png.data[i] = r;
  png.data[i + 1] = g;
  png.data[i + 2] = b;
  png.data[i + 3] = a;
}

function fillTransparent(png, size) {
  png.data.fill(0);
}

function fillSolid(png, color, size) {
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      setPx(png, x, y, ...color, 255, size);
    }
  }
}

function inRoundedRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  if (x >= x0 + r && x <= x1 - r) return true;
  if (y >= y0 + r && y <= y1 - r) return true;
  const corners = [
    [x0 + r, y0 + r],
    [x1 - r, y0 + r],
    [x0 + r, y1 - r],
    [x1 - r, y1 - r],
  ];
  for (const [cx, cy] of corners) {
    const dx = x + 0.5 - cx;
    const dy = y + 0.5 - cy;
    if (dx * dx + dy * dy <= r * r) return true;
  }
  return false;
}

/** Rounded square (matches favicon.svg rx=8 on 32px grid). */
function fillRoundedRect(png, size, color) {
  fillTransparent(png, size);
  const pad = size * 0.06;
  const r = size * 0.22;
  const x0 = pad;
  const y0 = pad;
  const x1 = size - 1 - pad;
  const y1 = size - 1 - pad;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (inRoundedRect(x, y, x0, y0, x1, y1, r)) {
        setPx(png, x, y, ...color, 255, size);
      }
    }
  }
}

function fillCircle(png, cx, cy, radius, color, size) {
  const r2 = radius * radius;
  const y0 = Math.max(0, Math.floor(cy - radius));
  const y1 = Math.min(size - 1, Math.ceil(cy + radius));
  const x0 = Math.max(0, Math.floor(cx - radius));
  const x1 = Math.min(size - 1, Math.ceil(cx + radius));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      if (dx * dx + dy * dy <= r2) setPx(png, x, y, ...color, 255, size);
    }
  }
}

function strokeLine(png, x0, y0, x1, y1, width, color, size) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    fillCircle(png, x, y, width / 2, color, size);
  }
}

/**
 * @param {number} size
 * @param {{ profile?: "site" | "extension" }} [options]
 */
export function createCherryPng(size, options = {}) {
  const profile = options.profile ?? "site";
  const png = new PNG({ width: size, height: size });
  if (profile === "extension") {
    fillRoundedRect(png, size, BG_EXTENSION);
  } else {
    fillSolid(png, BG_SITE, size);
  }
  const u = size / 32;
  const stem = profile === "extension" ? [200, 230, 196] : [74, 124, 68];
  const cherryA = profile === "extension" ? [248, 247, 243] : [167, 46, 65];
  const cherryB = profile === "extension" ? [232, 228, 218] : [143, 40, 56];
  const highlight = profile === "extension" ? [255, 255, 255] : [255, 255, 255];
  strokeLine(png, 16 * u, 6 * u, 16 * u, 12 * u, Math.max(1.2, 1.8 * u), stem, size);
  strokeLine(png, 16 * u, 8 * u, 11 * u, 13 * u, Math.max(1, 1.4 * u), stem, size);
  fillCircle(png, 12.5 * u, 20.5 * u, 6 * u, cherryA, size);
  fillCircle(png, 19.5 * u, 21.5 * u, 6 * u, cherryB, size);
  if (size >= 24) {
    fillCircle(png, 10.5 * u, 18.5 * u, 1.5 * u, highlight, size);
  }
  return png;
}

export function writeCherryPng(size, options) {
  return PNG.sync.write(createCherryPng(size, options));
}