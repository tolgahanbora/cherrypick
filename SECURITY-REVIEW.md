# Security review — Cherrypick 1.0.0-beta.1

**Review date:** 2026-12-20

## Browser application

| Topic | Finding | Severity |
| --- | --- | --- |
| XSS in notes | `textContent` / escaped compare titles | **Low** (maintain discipline) |
| Backup import | JSON validation + size limits in app / MCP | **Medium** (trusted-user files) |
| Image bombs | No hard upload byte cap | **Medium** — browser memory bound |

## MCP server

| Topic | Finding |
| --- | --- |
| Path traversal | `sanitizeBoardId`, `realpath`, `isInsideRoot` — **PASS** (`test/paths.test.ts`) |
| Invalid backup payload | Size / shape checks — **PASS** (`test/backup.test.ts`) |
| Write tools | **None** (read-only) |
| **sharp@0.34.5** | npm audit **high**: inherited libvips issues (CVE-2026-33xxx / 3559x family). **Ships in production tarball.** Attack: user must point MCP at a malicious image inside their own backup folder; local decode path. **0.35.x upgrade blocked** by TypeScript breakage in this repo. |
| **vitest / tinypool / @vitest/mocker** | **critical/moderate** in **devDependencies only** — **not** in `npm pack` `files`. |

## Local bridge

| Test | Result |
| --- | --- |
| Unauthorized sync | **PASS** |
| Invalid Origin | **PASS** |
| Invalid Host (non-loopback) | **PARTIAL** (`isLoopbackHost` unit test; no live hostile Host fuzz) |
| Oversized payload | **PASS** (413) |
| Revoked pairing | **PASS** |
| Stale revision | **PASS** |
| Cross-project auth in browser | **NOT TESTED** (pairing UI E2E) |
| Symlink escape on snapshot write | **NOT TESTED** on macOS (code uses `realpath` + `assertInsideRoot`) |

## Extension

MV3, no remote code; capture requires user gesture — unchanged from prior audit.

## Practical impact summary

| Issue | Reaches prod? | User action required |
| --- | --- | --- |
| sharp / libvips | **Yes** (MCP PNG/crop) | Attacker-supplied image in user-controlled backup path |
| vitest chain | **No** | N/A |
| Bridge without secret | **No** | 401 |
| Bridge wrong origin | **No** | 403 |

Report: [SECURITY.md](SECURITY.md).