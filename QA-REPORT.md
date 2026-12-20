# QA report — Cherrypick 1.0.0-beta.1

**Acceptance pass date:** 2026-12-20

## Automated test results

| Suite | Before audit | After acceptance |
| --- | ---: | ---: |
| Root `tests/*.test.mjs` | 17 PASS | **20 PASS** (+project-import, +migration unit) |
| `mcp-server` vitest | 15 PASS | **15 PASS** |
| `local-bridge` | 5 PASS | **7 PASS** (+oversized payload, +revoke) |
| `extension` | 6 PASS | **6 PASS** |
| `scripts/validate-routes.mjs` | 16 URLs | **16 URLs PASS** |
| Playwright E2E (Chromium) | NOT RUN | **12 PASS** |
| Playwright E2E (Firefox) | NOT RUN | **NOT RUN** (browser binary missing) |
| Playwright E2E (WebKit) | NOT RUN | **NOT RUN** (browser binary missing) |

### Playwright coverage map (Chromium)

| Area | Spec | Result |
| --- | --- | --- |
| Homepage + personal board import | `e2e/editor.spec.mjs` | PASS |
| Manual pick, notes, undo, reload persist | `e2e/editor.spec.mjs` | PASS |
| Pick reorder UI | `e2e/editor.spec.mjs` | PASS |
| AI prompt + PNG export status | `e2e/editor.spec.mjs` | PASS |
| IndexedDB v1 → v3 migration | `e2e/migration.spec.mjs` | PASS |
| Create project + open board | `e2e/projects.spec.mjs` | PASS |
| Compare upload, slider, diff, review copy | `e2e/compare.spec.mjs` | PASS |
| SEO / nav routes | `e2e/seo.spec.mjs` (6) | PASS |

**Not covered in Playwright (unit or manual only):** annotations canvas, design-token UI, board switcher, backup `.cherrypick` / project import file flows, extension capture, MCP bridge pairing in HTTPS browser, responsive viewport matrix, large workloads (50 picks / 10 images).

## IndexedDB migration (browser)

| Check | Result |
| --- | --- |
| v1 legacy `meta.board` + blobs preserved | **PASS** (`e2e/migration.spec.mjs`) |
| Picks + notes after reload | **PASS** |
| `migrationDone` set once | **PASS** |
| Migration idempotency destructive re-run | **NOT EXPLICITLY TESTED** |

## User journeys

| Journey | Result |
| --- | --- |
| A — First-time / onboarding skipped | **PARTIAL** (E2E skips tour; full onboarding UI NOT TESTED) |
| B — AI coding workflow | **PARTIAL** (prompt + PNG status; clipboard bytes NOT asserted) |
| C — Visual review / compare | **PARTIAL** (core compare PASS; alignment X/Y NOT in UI) |
| D — Responsive review | **PARTIAL** (viewport tab click only) |
| E — Persistence / backup | **PARTIAL** (board persist + migration; file backup NOT E2E) |
| F — MCP stdio client | **PASS** (vitest) |
| G — Local HTTPS ↔ loopback sync | **NOT TESTED** in browser |
| H — Extension live capture | **NOT TESTED** |

## Viewports

| 320×568 … 1920×1080 overflow / dialogs | **NOT TESTED** (Lighthouse mobile/desktop scores on prod only) |

## Lighthouse (production, headless Chrome 2026-12-20)

| URL | Perf | A11y | BP | SEO |
| --- | ---: | ---: | ---: | ---: |
| `/` | 100 | 90 | 96 | 100 |
| `/projects/` | 100 | 100 | 96 | 100 |
| `/compare/` | 100 | 100 | 96 | 100 |
| `/tools/visual-diff/` | 100 | 100 | 96 | 100 |
| `/guides/mcp-setup/` | 100 | 95 | 96 | 100 |

Raw JSON: `.lighthouse/` (local only, not published).

## Bugs fixed during acceptance

- `createProject`: workspace read used a second IDB transaction and broke UI render.
- Compare `setImage`: blob written asynchronously; canvas rendered before blob persisted.
- `addPick`: `syncChrome()` not called — AI export controls stayed hidden.
- `globalThis.CherryStorage` for ES module pages (`/compare/`, `/projects/`).
- Local bridge: oversized JSON returns **413** (was connection reset).
- Clipboard handlers: non-blocking `writeText` for Playwright / UI responsiveness.

## Project import conflicts

| Case | Automated |
| --- | --- |
| Valid snapshot parse/remap | **PASS** (`tests/project-import.test.mjs`) |
| Duplicate project/board ID → copy or cancel | **UI implemented**; **NOT E2E** |