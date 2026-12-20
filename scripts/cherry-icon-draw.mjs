import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { PNG } = require("../extension/node_modules/pngjs/lib/png.js");

const BG = [248, 247, 243];

function setPx(png, x, y, r, g, b, size) {
  if (x < 0 || y < 0 || x >= size || y >= size) return;
  const i = (size * y + x) << 2;
  png.data[i] = r;
  png.data[i + 1] = g;
  png.data[i + 2] = b;
  png.data[i + 3] = 255;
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
      if (dx * dx + dy * dy <= r2) setPx(png, x, y, ...color, size);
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

/** @param {number} size */
export function createCherryPng(size) {
  const png = new PNG({ width: size, height: size });
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      setPx(png, x, y, ...BG, size);
    }
  }
  const u = size / 32;
  const stem = [74, 124, 68];
  strokeLine(png, 16 * u, 6 * u, 16 * u, 12 * u, Math.max(1.2, 1.8 * u), stem, size);
  strokeLine(png, 16 * u, 8 * u, 11 * u, 13 * u, Math.max(1, 1.4 * u), stem, size);
  fillCircle(png, 12.5 * u, 20.5 * u, 6 * u, [167, 46, 65], size);
  fillCircle(png, 19.5 * u, 21.5 * u, 6 * u, [143, 40, 56], size);
  if (size >= 24) {
    fillCircle(png, 10.5 * u, 18.5 * u, 1.5 * u, [255, 255, 255], size);
  }
  return png;
}

export function writeCherryPng(size) {
  return PNG.sync.write(createCherryPng(size));
}