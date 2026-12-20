import assert from "node:assert/strict";
import test from "node:test";
import { planV3Migration } from "../lib/storage-migrate.mjs";
import {
  validateBoardRecord,
  validateProjectRecord,
} from "../lib/storage-migrate.mjs";

test("migration preserves legacy board picks", () => {
  const meta = {
    v: 1,
    savedAt: 100,
    active: 0,
    nextPick: 3,
    sources: [{ key: "k1", name: "a.png", type: "image/png" }],
    picks: [{ id: 1, source: 0, x: 0, y: 0, w: 1, h: 1, note: "hi" }],
  };
  const plan = planV3Migration({ boardMeta: meta, comparisonIds: ["c1"] });
  assert.equal(plan.board.picks.length, 1);
  assert.equal(plan.board.picks[0].id, 1);
  assert.equal(plan.project.comparisonIds[0], "c1");
  assert.ok(validateProjectRecord(plan.project));
  assert.ok(validateBoardRecord(plan.board));
});

test("migration without legacy meta creates empty board", () => {
  const plan = planV3Migration({ boardMeta: null, comparisonIds: [] });
  assert.equal(plan.board.sources.length, 0);
  assert.equal(plan.workspace.migrationDone, true);
});