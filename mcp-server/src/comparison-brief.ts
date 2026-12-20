/** Server-side review brief (mirrors lib/review-brief.mjs). */
export function buildReviewBriefMarkdown(
  session: {
    viewportPairs: {
      id: string;
      label: string;
      viewportWidth?: number;
      viewportHeight?: number;
      diffStats?: {
        changedPixels: number;
        totalPixels: number;
        changedRatio: number;
      } | null;
      tokenCompare?: {
        dominantRef?: string | null;
        dominantImpl?: string | null;
      } | null;
    }[];
    reviewRegions: {
      viewportPairId: string;
      title?: string;
      priority?: string;
      status?: string;
      notes?: string;
      diffNote?: string;
    }[];
  },
  opts: { objective?: string; includeDiff?: boolean } = {},
): string {
  const lines = [
    "# Visual Implementation Review",
    "",
    "## Objective",
    "",
    opts.objective?.trim() ||
      "Review the current implementation against the supplied visual references.",
    "",
  ];
  let n = 0;
  for (const pair of session.viewportPairs) {
    const regions = session.reviewRegions.filter(
      (r) => r.viewportPairId === pair.id,
    );
    const dim =
      pair.viewportWidth && pair.viewportHeight
        ? `${pair.viewportWidth} × ${pair.viewportHeight}`
        : "unspecified";
    lines.push(`## ${pair.label} — ${dim}`, "");
    if (pair.diffStats && opts.includeDiff !== false) {
      lines.push(
        "Measured pixel difference:",
        `- Changed pixels: ${pair.diffStats.changedPixels} / ${pair.diffStats.totalPixels}`,
        `- Changed pixel ratio: ${(pair.diffStats.changedRatio * 100).toFixed(2)}% (not a design score)`,
        "",
      );
    }
    if (pair.tokenCompare?.dominantRef || pair.tokenCompare?.dominantImpl) {
      lines.push(
        `Reference dominant: ${pair.tokenCompare.dominantRef ?? "—"}`,
        `Implementation dominant: ${pair.tokenCompare.dominantImpl ?? "—"}`,
        "",
      );
    }
    for (const r of regions) {
      n++;
      lines.push(
        `### Review ${String(n).padStart(2, "0")} — ${r.title || "Region"}`,
        `Priority: ${r.priority || "Medium"}`,
        `Status: ${r.status || "Open"}`,
        "",
        "User observation:",
        r.notes || "—",
        "",
      );
    }
  }
  lines.push("## Expected output", "", "- Identify visual discrepancies.", "");
  return lines.join("\n");
}