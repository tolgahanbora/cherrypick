import fs from "node:fs";
import path from "node:path";
import { PathSecurityError, getBackupRoot, isInsideRoot } from "./paths.js";

const COMPARE_EXT = ".cherrypick-compare";

export function listComparisonFilenames(rootReal: string): string[] {
  return fs
    .readdirSync(rootReal)
    .filter((name) => name.toLowerCase().endsWith(COMPARE_EXT))
    .sort();
}

export function sanitizeComparisonId(id: string): string {
  const base = path.basename(id.trim());
  if (!base || base === "." || base === "..")
    throw new PathSecurityError("Invalid comparison id.");
  if (!base.toLowerCase().endsWith(COMPARE_EXT))
    throw new PathSecurityError("Comparison id must end with .cherrypick-compare");
  return base;
}

export function resolveComparisonFile(rootReal: string, id: string): string {
  const safe = sanitizeComparisonId(id);
  const filePath = path.join(rootReal, safe);
  const fileReal = fs.realpathSync.native(filePath);
  if (!isInsideRoot(fileReal, rootReal))
    throw new PathSecurityError("Comparison path escapes backup folder.");
  return fileReal;
}

export { getBackupRoot, COMPARE_EXT };