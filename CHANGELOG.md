# Changelog

All notable changes to this project are documented here.

Published for the site at [cherrypick.tolgahanbora.com/changelog/](https://cherrypick.tolgahanbora.com/changelog/).

## [Unreleased]

Web app changes below ship with the static site on `main`. **MCP brief behavior** requires a new `cherrypick-mcp` npm release (source updated; registry still pins `1.0.0-beta.2` until publish).

### Added

- Per-pick instruction fields: **What to use**, **What to avoid**, and **Notes** (legacy pick notes stay in **Notes**; empty `use` / `avoid` on old backups).
- Shared Markdown brief helpers (`lib/pick-brief.mjs`) for **Use** / **Avoid** / **Notes** blocks and pick titles.
- **Copy AI prompt** now groups each reference under `## Reference NN` with separate Use / Avoid / Notes sections.
- When **Design tokens** is enabled (default on), prompts include estimated palette colors, suggested `--reference-color-*` CSS variables, and optional geometry/typography hints only when extraction produced them.
- MCP `get_design_brief` and `get_project_design_brief` use the same per-pick structure (`Pick NN` headings); `get_project_design_brief` accepts the same optional flags as board briefs (`includeDesignTokens`, `includeAnnotations`, `includeDimensions`, `includeExclusions`).
- `search_picks` matches **use**, **avoid**, and notes text in addition to source names.
- Playwright coverage: multi-pick clipboard prompt, token checkbox on/off, `.cherrypick` export/import round-trip for instructions and tokens, legacy fixture import, migration note persistence on **Notes**.

### Changed

- Board PNG export text for each pick lists Use / Avoid / Notes when filled (combined board image; still no MCP-style ignore hatch on thumbs).
- README, [MCP tool reference](docs/README-MCP-TOOLS.md), package README, and MCP setup guide document text-vs-image split and `includeDesignTokens` examples.

### Distribution

- Chrome Web Store listing live for **Cherrypick Capture** — site CTAs, README badge, extension guide, and `config/distribution.json` updated (see `docs/CHROME-WEB-STORE-DISTRIBUTION-REPORT.md`).

### Known limitations

- **Copy AI prompt** remains text-only; cropped visuals are via Copy board / Download PNG, **Export backup**, or MCP image tools.
- Extracted colors are heuristic samples from the pick crop, not authoritative design-system tokens.
- Agents using `npx cherrypick-mcp@1.0.0-beta.2` do not receive the new brief format until the MCP package is republished and clients are updated.

## [1.0.0-beta.2] — 2026-12-21 (MCP package & registry)

Web app and Chrome extension remain at **1.0.0-beta.1**.

### Distribution

- **`cherrypick-mcp@1.0.0-beta.2`** published on npm ([package](https://www.npmjs.com/package/cherrypick-mcp/v/1.0.0-beta.2))
- Listed in the **Official MCP Registry** as [`io.github.tolgahanbora/cherrypick`](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.tolgahanbora%2Fcherrypick/versions/latest)
- Site README, homepage, and [MCP setup guide](https://cherrypick.tolgahanbora.com/guides/mcp-setup/) pin `npx` / client configs to `cherrypick-mcp@1.0.0-beta.2`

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

### Distribution

- **`cherrypick-mcp@1.0.0-beta.1`** published on npm ([package](https://www.npmjs.com/package/cherrypick-mcp))
- GitHub release **v1.0.0-beta.1** (public beta)
- Chrome extension submitted for Web Store review (manual beta ZIP remains available)
- Official product demo: [YouTube](https://www.youtube.com/watch?v=Wcply0JZdU0)

### Known limitations

- Project import: duplicate ID → import as copy or cancel (minimal UI); full E2E not complete.
- HTTPS production → loopback bridge sync may be blocked by browser policies (experimental).
- Comparison alignment UI is partial (scale-focused; no manual X/Y offsets).
- Playwright acceptance run on **Chromium only** in CI/acceptance host.

## Earlier history

See git log for SEO pages, editor v2 (annotations, tokens), and initial board features.