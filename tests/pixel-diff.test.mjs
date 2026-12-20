import assert from "node:assert/strict";
import test from "node:test";
import { computePixelDiff } from "../lib/pixel-diff.mjs";

function solid(w, h, r, g, b) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    data[o] = r;
    data[o + 1] = g;
    data[o + 2] = b;
    data[o + 3] = 255;
  }
  return { width: w, height: h, data };
}

test("identical images → zero changed pixels", () => {
  const a = solid(8, 8, 10, 10, 10);
  const r = computePixelDiff(a, solid(8, 8, 10, 10, 10));
  assert.equal(r.changedPixels, 0);
});

test("different images → some changes", () => {
  const a = solid(8, 8, 0, 0, 0);
  const b = solid(8, 8, 255, 255, 255);
  const r = computePixelDiff(a, b, { threshold: 10 });
  assert.ok(r.changedRatio > 0.9);
});

test("dimension mismatch returns error", () => {
  const r = computePixelDiff(solid(4, 4, 0, 0, 0), solid(5, 4, 0, 0, 0));
  assert.equal(r.error, "dimension_mismatch");
});