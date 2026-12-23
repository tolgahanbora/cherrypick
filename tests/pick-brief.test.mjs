import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  pickInstructionBriefLines,
  pickBriefTitle,
} from "../lib/pick-brief.mjs";
import { designTokensBriefMarkdown } from "../lib/design-tokens.mjs";

describe("pick brief markdown", () => {
  it("groups use, avoid, and notes", () => {
    const lines = pickInstructionBriefLines({
      use: "Match heading scale",
      avoid: "No gradient",
      note: "Stay responsive",
    });
    const md = lines.join("\n");
    assert.match(md, /Use:\n- Match heading scale/);
    assert.match(md, /Avoid:\n- No gradient/);
    assert.match(md, /Notes:\n- Stay responsive/);
  });

  it("uses default note when all fields empty", () => {
    const md = pickInstructionBriefLines({}).join("\n");
    assert.match(md, /Follow the cropped visual reference/);
  });

  it("prefers use text for title", () => {
    const title = pickBriefTitle(
      { use: "Hero spacing", note: "Other" },
      "Source A",
    );
    assert.equal(title, "Hero spacing");
  });
});

describe("design tokens brief markdown", () => {
  it("includes css vars when palette exists", () => {
    const md = designTokensBriefMarkdown({
      v: 1,
      colors: {
        dominant: { hex: "#111111" },
        palette: [{ hex: "#111111" }, { hex: "#eeeeee" }],
      },
    }).join("\n");
    assert.match(md, /estimated from this crop/);
    assert.match(md, /--reference-color-1: #111111;/);
    assert.match(md, /--reference-color-2: #eeeeee;/);
  });

  it("returns empty when no tokens", () => {
    assert.equal(designTokensBriefMarkdown(null).length, 0);
  });

  it("omits token sections when palette missing", () => {
    assert.equal(
      designTokensBriefMarkdown({ v: 1, colors: {} }).length,
      0,
    );
  });
});