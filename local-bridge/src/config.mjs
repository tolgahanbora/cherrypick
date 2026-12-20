import path from "node:path";
import os from "node:os";

export function resolveSnapshotDir() {
  const raw = process.env.CHERRYPICK_SNAPSHOT_DIR || process.env.CHERRYPICK_BACKUP_DIR;
  if (!raw) {
    throw new Error(
      "Set CHERRYPICK_SNAPSHOT_DIR or CHERRYPICK_BACKUP_DIR for snapshot writes.",
    );
  }
  return path.resolve(raw);
}

export function bridgePort() {
  const p = Number(process.env.CHERRYPICK_BRIDGE_PORT || 9473);
  if (!Number.isFinite(p) || p < 1024 || p > 65535) return 9473;
  return p;
}

export function parseAllowedOrigins() {
  const raw = process.env.CHERRYPICK_BRIDGE_ORIGINS || "";
  const defaults = [
    "http://127.0.0.1:4173",
    "http://localhost:4173",
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "https://cherrypick.tolgahanbora.com",
  ];
  const extra = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return [...new Set([...defaults, ...extra])];
}

export function maxPayloadBytes() {
  return Number(process.env.CHERRYPICK_BRIDGE_MAX_BYTES || 80_000_000);
}