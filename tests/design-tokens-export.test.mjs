import assert from "node:assert/strict";
import test from "node:test";
import { tokensToCssVars, tokensToJson } from "../lib/design-tokens.mjs";

test("CSS export contains custom properties", () => {
  const css = tokensToCssVars({
    colors: {
      palette: [{ hex: "#F8F7F3" }, { hex: "#20211E" }],
    },
  });
  assert.match(css, /--reference-color-1: #F8F7F3/);
  assert.match(css, /--reference-color-2: #20211E/);
});

test("JSON export includes pick id", () => {
  const json = JSON.parse(tokensToJson("01", { colors: { palette: [] } }));
  assert.equal(json.pickId, "01");
});