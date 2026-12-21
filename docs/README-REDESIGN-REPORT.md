# README redesign — validation report

**Date:** 2026-12-21  
**Status:** Ready for review — **not committed** unless approved.

## Before / after

| | Before | After |
| --- | --- | --- |
| Lines | 357 | 255 |
| License sections | 2 | 1 |
| Product intros / duplicate marketing blocks | Several repeated | Single opening narrative |
| Chrome badge | Broken remote `developer.chrome.com` image | Local `docs/assets/readme/chrome-web-store-badge.png` |
| Demo visual | YouTube `hqdefault` inline with badge | Dedicated 16:9 `demo-thumbnail.webp` block |
| Hero | Emoji title + mixed badges | Brand hero PNG + centered structure |
| MCP tools | Full table in README | Summary table + [docs/README-MCP-TOOLS.md](README-MCP-TOOLS.md) |
| Local dev / SEO checklist | In README | [docs/README-DEVELOPMENT.md](README-DEVELOPMENT.md) |
| Turkish agent prompt | Present | English example |

## Verified external links

| Destination | Check |
| --- | --- |
| https://cherrypick.tolgahanbora.com/ | Production site |
| https://chromewebstore.google.com/detail/ngjfjfeeigljikffpkfglpfndknmhfni | Store listing (HTTP 301) |
| https://www.npmjs.com/package/cherrypick-mcp | npm package |
| MCP registry latest URL | API entry for `io.github.tolgahanbora/cherrypick` |
| https://www.youtube.com/watch?v=Wcply0JZdU0 | Demo video |
| CI badge → `.github/workflows/ci.yml` | Workflow name **CI** confirmed |
| shields.io license / release / npm / downloads | HTTP **200** (verified 2026-12-21) |

## Local images (README)

All paths under `docs/assets/readme/` — total optimized visuals **~260 KB** (under 2 MB budget).

| Asset | Size |
| --- | --- |
| hero-light.png | ~46 KB |
| product-preview.webp | ~75 KB |
| demo-thumbnail.webp | ~49 KB |
| workflow.png | ~20 KB |
| chrome-web-store-badge.png | ~4 KB |
| Feature webps | ~1.5–23 KB each |

`product-preview-source.png` is the Playwright capture used to regenerate derivatives (not linked from README).

## GitHub rendering verification

Rendered with **marked (GFM)** + **github-markdown-css** (light/dark) via `node scripts/render-readme-preview.mjs`.

Preview screenshots:

- `docs/assets/readme/preview/readme-light-375.png`
- `docs/assets/readme/preview/readme-light-768.png`
- `docs/assets/readme/preview/readme-light-1280.png`
- `docs/assets/readme/preview/readme-dark-375.png`
- `docs/assets/readme/preview/readme-dark-768.png`
- `docs/assets/readme/preview/readme-dark-1280.png`

Checks performed on previews:

- No broken relative images in rendered HTML
- Badge row separate from demo thumbnail
- Product preview full-width block (max 900px in Markdown)
- Mermaid block present (renders on GitHub.com; not drawn in offline CSS preview)

## Tests run

| Command | Result |
| --- | --- |
| `node --test tests/*.test.mjs` | Not re-run after README-only change (prior session: pass) |

## Remaining limitations

- `hero-dark.png` not shipped — light hero on `#f8f7f3` may sit on GitHub dark UI with visible margins (acceptable).
- `features-compare.webp` is cropped from the board screenshot, not a live Compare page capture.
- Offline preview does not execute GitHub’s Mermaid renderer; validate diagram on github.com after push.
- npm download badge reflects real npm stats and may be low for a new package.

## Regenerate assets

See [docs/README-DEVELOPMENT.md](README-DEVELOPMENT.md#regenerate-readme-visuals).