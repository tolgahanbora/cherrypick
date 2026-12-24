import test from "node:test";
import assert from "node:assert/strict";
import {
  STAR_COUNT_MIN,
  shouldShowStarCount,
  readCachedStars,
  parseStarCache,
} from "../lib/github-stars.mjs";

test("shouldShowStarCount respects minimum", () => {
  assert.equal(shouldShowStarCount(STAR_COUNT_MIN - 1), false);
  assert.equal(shouldShowStarCount(STAR_COUNT_MIN), true);
  assert.equal(shouldShowStarCount(120), true);
});

test("readCachedStars expires after six hours", () => {
  const now = 1_000_000_000_000;
  const cached = { count: 80, fetchedAt: now - 6 * 60 * 60 * 1000 - 1 };
  assert.equal(readCachedStars(cached, now), null);
  assert.equal(readCachedStars({ count: 80, fetchedAt: now - 1000 }, now), 80);
});

test("parseStarCache rejects invalid payloads", () => {
  assert.equal(parseStarCache(null), null);
  assert.equal(parseStarCache("{}"), null);
  assert.deepEqual(parseStarCache('{"count":50,"fetchedAt":1}'), {
    count: 50,
    fetchedAt: 1,
  });
});