import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const fixture = join(
  dirname(fileURLToPath(import.meta.url)),
  "../mcp-server/test/fixtures/landing.cherrypick",
);

describe("pick field backup compat", () => {
  it("loads legacy backup without use/avoid", () => {
    const payload = JSON.parse(readFileSync(fixture, "utf8"));
    const pick = payload.board.picks[0];
    assert.equal(pick.use, undefined);
    assert.equal(pick.avoid, undefined);
    assert.ok(pick.note);
  });

  it("round-trips optional use and avoid on pick objects", () => {
    const stored = {
      source: 0,
      x: 0.1,
      y: 0.2,
      w: 0.3,
      h: 0.4,
      id: 1,
      note: "Notes line",
      use: "Use line",
      avoid: "Avoid line",
    };
    const json = JSON.stringify({ board: { picks: [stored] } });
    const again = JSON.parse(json).board.picks[0];
    assert.equal(again.use, "Use line");
    assert.equal(again.avoid, "Avoid line");
    assert.equal(again.note, "Notes line");
  });
});