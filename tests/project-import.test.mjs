import assert from "node:assert/strict";
import test from "node:test";
import {
  detectProjectImportConflicts,
  remapProjectSnapshotAsCopy,
  parseProjectSnapshotText,
} from "../lib/project-import.mjs";

const baseSnap = {
  cherrypickProject: 1,
  project: { id: "p1", name: "A", boardIds: ["b1"], comparisonIds: [] },
  boards: [
    {
      v: 1,
      id: "b1",
      projectId: "p1",
      name: "Main",
      sources: [],
      picks: [],
    },
  ],
  comparisons: [],
  images: {},
};

test("detects project id conflict", () => {
  const c = detectProjectImportConflicts(baseSnap, {
    projectIds: new Set(["p1"]),
    boardIds: new Set(),
  });
  assert.equal(c.hasConflict, true);
});

test("remap generates new ids", () => {
  const copy = remapProjectSnapshotAsCopy(baseSnap);
  assert.notEqual(copy.project.id, "p1");
  assert.notEqual(copy.boards[0].id, "b1");
  assert.ok(copy.project.name.includes("imported copy"));
});

test("parse rejects invalid json", () => {
  assert.throws(() => parseProjectSnapshotText("{"));
});