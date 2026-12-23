import { describe, expect, it } from "vitest";
import { buildDesignBrief } from "../src/brief.js";
import type { CherrypickFile } from "../src/types.js";
import { BOARD_VERSION } from "../src/constants.js";

function minimalBoard(picks: CherrypickFile["board"]["picks"]): CherrypickFile {
  return {
    cherrypick: 1,
    board: {
      v: BOARD_VERSION,
      sources: [
        {
          key: "k",
          name: "Hero",
          type: "image/png",
          data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
        },
      ],
      picks,
    },
  };
}

describe("design brief", () => {
  it("includes use and avoid sections", () => {
    const payload = minimalBoard([
      {
        source: 0,
        x: 0,
        y: 0,
        w: 1,
        h: 1,
        id: 1,
        use: "Typography scale",
        avoid: "Illustrations",
        note: "Mobile first",
      },
    ]);
    const md = buildDesignBrief(payload, { objective: "Ship UI." });
    expect(md).toContain("Use:\n- Typography scale");
    expect(md).toContain("Avoid:\n- Illustrations");
    expect(md).toContain("Notes:\n- Mobile first");
  });

  it("omits design token blocks when includeDesignTokens is false", () => {
    const payload = minimalBoard([
      {
        source: 0,
        x: 0,
        y: 0,
        w: 1,
        h: 1,
        id: 1,
        note: "Test",
        designTokens: {
          v: 1,
          colors: {
            palette: [{ hex: "#112233" }],
            dominant: { hex: "#112233" },
          },
        },
      },
    ]);
    const md = buildDesignBrief(payload, {
      objective: "Test",
      includeDesignTokens: false,
    });
    expect(md).not.toContain("Extracted colors");
    expect(md).not.toContain("--reference-color-");
  });

  it("includes css variables when tokens enabled", () => {
    const payload = minimalBoard([
      {
        source: 0,
        x: 0,
        y: 0,
        w: 1,
        h: 1,
        id: 1,
        designTokens: {
          v: 1,
          colors: { palette: [{ hex: "#aabbcc" }] },
        },
      },
    ]);
    const md = buildDesignBrief(payload, { objective: "Test" });
    expect(md).toContain("--reference-color-1: #aabbcc;");
  });
});