import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  intersectExclusionWithPickCrop,
  intersectRects,
  normalizeExclusions,
  exclusionBriefLines,
  buildExclusionOverlaySvg,
} from "../lib/exclusions.mjs";

describe("exclusions", () => {
  it("normalizes board exclusions", () => {
    const board = {
      exclusions: [
        { id: 1, source: 0, x: 0, y: 0, w: 0.5, h: 0.1, note: "nav" },
        { id: 2, source: 0, x: 2, y: 0, w: 0.1, h: 0.1 },
      ],
    };
    const out = normalizeExclusions(board);
    assert.equal(out.length, 1);
    assert.equal(out[0].note, "nav");
  });

  it("computes pick crop intersection", () => {
    const pick = { x: 0.1, y: 0.1, w: 0.5, h: 0.5 };
    const ex = { x: 0, y: 0, w: 1, h: 0.15 };
    const hit = intersectExclusionWithPickCrop(pick, ex);
    assert.ok(hit);
    assert.ok(hit.y < 0.2);
    assert.equal(intersectRects(pick, { x: 0.8, y: 0.8, w: 0.1, h: 0.1 }), null);
  });

  it("builds brief lines", () => {
    const lines = exclusionBriefLines(
      [{ id: 1, source: 0, x: 0, y: 0, w: 1, h: 0.1, note: "Top nav" }],
      [{ name: "hero.png" }],
      { includeCoords: true },
    );
    assert.ok(lines.some((l) => l.includes("Exclusions")));
    assert.ok(lines.some((l) => l.includes("Top nav")));
  });

  it("returns overlay svg when regions exist", () => {
    const svg = buildExclusionOverlaySvg(100, 80, [
      { left: 0, top: 0, width: 50, height: 20 },
    ]);
    assert.ok(svg.includes("<svg"));
    assert.equal(buildExclusionOverlaySvg(10, 10, []), "");
  });
});