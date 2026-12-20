import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  getBackupRoot,
  listBoardFilenames,
  resolveBoardFile,
  sanitizeBoardId,
} from "../src/paths.js";

const tmpRoots: string[] = [];

function makeRoot(files: Record<string, string> = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cherrypick-mcp-"));
  tmpRoots.push(dir);
  for (const [name, content] of Object.entries(files)) {
    const target = path.join(dir, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
  process.env.CHERRYPICK_BACKUP_DIR = dir;
  return fs.realpathSync.native(dir);
}

afterEach(() => {
  delete process.env.CHERRYPICK_BACKUP_DIR;
  for (const dir of tmpRoots.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("paths", () => {
  it("resolves configured backup root", () => {
    const root = makeRoot();
    expect(getBackupRoot()).toBe(root);
  });

  it("blocks path traversal in board id", () => {
    const root = makeRoot({ "safe.cherrypick": "{}" });
    expect(() => resolveBoardFile(root, "../outside.cherrypick")).toThrow();
    expect(() => sanitizeBoardId("../../etc/passwd")).toThrow();
  });

  it("blocks symlink escaping the backup folder", () => {
    const root = makeRoot({ "board.cherrypick": '{"cherrypick":1}' });
    const outside = path.join(os.tmpdir(), `cherrypick-out-${Date.now()}.txt`);
    fs.writeFileSync(outside, "nope");
    const link = path.join(root, "escape.cherrypick");
    try {
      fs.symlinkSync(outside, link);
    } catch {
      return;
    }
    expect(() => resolveBoardFile(root, "escape.cherrypick")).toThrow(
      /escapes/i,
    );
    fs.unlinkSync(link);
    fs.unlinkSync(outside);
  });

  it("lists only .cherrypick files", () => {
    const root = makeRoot({
      "a.cherrypick": "{}",
      "b.json": "{}",
      "c.cherrypick": "{}",
    });
    expect(listBoardFilenames(root)).toEqual(["a.cherrypick", "c.cherrypick"]);
  });
});