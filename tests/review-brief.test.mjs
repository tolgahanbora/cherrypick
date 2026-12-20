import assert from "node:assert/strict";
import test from "node:test";
import { buildReviewBriefMarkdown } from "../lib/review-brief.mjs";

test("review brief includes objective and region", () => {
  const md = buildReviewBriefMarkdown({
    viewportPairs: [
      {
        id: "vp1",
        label: "Mobile",
        viewportWidth: 390,
        viewportHeight: 844,
        diffStats: {
          changedPixels: 100,
          totalPixels: 10000,
          changedRatio: 0.01,
        },
      },
    ],
    reviewRegions: [
      {
        id: "r1",
        viewportPairId: "vp1",
        title: "Navigation",
        priority: "High",
        status: "Open",
        notes: "Too crowded",
      },
    ],
  });
  assert.match(md, /Visual Implementation Review/);
  assert.match(md, /Navigation/);
  assert.match(md, /not a design score/);
});