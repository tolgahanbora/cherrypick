import fs from "node:fs/promises";
import path from "node:path";
import { BackupError } from "./backup.js";
import { MAX_BACKUP_BYTES, MAX_BACKUP_CHARS } from "./constants.js";
import { buildDesignBrief } from "./brief.js";
import type { DesignBriefOptions } from "./types.js";
import { pickViews } from "./backup.js";
import { isInsideRoot } from "./paths.js";
import { getReviewBriefFromExport, parseComparisonText } from "./comparison.js";
import fsSync from "node:fs";

export const PROJECT_FORMAT = 1;
const PROJECT_EXT = ".cherrypick-project";

export type ProjectSnapshot = {
  cherrypickProject: number;
  exportedAt?: number;
  bridgeReceivedAt?: number;
  project: {
    id: string;
    name: string;
    description?: string;
    tags?: string[];
    objective?: string;
    revision?: number;
    boardIds?: string[];
    comparisonIds?: string[];
    syncMeta?: { lastSyncedAt?: number | null; lastSyncedRevision?: number | null };
  };
  boards: Array<{
    id: string;
    projectId: string;
    name: string;
    objective?: string;
    sources: unknown[];
    picks: unknown[];
    v: number;
  }>;
  comparisons: unknown[];
  images: Record<string, string>;
};

export function listProjectSnapshotFilenames(rootReal: string): string[] {
  return fsSync
    .readdirSync(rootReal)
    .filter((n) => n.toLowerCase().endsWith(PROJECT_EXT))
    .sort();
}

export function sanitizeProjectSnapshotId(id: string): string {
  const base = path.basename(id.trim());
  if (!base.toLowerCase().endsWith(PROJECT_EXT))
    throw new BackupError("Project id must end with .cherrypick-project");
  return base;
}

export function resolveProjectSnapshotFile(rootReal: string, id: string): string {
  const safe = sanitizeProjectSnapshotId(id);
  const filePath = path.join(rootReal, safe);
  const real = fsSync.realpathSync.native(filePath);
  if (!isInsideRoot(real, rootReal))
    throw new BackupError("Project path escapes backup folder.");
  return real;
}

export async function readProjectSnapshot(
  rootReal: string,
  id: string,
): Promise<ProjectSnapshot> {
  const filePath = resolveProjectSnapshotFile(rootReal, id);
  const stat = await fs.stat(filePath);
  if (stat.size > MAX_BACKUP_BYTES) throw new BackupError("Project file is too large.");
  const text = await fs.readFile(filePath, "utf8");
  return parseProjectSnapshotText(text);
}

export function parseProjectSnapshotText(text: string): ProjectSnapshot {
  if (text.length > MAX_BACKUP_CHARS)
    throw new BackupError("Project file is too large.");
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new BackupError("That file is not valid JSON.");
  }
  const file = payload as ProjectSnapshot;
  if (file?.cherrypickProject !== PROJECT_FORMAT || !file.project?.id)
    throw new BackupError("That is not a cherrypick project snapshot.");
  return file;
}

export function projectSyncStatus(file: ProjectSnapshot) {
  return {
    projectId: file.project.id,
    revision: file.project.revision ?? null,
    exportedAt: file.exportedAt ? new Date(file.exportedAt).toISOString() : null,
    bridgeReceivedAt: file.bridgeReceivedAt
      ? new Date(file.bridgeReceivedAt).toISOString()
      : null,
    boardCount: file.boards?.length ?? 0,
    comparisonCount: file.comparisons?.length ?? 0,
  };
}

export function boardBriefFromSnapshot(
  snapshot: ProjectSnapshot,
  boardId: string,
  options: DesignBriefOptions = {},
): string {
  const board = snapshot.boards.find((b) => b.id === boardId);
  if (!board) throw new BackupError("Board not found in project snapshot.");
  const payload = {
    cherrypick: 1,
    board: board as never,
  };
  const boardObjective =
    (board as { objective?: string }).objective || snapshot.project.objective;
  return buildDesignBrief(payload as never, {
    objective: options.objective ?? boardObjective,
    includeAnnotations: options.includeAnnotations,
    includeDesignTokens: options.includeDesignTokens,
    includeDimensions: options.includeDimensions,
    includeExclusions: options.includeExclusions,
  });
}

export function projectReviewFromSnapshot(snapshot: ProjectSnapshot): string {
  const parts: string[] = [];
  parts.push(`# Project review — ${snapshot.project.name}\n`);
  if (snapshot.project.objective) parts.push(`Objective: ${snapshot.project.objective}\n`);
  for (const comp of snapshot.comparisons || []) {
    try {
      const session = comp as { v?: number; id?: string; name?: string };
      const parsed = parseComparisonText(
        JSON.stringify({
          cherrypickComparison: 1,
          session: comp,
          images: snapshot.images,
        }),
      );
      parts.push(getReviewBriefFromExport(parsed, snapshot.project.objective));
    } catch {
      parts.push("(Skipped invalid comparison entry)\n");
    }
  }
  return parts.join("\n");
}