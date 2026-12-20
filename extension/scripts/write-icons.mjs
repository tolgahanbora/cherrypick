/**
 * Regenerate extension toolbar icons (same cherry art as site favicons).
 * Run from repo root: node scripts/write-cherry-icons.mjs
 */
import { pathToFileURL } from "node:url";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
await import(pathToFileURL(path.join(root, "scripts/write-cherry-icons.mjs")).href);