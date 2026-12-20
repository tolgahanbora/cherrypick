import {
  boardSummary,
  readBackupFile,
  toLoadedBoard,
} from "./backup.js";
import { listBoardFilenames, resolveBoardFile, sanitizeBoardId } from "./paths.js";
import type { LoadedBoard } from "./types.js";
import { log } from "./log.js";

export async function listBoardSummaries(rootReal: string) {
  const names = listBoardFilenames(rootReal);
  const out = [];
  for (const id of names) {
    try {
      const filePath = resolveBoardFile(rootReal, id);
      const payload = await readBackupFile(filePath);
      out.push(boardSummary(id, payload));
    } catch (err) {
      log("Skipping unreadable backup", {
        id,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
  return out;
}

export async function loadBoard(
  rootReal: string,
  boardId: string,
): Promise<LoadedBoard> {
  const id = sanitizeBoardId(boardId);
  const filePath = resolveBoardFile(rootReal, id);
  const payload = await readBackupFile(filePath);
  return toLoadedBoard(id, filePath, payload);
}