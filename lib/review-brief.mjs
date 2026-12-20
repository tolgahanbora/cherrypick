import { compareColorPalettes } from "./compare-tokens.mjs";

function esc(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * @param {object} session
 * @param {{ includeDiff?: boolean, regionIds?: string[] }} opts
 */
export function buildReviewBriefMarkdown(session, opts = {}) {
  const lines = [
    "# Visual Implementation Review",
    "",
    "## Objective",
    "",
    "Review the current implementation against the supplied visual references.",
    "Inspect reference and implementation images before changing code.",
    "Do not treat changed pixel ratio as a design quality score.",
    "",
  ];
  const pairs = session.viewportPairs || [];
  const regions = (session.reviewRegions || []).filter((r) => {
    if (!opts.regionIds?.length) return true;
    return opts.regionIds.includes(r.id);
  });
  const byViewport = new Map();
  for (const r of regions) {
    const list = byViewport.get(r.viewportPairId) || [];
    list.push(r);
    byViewport.set(r.viewportPairId, list);
  }
  let reviewNum = 0;
  for (const pair of pairs) {
    const vpRegions = byViewport.get(pair.id) || [];
    if (!vpRegions.length && opts.regionIds?.length) continue;
    const dim =
      pair.viewportWidth && pair.viewportHeight
        ? `${pair.viewportWidth} × ${pair.viewportHeight}`
        : "unspecified";
    lines.push(`## ${pair.label} — ${dim}`, "");
    if (pair.diffStats && opts.includeDiff !== false) {
      lines.push(
        "Measured pixel difference (aligned, thresholded):",
        `- Changed pixels: ${pair.diffStats.changedPixels} / ${pair.diffStats.totalPixels}`,
        `- Changed pixel ratio: ${(pair.diffStats.changedRatio * 100).toFixed(2)}% (not a design score)`,
        "",
      );
    }
    if (pair.tokenCompare) {
      const tc = pair.tokenCompare;
      if (tc.dominantRef || tc.dominantImpl) {
        lines.push(
          "Extracted color comparison:",
          `- Reference dominant: ${tc.dominantRef ?? "—"}`,
          `- Implementation dominant: ${tc.dominantImpl ?? "—"}`,
          "",
        );
      }
    }
    for (const r of vpRegions) {
      reviewNum++;
      const num = String(reviewNum).padStart(2, "0");
      lines.push(
        `### Review ${num} — ${esc(r.title || "Region")}`,
        "",
        `Priority: ${r.priority || "Medium"}`,
        `Status: ${r.status || "Open"}`,
        "",
        "User observation:",
        esc(r.notes || "—"),
        "",
      );
      if (opts.includeDiff !== false && r.diffNote) {
        lines.push("Measured differences:", r.diffNote, "");
      }
      lines.push(
        "Instructions:",
        "Inspect both reference and implementation crops for this region.",
        "Identify actionable changes in the existing codebase.",
        "Preserve working application functionality.",
        "",
      );
    }
  }
  lines.push(
    "## Expected output",
    "",
    "- Identify visual discrepancies.",
    "- Explain relevant implementation changes.",
    "- Make targeted modifications.",
    "- Capture and compare the updated result.",
    "",
  );
  return lines.join("\n");
}

export function tokenCompareForPair(refTokens, implTokens) {
  const refPal = refTokens?.colors?.palette || [];
  const implPal = implTokens?.colors?.palette || [];
  return compareColorPalettes(refPal, implPal);
}