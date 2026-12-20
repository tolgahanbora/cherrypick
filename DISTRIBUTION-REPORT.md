# Distribution report — Cherrypick v1.0.0-beta.1

**Prepared:** 2026-12-20 · **Launch sync:** 2026-12-21  
**Status:** **npm published** (`cherrypick-mcp@1.0.0-beta.1`). **GitHub release** public (`v1.0.0-beta.1`). **Chrome Web Store:** submitted for review (not live). Site/README updated for npm install + official demo video.

---

## Phase 1 — MCP npm (`cherrypick-mcp`)

| Item | Value |
| --- | --- |
| Package name | `cherrypick-mcp` |
| Version | `1.0.0-beta.1` |
| CLI bin | `cherrypick-mcp` → `dist/cli.js` |
| Node | `>=20` |
| Tarball | `mcp-server/cherrypick-mcp-1.0.0-beta.1.tgz` (~14.7 KB packed) |

### Registry (2026-12-21)

| Name | `npm view` |
| --- | --- |
| `cherrypick-mcp@1.0.0-beta.1` | **Published** — https://www.npmjs.com/package/cherrypick-mcp |
| `cherrypick-mcp-server` | **404** (unused) |
| `@cherrypick/mcp-server` | **404** (unused) |

**Note:** Unrelated package `cherrypick@2.0.0` exists (different project).

### Validation (2026-12-20)

| Step | Result |
| --- | --- |
| `npm run build` (tsc in `prepack`) | **PASS** |
| `npm test` (15 vitest) | **PASS** |
| `npm pack` | **PASS** → `cherrypick-mcp-1.0.0-beta.1.tgz` |
| Clean `npm install` tarball + `sharp` | **PASS** |
| `npx cherrypick-mcp` with fixtures dir | **PASS** (stderr: backup folder + stdio) |
| Missing `CHERRYPICK_BACKUP_DIR` | **PASS** (exit **1**, setup message on stderr) |
| Stdio tool discovery / execution | **PASS** (`test/mcp.test.ts`) |

### Publish commands (authorize first)

```sh
cd mcp-server
npm login
npm publish --tag beta
```

See [NPM-PUBLISH-CHECKLIST.md](NPM-PUBLISH-CHECKLIST.md).

---

## Phase 2 — MCP client config

Documented in:

- [mcp-server/example-mcp.json](mcp-server/example-mcp.json)
- [mcp-server/README.md](mcp-server/README.md)
- [guides/mcp-setup/](guides/mcp-setup/index.html) — Cursor, Claude Code, Codex (`npx -y cherrypick-mcp@1.0.0-beta.1`)

Placeholders: `/absolute/path/to/cherrypick-backups`, `$HOME/cherrypick-backups`.

**Clarified:** MCP reads **exported files** only; optional **local loopback sync** is experimental; installing MCP does **not** access browser IndexedDB.

---

## Phase 3 — Chrome extension

| Item | Value |
| --- | --- |
| Manifest | MV3, version `1.0.0` |
| Name | Cherrypick — Visual Reference Capture |
| Release ZIP | `extension/cherrypick-capture.zip` (17 files, ~22 KB) |
| Build | `node extension/scripts/build-release-zip.mjs` |

### Changes for production site

- `host_permissions` + content scripts: `https://cherrypick.tolgahanbora.com/*` (+ localhost for dev).
- Default Cherrypick base URL: production HTTPS.
- Web app accepts extension import on `cherrypick.tolgahanbora.com`.

### Automated tests

| Suite | Result |
| --- | --- |
| `extension/test/*.test.js` | **7 PASS** (incl. production URL) |

### Manual store QA

Region capture, cancel, import, wrong-origin — **not automated** in CI. See [CHROME-WEB-STORE-CHECKLIST.md](CHROME-WEB-STORE-CHECKLIST.md).

---

## Phase 4 — Chrome Web Store listing

Draft copy: [extension/STORE-LISTING.md](extension/STORE-LISTING.md)  
Privacy URL: https://cherrypick.tolgahanbora.com/guides/extension-privacy/

**Outstanding:** Real store screenshots (capture before submit); CWS developer account.

---

## Phase 5 — Website

- Homepage `#workflows`: npm install + **Chrome Web Store submitted for review** (no fake store URL). Official demo video linked from editor + guides.
- New guides: `/guides/browser-extension/`, `/guides/extension-privacy/` (sitemap + route validator **18 URLs**).

---

## Phase 6 — Regression (2026-12-20)

| Suite | Count |
| --- | ---: |
| Root `tests/*.test.mjs` | **20 PASS** |
| MCP vitest | **15 PASS** |
| local-bridge | **7 PASS** |
| extension | **7 PASS** |
| `scripts/validate-routes.mjs` | **18 URLs PASS** |
| Playwright Chromium | **12 PASS** |
| Firefox / WebKit | **NOT RUN** (browsers not installed) |

---

## GitHub Releases (when ready)

Suggested tag: `v1.0.0-beta.1`

Attach:

1. `mcp-server/cherrypick-mcp-1.0.0-beta.1.tgz`
2. `extension/cherrypick-capture.zip`
3. `CHANGELOG.md` excerpt

No tag created in this pass.

---

## Unresolved / risks

1. **npm:** `cherrypick-mcp` name conflict at publish time (unpredictable).
2. **sharp@0.34.5** — high advisory; ships in MCP package.
3. **Extension:** Manual CWS QA and screenshots pending.
4. **HTTPS local MCP sync** — still experimental; not part of store/extension review.

---

## Artifact paths (repo)

```
mcp-server/cherrypick-mcp-1.0.0-beta.1.tgz   # after npm pack
extension/cherrypick-capture.zip             # after build-release-zip.mjs
```