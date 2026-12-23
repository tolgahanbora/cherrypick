import type { DesignTokens } from "./types.js";

function tokensToCssVarLines(tokens: DesignTokens): string[] {
  const palette = tokens.colors?.palette ?? [];
  const lines: string[] = [];
  palette.slice(0, 8).forEach((c, i) => {
    lines.push(`--reference-color-${i + 1}: ${c.hex};`);
  });
  return lines;
}

export function designTokensBriefMarkdown(tokens: DesignTokens | null): string[] {
  if (!tokens || tokens.v !== 1) return [];
  const lines: string[] = [];
  const palette = tokens.colors?.palette;
  if (palette?.length) {
    lines.push(
      "Extracted colors (estimated from this crop, not original design-system tokens):",
    );
    for (const c of palette.slice(0, 6)) lines.push(`- ${c.hex}`);
    lines.push("");
    lines.push("Suggested CSS variables:");
    for (const line of tokensToCssVarLines(tokens)) lines.push(line);
    lines.push("");
  }
  const radius = (
    tokens.geometry as {
      estimates?: { borderRadiusPx?: { value?: number; note?: string } };
    } | undefined
  )?.estimates?.borderRadiusPx;
  if (radius?.value != null && radius.note) {
    lines.push(
      `Geometry hint: ~${radius.value}px corner radius — ${radius.note}`,
      "",
    );
  }
  const typo = tokens.typography as
    | {
        available?: boolean;
        estimates?: { hierarchy?: string };
        note?: string;
      }
    | undefined;
  if (typo?.available && typo.estimates?.hierarchy) {
    lines.push(`Typography hint: ${typo.estimates.hierarchy}.`);
    if (typo.note) lines.push(typo.note);
    lines.push("");
  }
  return lines;
}