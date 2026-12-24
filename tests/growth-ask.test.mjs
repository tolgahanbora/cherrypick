import test from "node:test";
import assert from "node:assert/strict";
import {
  shouldShowGrowthAsk,
  ASK_COOLDOWN_MS,
  ASK_MAX_DISMISS,
} from "../lib/growth-ask.mjs";

test("shouldShowGrowthAsk requires export success", () => {
  assert.equal(shouldShowGrowthAsk({ exportJustSucceeded: false }), false);
});

test("shouldShowGrowthAsk blocks completed and max dismiss", () => {
  assert.equal(
    shouldShowGrowthAsk({ exportJustSucceeded: true, completed: true }),
    false,
  );
  assert.equal(
    shouldShowGrowthAsk({
      exportJustSucceeded: true,
      dismissCount: ASK_MAX_DISMISS,
    }),
    false,
  );
});

test("shouldShowGrowthAsk respects cooldown", () => {
  const now = 5_000_000_000_000;
  assert.equal(
    shouldShowGrowthAsk({
      exportJustSucceeded: true,
      lastShownAt: now - ASK_COOLDOWN_MS + 1000,
    }),
    false,
  );
  assert.equal(
    shouldShowGrowthAsk({
      exportJustSucceeded: true,
      lastShownAt: now - ASK_COOLDOWN_MS - 1,
      now,
    }),
    true,
  );
});