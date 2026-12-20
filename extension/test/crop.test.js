import test from "node:test";
import assert from "node:assert/strict";
import {
  isValidCssSelection,
  selectionToDeviceRect,
  MIN_CSS_SIZE,
} from "../lib/crop.js";

test("isValidCssSelection enforces minimum size", () => {
  assert.equal(isValidCssSelection({ width: MIN_CSS_SIZE, height: 10 }), true);
  assert.equal(isValidCssSelection({ width: 2, height: 10 }), false);
});

test("selectionToDeviceRect scales with viewport vs image", () => {
  const rect = selectionToDeviceRect(
    { left: 10, top: 20, width: 100, height: 50 },
    { width: 800, height: 600 },
    { width: 1600, height: 1200 },
  );
  assert.equal(rect.left, 20);
  assert.equal(rect.top, 40);
  assert.equal(rect.width, 200);
  assert.equal(rect.height, 100);
});

test("high DPI uses device pixel dimensions", () => {
  const rect = selectionToDeviceRect(
    { left: 0, top: 0, width: 400, height: 300 },
    { width: 400, height: 300 },
    { width: 800, height: 600 },
  );
  assert.equal(rect.width, 800);
  assert.equal(rect.height, 600);
});