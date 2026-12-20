import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseBackupText, pickViews, findPick } from "../src/backup.js";
import { buildDesignBrief } from "../src/brief.js";
import { cropPickImage } from "../src/crop.js";
import { BOARD_VERSION } from "../src/constants.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixturePath = path.join(__dirname, "fixtures", "landing.cherrypick");

function loadFixture() {
  return parseBackupText(fs.readFileSync(fixturePath, "utf8"));
}

describe("backup", () => {
  it("reads a valid fixture backup", () => {
    const payload = loadFixture();
    expect(payload.cherrypick).toBe(1);
    expect(payload.board.picks).toHaveLength(2);
    const views = pickViews(payload);
    expect(views[0].displayNumber).toBe("01");
    expect(views[1].id).toBe(2);
  });

  it("rejects oversized backup text", () => {
    expect(() => parseBackupText("x".repeat(80_000_001))).toThrow(/large/i);
  });

  it("rejects broken JSON", () => {
    expect(() => parseBackupText("{")).toThrow(/JSON/i);
  });

  it("rejects unsupported format version", () => {
    expect(() =>
      parseBackupText(
        JSON.stringify({ cherrypick: 99, board: { v: BOARD_VERSION, sources: [], picks: [] } }),
      ),
    ).toThrow(/cherrypick/i);
  });

  it("builds brief in pick list order", () => {
    const payload = loadFixture();
    const md = buildDesignBrief(payload, { objective: "Build a landing page." });
    expect(md).toContain("## Pick 01");
    expect(md).toContain("Keep the navigation spacing");
    expect(md.indexOf("Pick 01")).toBeLessThan(md.indexOf("Pick 02"));
  });

  it("rejects missing pick id", () => {
    const payload = loadFixture();
    expect(() => findPick(payload, 999)).toThrow(/not found/i);
  });

  it("returns cropped pick image bytes", async () => {
    const payload = loadFixture();
    const pick = payload.board.picks[1];
    const source = payload.board.sources[pick.source];
    const image = await cropPickImage(source, pick);
    expect(image.mimeType).toBe("image/png");
    expect(Buffer.from(image.data, "base64").length).toBeGreaterThan(10);
  });
});