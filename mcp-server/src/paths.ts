import fs from "node:fs";
import path from "node:path";

const BOARD_EXT = ".cherrypick";

export class PathSecurityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PathSecurityError";
  }
}

export function isInsideRoot(childReal: string, rootReal: string): boolean {
  const rel = path.relative(rootReal, childReal);
  return rel === "" || (!rel.startsWith(`..${path.sep}`) && rel !== ".." && !path.isAbsolute(rel));
}

export function getBackupRoot(): string {
  const configured = process.env.CHERRYPICK_BACKUP_DIR?.trim();
  if (!configured)
    throw new PathSecurityError(
      "Set CHERRYPICK_BACKUP_DIR to the folder that contains your .cherrypick exports.",
    );
  const resolved = path.resolve(configured);
  if (!fs.existsSync(resolved))
    throw new PathSecurityError(`Backup folder does not exist: ${resolved}`);
  const rootReal = fs.realpathSync.native(resolved);
  const stat = fs.statSync(rootReal);
  if (!stat.isDirectory())
    throw new PathSecurityError("CHERRYPICK_BACKUP_DIR must be a directory.");
  return rootReal;
}

export function sanitizeBoardId(boardId: string): string {
  const base = path.basename(boardId.trim());
  if (!base || base === "." || base === "..")
    throw new PathSecurityError("Invalid board id.");
  if (base.includes("\0"))
    throw new PathSecurityError("Invalid board id.");
  if (!base.toLowerCase().endsWith(BOARD_EXT))
    throw new PathSecurityError("Board id must end with .cherrypick.");
  return base;
}

export function resolveBoardFile(rootReal: string, boardId: string): string {
  const safeName = sanitizeBoardId(boardId);
  const candidate = path.join(rootReal, safeName);
  if (!fs.existsSync(candidate))
    throw new PathSecurityError(`Board file not found: ${safeName}`);
  const fileReal = fs.realpathSync.native(candidate);
  if (!isInsideRoot(fileReal, rootReal))
    throw new PathSecurityError("Board path escapes the configured backup folder.");
  const stat = fs.statSync(fileReal);
  if (!stat.isFile())
    throw new PathSecurityError("Board path is not a file.");
  return fileReal;
}

export function listBoardFilenames(rootReal: string): string[] {
  const entries = fs.readdirSync(rootReal, { withFileTypes: true });
  return entries
    .filter((e) => e.isFile() && e.name.toLowerCase().endsWith(BOARD_EXT))
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b));
}