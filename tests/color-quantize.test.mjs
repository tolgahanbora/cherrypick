import assert from "node:assert/strict";
import test from "node:test";
import {
  extractColorsFromImageData,
  rgbToHex,
} from "../lib/color-quantize.mjs";

test("solid red image yields dominant red", () => {
  const w = 32,
    h = 32;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    data[o] = 200;
    data[o + 1] = 40;
    data[o + 2] = 50;
    data[o + 3] = 255;
  }
  const result = extractColorsFromImageData(data, w, h);
  assert.ok(result.dominant);
  assert.equal(rgbToHex(200, 40, 50), result.dominant.hex);
});

test("transparent pixels are ignored", () => {
  const w = 10,
    h = 10;
  const data = new Uint8ClampedArray(w * h * 4);
  const result = extractColorsFromImageData(data, w, h);
  assert.equal(result.totalOpaque, 0);
  assert.equal(result.dominant, null);
});

test("merge similar colors in palette", () => {
  const w = 20,
    h = 20;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    const v = i % 2 === 0 ? 250 : 248;
    data[o] = v;
    data[o + 1] = v;
    data[o + 2] = v;
    data[o + 3] = 255;
  }
  const result = extractColorsFromImageData(data, w, h, { maxColors: 4 });
  assert.ok(result.palette.length <= 4);
});