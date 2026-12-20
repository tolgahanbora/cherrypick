import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeAnnotationLayer,
  annotationDescriptions,
} from "../lib/annotations.mjs";

test("normalize empty layer", () => {
  const l = normalizeAnnotationLayer(undefined);
  assert.equal(l.v, 1);
  assert.deepEqual(l.items, []);
});

test("round-trip arrow annotation", () => {
  const layer = normalizeAnnotationLayer({
    v: 1,
    items: [
      {
        id: "a1",
        type: "arrow",
        style: { color: "#000", strokeWidth: 2, opacity: 1 },
        data: { x1: 0.1, y1: 0.2, x2: 0.8, y2: 0.7 },
      },
    ],
  });
  assert.equal(layer.items.length, 1);
  const desc = annotationDescriptions(layer);
  assert.equal(desc[0].type, "arrow");
});

test("old backup without annotations normalizes to empty", () => {
  const l = normalizeAnnotationLayer({ v: 2, items: [] });
  assert.equal(l.items.length, 0);
});