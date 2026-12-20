import fs from "node:fs/promises";
import { BackupError } from "./backup.js";
import { MAX_BACKUP_CHARS, MAX_BACKUP_BYTES } from "./constants.js";
import { buildReviewBriefMarkdown } from "./comparison-brief.js";
import { resolveComparisonFile, sanitizeComparisonId } from "./comparison-paths.js";
import { getBackupRoot } from "./paths.js";

export const COMPARISON_FORMAT = 1;

export type ComparisonExport = {
  cherrypickComparison: number;
  exportedAt?: number;
  session: ComparisonSession;
  images: Record<string, string>;
};

export type ComparisonSession = {
  v: number;
  id: string;
  name: string;
  viewportPairs: unknown[];
  reviewRegions: unknown[];
};

export async function readComparisonFile(
  rootReal: string,
  id: string,
): Promise<ComparisonExport> {
  const filePath = resolveComparisonFile(rootReal, id);
  const stat = await fs.stat(filePath);
  if (stat.size > MAX_BACKUP_BYTES)
    throw new BackupError("Comparison file is too large.");
  const text = await fs.readFile(filePath, "utf8");
  return parseComparisonText(text);
}

export function parseComparisonText(text: string): ComparisonExport {
  if (text.length > MAX_BACKUP_CHARS)
    throw new BackupError("Comparison file is too large.");
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new BackupError("That file is not valid JSON.");
  }
  const file = payload as ComparisonExport;
  if (file?.cherrypickComparison !== COMPARISON_FORMAT || !file.session)
    throw new BackupError("That is not a cherrypick comparison backup.");
  if (file.session.v !== 1) throw new BackupError("Unsupported comparison version.");
  return file;
}

export async function listComparisons(rootReal: string) {
  const { listComparisonFilenames } = await import("./comparison-paths.js");
  const names = listComparisonFilenames(rootReal);
  const out = [];
  for (const id of names) {
    try {
      const data = await readComparisonFile(rootReal, id);
      out.push({
        id,
        name: data.session.name,
        viewportCount: data.session.viewportPairs?.length ?? 0,
        reviewCount: data.session.reviewRegions?.length ?? 0,
        exportedAt: data.exportedAt
          ? new Date(data.exportedAt).toISOString()
          : null,
      });
    } catch {
      /* skip */
    }
  }
  return out;
}

export function getReviewBriefFromExport(
  data: ComparisonExport,
  objective?: string,
): string {
  const session = {
    ...data.session,
    viewportPairs: data.session.viewportPairs as ComparisonExport["session"]["viewportPairs"],
    reviewRegions: data.session.reviewRegions as ComparisonExport["session"]["reviewRegions"],
  };
  return buildReviewBriefMarkdown(session as never, {
    objective,
    includeDiff: true,
  });
}

export function imageBase64FromExport(data: ComparisonExport, key: string | null) {
  if (!key || !data.images[key]) return null;
  return data.images[key];
}

export { sanitizeComparisonId, getBackupRoot };