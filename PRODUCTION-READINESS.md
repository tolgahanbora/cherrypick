# Production readiness — Cherrypick 1.0.0-beta.1

**Decision date:** 2026-12-20  
**Label:** `1.0.0-beta.1`  
**Release recommendation:** **GO WITH LIMITATIONS** (see below)

## Executive summary

Core reference-board, migration, project library, and compare workflows are **verified in Chromium** via Playwright plus existing unit/MCP/bridge tests. Experimental **HTTPS → loopback MCP sync** remains **documented as experimental** and was **not** browser-verified in this pass. Firefox/WebKit E2E were **not executed** (Playwright browsers not installed on the acceptance host).

| Area | Status |
| --- | --- |
| Reference board + persistence | **Ready** |
| IndexedDB v1→v3 migration | **Ready** (Chromium E2E) |
| Project library + create | **Ready** |
| Project import conflicts | **Beta** (logic + minimal UI; E2E import file pending) |
| Visual comparison | **Beta** (scale alignment; X/Y offset UI not in scope) |
| MCP `npm pack` | **Ready** (clean install + `sharp` smoke) |
| Local bridge | **Beta** (HTTP tests; browser pairing NOT TESTED) |
| Extension | **Beta** (unit tests; live capture NOT TESTED) |
| CI | **Ready** |
| SEO | **Ready** (routes + Lighthouse SEO 100) |

## P0 blockers

**None** verified after acceptance fixes (migration data loss, project create IDB bug, compare upload race).

## P1 limitations (ship with docs)

1. **Local MCP sync from production HTTPS** may fail CORS/private-network policies — keep manual `.cherrypick-project` export.
2. **sharp 0.34.x** advisory — no compatible upgrade without TS work.
3. **Firefox/WebKit** regression matrix not run on acceptance machine.
4. **Extension** store distribution not part of this beta.

## P2 follow-ups

- Playwright: backup import, project-import file, board switcher, annotation smoke.
- Responsive viewport manual matrix.
- `npm publish` name check for `@cherrypick/mcp-server`.

See [QA-REPORT.md](QA-REPORT.md), [SECURITY-REVIEW.md](SECURITY-REVIEW.md), [RELEASE-CHECKLIST.md](RELEASE-CHECKLIST.md).

## Commands (acceptance record)

```sh
npm test
cd mcp-server && npm run build && npm test
cd local-bridge && npm test
cd extension && npm test
node scripts/validate-routes.mjs
npx playwright test --project=chromium
cd mcp-server && npm pack && npm install ./cherrypick-mcp-server-1.0.0-beta.1.tgz  # clean dir
```