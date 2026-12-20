import type { CherrypickFile } from "./types.js";
import { pickDesignTokens } from "./pick-fields.js";
import { pickViews } from "./backup.js";

export function aggregateBoardDesignTokens(payload: CherrypickFile) {
  const views = pickViews(payload);
  const groups: {
    hex: string;
    coverage: number;
    picks: { pickId: number; displayNumber: string; sourceName: string }[];
  }[] = [];

  for (const view of views) {
    const pick = payload.board.picks[view.listIndex];
    const tokens = pickDesignTokens(pick);
    if (!tokens?.colors?.palette) continue;
    for (const c of tokens.colors.palette) {
      const hex = c.hex;
      let group = groups.find((g) => g.hex === hex);
      if (!group) {
        group = { hex, coverage: 0, picks: [] };
        groups.push(group);
      }
      group.coverage = Math.max(group.coverage, c.coverage ?? 0);
      group.picks.push({
        pickId: pick.id,
        displayNumber: view.displayNumber,
        sourceName: view.sourceName,
      });
    }
  }

  return {
    palette: groups.sort((a, b) => b.coverage - a.coverage),
    pickCount: views.length,
    picksWithTokens: groups.length,
  };
}