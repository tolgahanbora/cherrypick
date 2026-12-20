# Changelog

All notable changes to this project are documented here.

## [1.0.0-beta.1] — 2026-12-20 (unreleased)

### Added

- Multi-project workspace (`/projects/`) and IndexedDB v3 migration
- Visual comparison workspace (`/compare/`) with pixel diff and review export
- MCP tools for comparisons and project snapshots
- Optional local loopback bridge for one-way MCP sync
- SEO tool/guide pages and sitemap

### Changed

- Reference editor: project/board switcher, screen capture, annotations, design tokens
- README and distribution docs for MCP npm pack workflow

### Fixed (acceptance testing)

- Project create no longer breaks IndexedDB transaction (project list refresh).
- Compare image upload waits for blob persistence before render.
- AI prompt controls appear after adding the first pick.
- Local bridge returns HTTP 413 for oversized sync payloads.

### Distribution (prepared, not published)

- npm package name **`cherrypick-mcp`** (`dist/cli.js` entrypoint)
- Extension release ZIP + production site import bridge
- Store listing drafts and privacy guide pages

### Known limitations

- Project import: duplicate ID → import as copy or cancel (minimal UI); full E2E not complete.
- HTTPS production → loopback bridge sync may be blocked by browser policies (experimental).
- Comparison alignment UI is partial (scale-focused; no manual X/Y offsets).
- Playwright acceptance run on **Chromium only** in CI/acceptance host.

## Earlier history

See git log for SEO pages, editor v2 (annotations, tokens), and initial board features.