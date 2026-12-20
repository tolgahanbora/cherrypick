# Launch materials (drafts — do not publish yet)

Positioning: **Visual references for AI-assisted development.**

## Product Hunt

**Tagline:** Local-first visual reference boards for AI coding.

**Description:** Cherrypick lets you crop regions from screenshots, add instructions, export PNGs, and connect structured design data to Cursor via MCP — all without uploading images to the cloud. Compare implementations against references with pixel-level diff and review prompts.

**First comment:** Open source (MIT). Live app at cherrypick.tolgahanbora.com. Beta: multi-project workspace + optional local MCP bridge.

## Hacker News — Show HN

**Title:** Show HN: Cherrypick – local visual reference boards with MCP for AI coding

**Body:** I built Cherrypick to combine screenshots, region notes, and design tokens into one board you can paste into AI tools or expose via a read-only MCP server. Everything runs in the browser (IndexedDB). Optional browser extension for localhost capture. Comparison workspace for reference vs implementation review. Feedback welcome on the beta limitations in the README.

## LinkedIn

Cherrypick is a free, open-source workspace for **visual references in AI-assisted development**: pick regions, annotate, extract colors locally, export prompts, and sync project snapshots to MCP when you want agents to read your boards. Try it at cherrypick.tolgahanbora.com — beta release, MIT licensed.

## Reddit (r/webdev or r/cursor)

**Title:** [OSS] Cherrypick – local reference boards + MCP for Cursor (screenshots, tokens, visual diff)

**Body:** Link + short workflow: upload → pick regions → Copy AI prompt → export backup for MCP. Emphasize local-first and that comparison pixel % is not a design score. Ask for testers on migration and bridge sync from HTTPS.

## GitHub release description (when tagging)

See [CHANGELOG.md](CHANGELOG.md) — highlight projects, compare, MCP project tools, local bridge beta.

## Google Search Console checklist

1. Add property `https://cherrypick.tolgahanbora.com/`
2. Verify via DNS or HTML file
3. Submit `sitemap.xml`
4. Inspect `/`, `/projects/`, `/compare/`, key `/tools/*` URLs
5. Monitor Core Web Vitals after deploy
6. Confirm no private data in indexed URLs (only static marketing HTML)