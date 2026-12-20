import fs from "node:fs/promises";
import {
  BACKUP_FORMAT,
  BOARD_VERSION,
  MAX_BACKUP_BYTES,
  MAX_BACKUP_CHARS,
} from "./constants.js";
import type {
  CherrypickBoard,
  CherrypickFile,
  CherrypickPick,
  LoadedBoard,
  PickView,
} from "./types.js";

export class BackupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackupError";
  }
}

export function validateBoard(board: unknown): CherrypickBoard {
  if (!board || typeof board !== "object")
    throw new BackupError("Backup is missing board data.");
  const b = board as CherrypickBoard;
  if (b.v !== BOARD_VERSION)
    throw new BackupError(`Unsupported board version: ${String(b.v)}.`);
  if (!Array.isArray(b.sources) || !Array.isArray(b.picks))
    throw new BackupError("Backup is missing board data.");
  for (const s of b.sources) {
    if (!s?.key || !s?.name || !s?.type || typeof s.data !== "string")
      throw new BackupError("Backup has an invalid source entry.");
  }
  for (const p of b.picks) {
    if (
      typeof p.source !== "number" ||
      typeof p.id !== "number" ||
      [p.x, p.y, p.w, p.h].some((n) => typeof n !== "number")
    )
      throw new BackupError("Backup has an invalid pick.");
    if (p.source < 0 || p.source >= b.sources.length)
      throw new BackupError("Backup pick references a missing source.");
  }
  return b;
}

export function parseBackupText(text: string): CherrypickFile {
  if (text.length > MAX_BACKUP_CHARS)
    throw new BackupError("Backup file is too large.");
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new BackupError("That file is not valid JSON.");
  }
  const file = payload as CherrypickFile;
  if (file?.cherrypick !== BACKUP_FORMAT || !file.board)
    throw new BackupError("That is not a cherrypick backup file.");
  validateBoard(file.board);
  return file;
}

export async function readBackupFile(filePath: string): Promise<CherrypickFile> {
  const stat = await fs.stat(filePath);
  if (!stat.isFile())
    throw new BackupError("Backup path is not a file.");
  if (stat.size > MAX_BACKUP_BYTES)
    throw new BackupError("Backup file is too large.");
  const text = await fs.readFile(filePath, "utf8");
  return parseBackupText(text);
}

export function boardSummary(
  id: string,
  payload: CherrypickFile,
): { id: string; pickCount: number; exportedAt: string | null; sourceCount: number } {
  return {
    id,
    pickCount: payload.board.picks.length,
    sourceCount: payload.board.sources.length,
    exportedAt: payload.exportedAt
      ? new Date(payload.exportedAt).toISOString()
      : null,
  };
}

export function pickViews(payload: CherrypickFile): PickView[] {
  const { sources, picks } = payload.board;
  return picks.map((p, listIndex) => ({
    listIndex,
    displayNumber: String(listIndex + 1).padStart(2, "0"),
    id: p.id,
    sourceIndex: p.source,
    sourceName: sources[p.source]?.name ?? "Unknown source",
    note: (p.note ?? "").trim(),
    crop: { x: p.x, y: p.y, w: p.w, h: p.h },
  }));
}

export function findPick(payload: CherrypickFile, pickId: number): {
  pick: CherrypickPick;
  view: PickView;
} {
  const views = pickViews(payload);
  const view = views.find((v) => v.id === pickId);
  if (!view) throw new BackupError(`Pick id ${pickId} was not found on this board.`);
  const pick = payload.board.picks[view.listIndex];
  return { pick, view };
}

export function toLoadedBoard(id: string, filePath: string, payload: CherrypickFile): LoadedBoard {
  return { id, filePath, payload };
}