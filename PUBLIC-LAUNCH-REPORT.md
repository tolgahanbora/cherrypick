# Public beta launch report — Cherrypick v1.0.0-beta.1

**Date:** 2026-12-21  
**Production:** https://cherrypick.tolgahanbora.com/  
**Repository:** https://github.com/tolgahanbora/cherrypick  
**Official demo:** https://www.youtube.com/watch?v=Wcply0JZdU0  

**Scope:** Local launch-prep changes (not committed/pushed/deployed without maintainer approval).

---

## Executive summary

| Area | Result |
| --- | --- |
| CI root cause identified + fix prepared | **PASS** (fix in working tree; GitHub still red until push) |
| npm `cherrypick-mcp@1.0.0-beta.1` | **PASS** |
| Docs/copy sync (npm + demo + CWS status) | **PASS** (local files) |
| Homepage demo modal + README thumbnail | **PASS** (local) |
| Automated test suites (local) | **PASS** |
| Production deploy of site changes | **NOT TESTED** (no deploy run) |
| Firefox / WebKit E2E | **NOT TESTED** (CI runs Chromium only) |

---

## 1. CI and release quality

### GitHub Actions investigation

| Run (main) | Job | Conclusion | Notes |
| --- | --- | --- | --- |
| 50649130031 | test (22) | **FAIL** | Playwright step |
| 50649130031 | test (20) | cancelled | Matrix sibling failed |
| Earlier runs | test (*) | **FAIL** | Same pattern |

**Root cause (not Node.js 22–specific):** CI ran `npx playwright test` without installing root devDependencies. `playwright.config.mjs` imports `@playwright/test`, which lives in root `package.json` / `package-lock.json`. Error on CI:

`Cannot find package '@playwright/test' imported from .../playwright.config.mjs`

`actions/setup-node` cache only listed `mcp-server/package-lock.json`, so root deps were never installed.

**Fix applied (local):** `.github/workflows/ci.yml`

- `cache-dependency-path`: root + `mcp-server` lockfiles  
- New step: `npm ci` at repo root before Playwright install/test  

**Supported Node.js versions**

| Component | Policy | Validation |
| --- | --- | --- |
| `cherrypick-mcp` | `engines.node`: `>=20` | **PASS** (`mcp-server/package.json`) |
| CI matrix | 20, 22 | **PASS** (intended; re-verify on GitHub after push) |
| Playwright / root | `>=20` | **PASS** (lockfile engines) |
| Local run | Node from environment | **PASS** (full suite green) |

**GitHub Actions dependencies:** `actions/checkout@v4`, `actions/setup-node@v4` — current. Runner warning about Node 20 deprecation for action internals is upstream; no change required for this launch.

### Local test results (2026-12-21)

| Suite | Command | Result |
| --- | --- | --- |
| Root unit | `node --test tests/*.test.mjs` | **PASS** (20) |
| Project import | `node --test tests/project-import.test.mjs` | **PASS** (3) |
| Extension | `node --test extension/test/*.test.js` | **PASS** (7) |
| Local bridge | `npm test` in `local-bridge/` | **PASS** (7) |
| MCP | `npm ci && npm run build && npm test` in `mcp-server/` | **PASS** (15) |
| SEO routes | `node scripts/validate-routes.mjs` | **PASS** (18 URLs + core assets incl. `config/distribution.json`, `js/demo-video.js`) |
| MCP pack | `npm pack` + tarball name check | **PASS** (not re-run this session; passed earlier same day) |
| Playwright Chromium | `npx playwright test --project=chromium` | **PASS** (15) |

**Playwright note:** One run with stale `test-results/` artifacts reported **FAIL** (ENOENT trace zip on context close). **PASS** after `rm -rf test-results` — flaky artifact cleanup, not app logic.

**CI after push:** **NOT TESTED** (no push performed).

---

## 2. MCP publication consistency

| Check | Result |
| --- | --- |
| `npm view cherrypick-mcp version` | **PASS** → `1.0.0-beta.1` |
| Clean install `npm install cherrypick-mcp@1.0.0-beta.1` + `npx cherrypick-mcp` | **PASS** (exits with `CHERRYPICK_BACKUP_DIR` setup message as expected) |
| Remove “pending publish” from README, `index.html`, `guides/mcp-setup/` | **PASS** |
| npm as recommended; repo build as alternative | **PASS** |
| `CHANGELOG.md`, `DISTRIBUTION-REPORT.md`, `NPM-PUBLISH-CHECKLIST.md` | **PASS** (status updated) |
| New npm publish in this session | **NOT DONE** (per instructions) |

---

## 3. Product demo integration

| Item | Result |
| --- | --- |
| **Watch 65-sec demo** near editor heading | **PASS** (`index.html` + `style.css`) |
| Modal, click-to-load thumbnail, `youtube-nocookie` embed on play | **PASS** (`js/demo-video.js`) |
| Escape, backdrop click, focus return | **PASS** (manual code review + E2E) |
| `prefers-reduced-motion` → `html.reduce-motion` | **PASS** |
| README YouTube thumbnail link | **PASS** |
| Cursor + MCP guides demo links | **PASS** |
| `VideoObject` JSON-LD on homepage | **PASS** |
| Config single source | **PASS** (`config/distribution.json` + `config/README.md`) |

---

## 4. Product positioning

| Item | Result |
| --- | --- |
| “AI-ready design instructions” in hero + meta | **PASS** |
| Editor-first layout preserved | **PASS** |
| No large marketing landing added | **PASS** |
| Existing tour / **How it works** unchanged | **PASS** |

---

## 5. Chrome Web Store readiness

| Item | Result |
| --- | --- |
| Copy: **Submitted for review** (not “in store”) | **PASS** (`index.html`, `guides/browser-extension/`) |
| `config/distribution.json` → `listingUrl: null` | **PASS** |
| Manual beta ZIP path documented | **PASS** |
| Privacy guide `/guides/extension-privacy/` in sitemap | **PASS** |
| Modified submitted extension package | **NOT DONE** (per instructions) |

---

## 6. SEO and sharing

| Check | Result |
| --- | --- |
| `sitemap.xml` (18 URLs) | **PASS** (validate-routes) |
| `robots.txt` + sitemap pointer | **PASS** (file present) |
| Homepage canonical, title, description, OG/Twitter | **PASS** (updated locally) |
| OG image still `docs/cherrypick-demo.gif` | **PASS** (unchanged) |
| All existing SEO routes on disk | **PASS** |
| Production HTML/cache after deploy | **NOT TESTED** |

---

## 7. Final validation

### Responsive (Playwright)

| Viewport | Check | Result |
| --- | --- | --- |
| 390×800 | `#watch-demo` + modal open/close | **PASS** |
| 768×800 | same | **PASS** |
| 1440×800 | same | **PASS** |
| 390 / 768 / 1440 full editor workflows | Full pick/export flows | **NOT TESTED** (only demo control) |

### Board / IndexedDB

| Check | Result |
| --- | --- |
| E2E persist reload (editor) | **PASS** |
| E2E v1 → workspace migration | **PASS** |
| Manual upgrade from real user profile | **NOT TESTED** |

### Production site

| Check | Result |
| --- | --- |
| Live site shows new demo button / copy | **NOT TESTED** (deploy not run) |
| Live MCP guide copy | **NOT TESTED** (deploy not run) |

---

## Files changed (summary)

- **CI:** `.github/workflows/ci.yml`
- **Config:** `config/distribution.json`, `config/README.md`
- **Product:** `index.html`, `js/demo-video.js`, `style.css`, `site-pages.css`, `scripts/validate-routes.mjs`
- **Docs:** `README.md`, `CHANGELOG.md`, `DISTRIBUTION-REPORT.md`, `NPM-PUBLISH-CHECKLIST.md`, guides (MCP, extension, Cursor)
- **Tests:** `e2e/editor.spec.mjs` (demo + viewports)
- **Report:** `PUBLIC-LAUNCH-REPORT.md` (this file)

---

## Recommended next steps (maintainer)

1. Review diff; **commit + push** to `main` to turn CI green with the `npm ci` fix.  
2. **Deploy** static site to production so demo modal and copy match this report.  
3. When Chrome listing is approved: set `chromeWebStore.listingUrl` in `config/distribution.json` and update `guides/browser-extension/`.  
4. Optional: add CI step to `rm -rf test-results` before Playwright if artifact ENOENT recurs.

**No git push, npm publish, or extension resubmit was performed in this launch-prep session.**