import { test } from "node:test";
import assert from "node:assert/strict";

function movePickInArray(arr, fromIndex, toIndex) {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return arr;
  if (fromIndex >= arr.length || toIndex >= arr.length) return arr;
  const next = [...arr];
  const item = next.splice(fromIndex, 1)[0];
  next.splice(toIndex, 0, item);
  return next;
}

test("move down with movePick(0,1)", () => {
  assert.deepEqual(movePickInArray(["A", "B", "C"], 0, 1), ["B", "A", "C"]);
});

test("move up with movePick(2,0)", () => {
  assert.deepEqual(movePickInArray(["A", "B", "C"], 2, 0), ["C", "A", "B"]);
});

test("move to end", () => {
  assert.deepEqual(movePickInArray(["A", "B", "C"], 0, 2), ["B", "C", "A"]);
});