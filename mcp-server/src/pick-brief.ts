import type { CherrypickPick } from "./types.js";

function instructionLines(heading: string, text: string | undefined): string[] {
  const trimmed = (text ?? "").trim();
  if (!trimmed) return [];
  const parts = trimmed.split("\n").map((l) => l.trim()).filter(Boolean);
  const lines = [`${heading}:`];
  for (const part of parts) lines.push(`- ${part}`);
  lines.push("");
  return lines;
}

export function pickInstructionBriefLines(pick: CherrypickPick): string[] {
  const lines: string[] = [];
  lines.push(...instructionLines("Use", pick.use));
  lines.push(...instructionLines("Avoid", pick.avoid));
  lines.push(...instructionLines("Notes", pick.note));
  if (
    !(pick.use ?? "").trim() &&
    !(pick.avoid ?? "").trim() &&
    !(pick.note ?? "").trim()
  ) {
    lines.push(
      "Notes:",
      "- Follow the cropped visual reference for this section.",
      "",
    );
  }
  return lines;
}

export function pickBriefTitle(
  pick: CherrypickPick,
  sourceName: string,
): string {
  const candidates = [pick.use, pick.note, pick.avoid];
  for (const field of candidates) {
    const line = field?.trim().split("\n")[0]?.trim().slice(0, 80);
    if (line) return line;
  }
  return sourceName;
}