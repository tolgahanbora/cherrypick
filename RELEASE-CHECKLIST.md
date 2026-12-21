# Release checklist — 1.0.0-beta.1

## Pre-release

- [x] CHANGELOG.md drafted
- [x] CONTRIBUTING.md, SECURITY.md
- [x] GitHub Actions CI workflow
- [x] `npm pack` MCP artifact validated (clean install, `sharp` ok)
- [x] Extension ZIP script (`extension/cherrypick-capture.zip`)
- [x] Browser E2E (Chromium) — **12 tests PASS**
- [x] IndexedDB v1 migration smoke (Playwright)
- [x] Lighthouse on production URL (5 representative pages)
- [ ] Playwright Firefox + WebKit (install browsers: `npx playwright install firefox webkit`)
- [x] Publish `cherrypick-mcp@1.0.0-beta.2` on npm + MCP Registry (see NPM-PUBLISH-CHECKLIST.md)
- [ ] Browser local-bridge pairing from HTTPS production

## Versioning

- Tag when approved: **`v1.0.0-beta.1`**
- `package.json` (root, mcp-server, local-bridge): **1.0.0-beta.1**
- Extension `manifest.json`: **1.0.0** (MV3 — beta label in CHANGELOG only)

## Upgrade notes for users

1. Open app once online to run migration.
2. Export `.cherrypick` / `.cherrypick-project` before major upgrades.
3. MCP: `npx -y cherrypick-mcp@1.0.0-beta.2` or unpack `cherrypick-mcp-1.0.0-beta.2.tgz`; native `sharp` may require build tools on some platforms.

## Do not (this release process)

- [x] npm publish (not done)
- [x] Chrome Web Store submit (not done)
- [x] GitHub Release tag (not done)

## Post-beta

- Full multi-browser Playwright matrix
- sharp 0.35+ with TS fixes
- HTTPS loopback sync policy doc + fallback UX polish