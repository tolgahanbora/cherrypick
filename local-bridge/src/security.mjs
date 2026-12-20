import fs from "node:fs";
import path from "node:path";

export function isLoopbackHost(host) {
  if (!host) return false;
  const h = host.split(":")[0].toLowerCase();
  return h === "127.0.0.1" || h === "localhost" || h === "[::1]";
}

export function validateOrigin(origin, allowed) {
  if (!origin || origin === "null") return false;
  return allowed.includes(origin);
}

export function safeProjectFilename(projectId) {
  const base = String(projectId).replace(/[^a-zA-Z0-9_-]/g, "");
  if (!base) throw new Error("Invalid project id.");
  return `${base}.cherrypick-project`;
}

export function resolveSnapshotPath(rootReal, projectId) {
  const name = safeProjectFilename(projectId);
  const target = path.join(rootReal, name);
  const real = fs.realpathSync.native(path.dirname(target));
  if (!real.startsWith(rootReal)) throw new Error("Path escapes snapshot dir.");
  return path.join(real, name);
}

export function assertInsideRoot(fileReal, rootReal) {
  if (!fileReal.startsWith(rootReal)) throw new Error("Path traversal blocked.");
}