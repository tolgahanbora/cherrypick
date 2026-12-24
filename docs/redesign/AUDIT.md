# Cherrypick UI/UX redesign — Phase 0 audit

Generated: 2026-12-25. No product code was changed for this document; baseline screenshots live in `docs/redesign/before/`.

## Executive summary

Cherrypick is a **static site** (HTML + `style.css` / `site-pages.css` + vanilla JS). Visual identity is a **warm cream canvas** (`#f8f7f3`) with **cherry-red selection chrome** (`#ac243d`, `#aa423b`) and system-ui typography at **15px**. There is **no design-token layer** (`tokens.css` does not exist yet). Growth CTAs (Product Hunt badge, “Add to Chrome”, plain “GitHub” text) are **repeated in the header on every page**; there is **no live star count**, **no moment-of-value ask after export**, and **no dedicated open-source footer band**. The home board loads a **demo workspace by default** (`examples.js`); personal boards use IndexedDB (`storage.js`). Layout partials exist under `partials/` but **`index.html` duplicates header/footer inline** (same content as partials today; `changelog/` footer includes Changelog link that `partials/site-footer.html` omits).

---

## Page inventory

| Type | URL | Notes |
|------|-----|--------|
| Home / board | `/` | `#editor` hero, `.layout` workspace, `#workflows` setup, explore sections in left column |
| Projects | `/projects/` | `projects.css`, dynamic `article.project-card` |
| Compare | `/compare/` | `compare.css`, viewport tabs, slider diff |
| Tools | `/tools/*` (8) | Marketing + `doc-main` sections; 4 “board” tools + palette/token + 3 compare tools |
| Guides | `/guides/*` (6) | `guide-main`, inline `guide-toc`, no sidebar |
| Changelog | `/changelog/` | `changelog-main`, not in partial footer |
| 404 | `/404.html` | Same header pattern |
| Feature landing | `/features/project-workspace/` | Extra marketing page |

Brief mentions “4 guides”; the site nav manifest lists **6 guide routes** (`config/site-nav.json`).

---

## Distinctive identity (keep unless brief overrides)

- **Brand mark**: `🍒` emoji in `.brand .cherries` (not Lucide yet).
- **H1 accent**: `Reference board<span>.</span>` — period uses cherry tone in CSS.
- **Selection rectangles**: 2px `#ac243d` border, light fill; export PNG uses same palette.
- **Ignore regions**: neutral hatch on stage (`radial-gradient` dots), not a second accent.
- **“Local-first” cue**: `.local` label + green status dot (`#658258`) in picks header.
- **Density**: Editor uses full-width `.layout` grid; marketing blocks (`#workflows`, explore) sit **below the canvas** in the left column on desktop — workspace is not a three-panel shell yet.
- **Modals**: Custom `.modal` + `hidden` + `js/modal.js`, not `<dialog>` (except future redesign).

---

## CSS architecture

| File | Role |
|------|------|
| `style.css` | Global reset, header/toolbar, board workspace, picks, stage, tour, modals, workflows |
| `site-pages.css` | Site header/nav drawer, doc/tool landings, `.chrome-cta`, `.promo-badges`, `.doc-callout` |
| `projects/projects.css` | Projects grid, `cp-btn-*` |
| `compare.css` | Compare UI |

### De facto “tokens” (hard-coded hex, no CSS variables)

| Role | Typical values |
|------|----------------|
| Page background | `#f8f7f3` |
| Text | `#20211e`, muted `#42433d`–`#7a7a72` |
| Surfaces | `#fffefb`, `#f3f2ec`, borders `#dcdcd4` / `#e4e2db` |
| Primary actions (dark) | `#23261f`, hover `#383c31` |
| Cherry / danger accent | `#ac243d`, `#aa423b`, `#b42d3a`, focus `#6d453a` |
| Chrome Web Store CTA | `#1a73e8` (Google blue — diverges from cherry-only brief) |
| Success / local dot | `#658258` |

**Typography**: `15px/1.45` system stack (`-apple-system`, …). **Spacing**: ad hoc (8–24px). **Radii**: often 6–8px. **Motion**: some transitions; `prefers-reduced-motion` honored in `onboarding.js` and CSS.

**Theme**: Light only; `meta theme-color` `#f8f7f3`. No dark mode or toggle.

---

## Component inventory

| Component | Location | Implementation |
|-----------|----------|----------------|
| Site header | `partials/site-header.html` (inlined on `/`) | `.site-header`, hamburger `#site-nav`, dropdowns `data-nav-dropdown` / `data-nav-trigger` / `data-nav-panel` |
| Footer | `partials/site-footer.html` | Flat link row + author line; no column layout |
| Primary upload CTA | `#files` + `.upload` | Label “Start my board” / `#upload-label` |
| Secondary capture | `#capture-screen` | Opens `#capture-dialog` |
| Demo link | `#watch-demo` | `#demo-video-dialog` |
| Stage mode | `#stage-mode-reference` / `#stage-mode-ignore` | Two buttons, not segmented control with helper copy |
| Info tooltips | `.info-btn` + `.info-panel` + `data-info` | Letter “i”, toggled in app |
| Picks list | `#picks .pick` | Dynamic: `.instruction-use`, `.instruction-avoid`, `.instruction-note`, reorder handles |
| Export actions | `#copy-ai-prompt`, `#copy`, `#save` | AI block hidden until personal board |
| Backup | `#export-backup`, `#import-backup` | Hidden until personal |
| Workflows setup | `#workflows` `.workflow-grid` | 3 cards; MCP version **hardcoded** in HTML |
| Explore grids | `.explore-section` | Tools + guides teasers |
| Chrome CTA | `.chrome-cta`, `.chrome-cta--compact` | Header, workflows, guides promo, footer |
| Product Hunt | `.product-hunt-badge`, `.nav-ph-badge` | Static SVG in nav on **~21 HTML pages** |
| Tour | `#tour-root`, `#tour-card` | `onboarding.js`, `cherrypick-onboarding-v1` |
| MCP sync | `#mcp-sync-dialog` | Modal, not dialog element; opened via `#mcp-sync-open` |
| Token dialog | `#token-dialog` | Design tokens per pick |
| Annotation editor | `#annotation-editor` | Canvas overlay |
| Doc callout | `.doc-callout` | Guides/tools |
| Guide TOC | `.guide-toc` | Single column above content; **no** left sidebar / scrollspy |
| Analytics prefs | Injected `details.analytics-preferences` | `js/analytics.mjs` |

---

## CTA & growth placement (current)

### GitHub

| Placement | Label / form | Pages |
|-----------|--------------|--------|
| Nav | Text link “GitHub” (`.nav-gh`) | All synced headers |
| Home workflows lead | Inline link to repo | `/` |
| Home support line | “Star it on GitHub” | `/` only |
| Changelog | Star CTA in body | `/changelog/` |

**Not present**: live `stargazers_count`, width-reserved count, `STAR_COUNT_MIN`, header “Star” button, footer open-source band, post-export card, guide end line.

### Product Hunt

| Placement | Pages |
|-----------|--------|
| Nav badge image (`.nav-ph-badge`) | Essentially every page with site header (~21 files) |
| Hero proof row with MIT copy | **Missing** on home |

**Not present**: single hero badge rule; dedicated “Upvote” control; moment-of-value card.

### Chrome Web Store

| Placement | `data-analytics-install-source` | Approx. per page |
|-----------|-----------------------------------|------------------|
| Header nav | `navigation` | 1× |
| Footer | `footer` | 1× |
| Home `#workflows` card | `homepage` | 1× |
| Home guides promo (`promo-badges`) | `homepage` | 1× (badge image) |
| Extension guide body | various | Extra on that guide |

Brief target: **≤2 CWS links per page**, **remove from header**.

### Primary product CTAs (home)

| CTA | Selector / control | Priority today |
|-----|-------------------|----------------|
| Start my board | `#files` / `.upload` | Primary (dark upload) |
| Capture screen | `#capture-screen` | Secondary |
| Watch demo | `#watch-demo` | Tertiary text-style |
| How it works | `a[href="/#how-it-works"]` | **Broken** — no `#how-it-works` id (app.js scrolls then rewrites hash to `#editor`) |

### Nav structure

- Desktop: **same** hamburger “Menu” as mobile (`site-pages.css` — nav not persistently visible at 1024px).
- Extra nav link: `/#workflows` “Extension & MCP”.
- Tools/Guides: dropdown panels with many links (matches `site-nav.json`).

---

## Analytics & third-party requests

- **Umami** (opt-in): `lib/analytics.mjs` → `https://gateway.umami.is/api/send`; consent `cherrypick-analytics-consent-v1`; events allowlisted (`github_clicked`, `chrome_extension_install_click`, `ai_prompt_copied`, `png_exported`, etc.).
- **No CSP meta** in HTML — `fetch('https://api.github.com/repos/...')` for star count is not blocked by page policy today; **privacy copy does not yet disclose GitHub API** (extension privacy page covers extension only).
- Install clicks: `data-analytics-install-source` must stay on allowed values for Umami.

---

## Distribution single sources

| Data | Canonical file | Used in UI today |
|------|----------------|------------------|
| MCP npm version / npx | `config/distribution.json` → `lib/distribution.mjs` | **Partially** — hardcoded in `index.html` `#workflows`, many guides |
| Product Hunt URLs | `distribution.json` `productHunt` | Nav uses static SVG path, not embed URL from config |
| CWS URL | `distribution.json` | Consistent ID across site |

---

## Home workspace behavior

- `body.booting` + `html.js` hides `main` until app ready.
- Default **demo board** (`boardMode = "demo"` in `app.js`) with `examples.js` SVG samples.
- `#demo-banner` when demo; personal board shows backup + AI prompt blocks.
- `#workspace-bar` when project storage active (migration / projects).
- **No** early `html` class to skip hero for returning users (brief Phase 3).
- **No** “Try with a sample screenshot” button above fold (samples load automatically in demo).
- Export bar: aside bottom — `#copy-ai-prompt` inside hidden block; `#copy` / `#save` always visible in demo.

### Stage modes (exact meaning from code/UI)

- **Reference**: Drag on image to create picks (`#stage-hint`: “Drag across the image to pick a region.”).
- **Ignore**: Mark regions on the **active source** that apply to every reference; AI should not copy (`#exclusions-block`, hint mentions nav/footers/chrome).

---

## Guides (docs) gaps vs brief

- Layout: single column; TOC is `.guide-toc` at top, not 1100px sidebar + sticky scrollspy.
- **mcp-setup TOC mismatches**:
  - TOC “Export backups” → heading “Backup export workflow”
  - TOC “Install & build” → heading “Installation (recommended)”
  - Section `#registry` (“Official MCP Registry”) **missing from TOC**
- No summary box (time + requirements) at top.
- No prev/next, no “Edit on GitHub” footer pattern consistently.
- Client tabs (Cursor / Claude / Codex) exist as sections, not shared tab component with memory.

---

## Layout sync

- `scripts/sync-site-layout.mjs` replaces first `<header class="site-header">` and footer in all `index.html` files + `404.html`.
- After redesign: edit **partials** then run sync; **`index.html` must stay in sync** or sync will overwrite custom home header unless workflow changes.

---

## Test-dependent selectors (do not break without updating tests)

### E2E (`e2e/`)

**IDs**: `#files`, `#manual`, `#coords`, `#picks`, `#stage-mode-ignore`, `#stage-hint`, `#exclusions-block`, `#copy-ai-prompt`, `#save`, `#copy`, `#status`, `#undo-toast`, `#undo-remove`, `#ai-include-tokens`, `#token-dialog`, `#token-dialog-close`, `#export-backup`, `#import-backup`, `#workspace-bar`, `#watch-demo`, `#demo-video-dialog`, `.demo-video-thumb`, `#source`, `#new-project`, `#slider-position`, `#effective-res`, `#diff-stats`, `#copy-review-prompt`, `#ref-file`, `#impl-file`.

**Classes / structure**: `#picks .pick`, `textarea.instruction-use|avoid|note`, `.instruction-use` (alias), `details.compare-advanced summary`, `article.project-card`.

**Roles / names**: `Add pick`, `Remove`, `Extract design tokens`, `Up`, `Slider`, `Compute pixel diff`, `Add review region`, `Tablet`, `Open board`, `E2E Project`, `Share optional usage analytics`, `Analytics preferences`.

**Coords form**: `input[name="X|Y|Width|Height"]`.

### Unit / web tests (`tests/`)

- Puppeteer-style: `#files`, `#manual`, `#copy-ai-prompt`, `#ai-objective`, clipboard prompt content checks.

### JS hooks (representative)

- Nav: `data-nav-toggle`, `data-site-nav`, `data-nav-dropdown`, `data-nav-trigger`, `data-nav-panel`, `data-nav-route`.
- Info panels: `data-info`.
- Picks: `data-pick-id`, `data-pick-field`, classes `pick`, `picktop`, `pickbody`, `instruction-*`.
- MCP sync: `#mcp-sync-*`, `data-state` on `#mcp-sync-panel`.
- Onboarding: `#tour-*`, `cherrypick-onboarding-v1`.
- Storage: `cherrypick-board-stash`, `cherrypick-ai-objective`, project keys in `storage.js` (schema out of scope).

---

## Baseline screenshots

Captured with `node scripts/capture-redesign-before.mjs` (Playwright, full-page):

| Page | Files |
|------|--------|
| Home | `home-{375,768,1280,1440}.png` |
| Projects | `projects-*.png` |
| Compare | `compare-*.png` |
| Tool (Screenshot Annotator) | `tool-screenshot-annotator-*.png` |
| Guide (MCP setup) | `guide-mcp-setup-*.png` |
| Changelog | `changelog-*.png` |

Home captures use onboarding skipped; demo board visible after boot.

---

## Known issues (pre-redesign)

1. `/#how-it-works` nav link has no target section id.
2. Product Hunt badge duplicated in nav on every page (brief: once in hero proof row).
3. Header crowded: CWS + PH + GitHub + Menu at all breakpoints.
4. MCP version duplicated in HTML vs `config/distribution.json`.
5. Footer lacks Contributing / Issues / License links (changelog partially fills gap).
6. No dark theme; Chrome CTA blue conflicts with cherry-only accent rule.
7. `index.html` footer includes `/changelog/` link; partial footer does not — sync drift.

---

## Proposed phase plan (1–6)

### Phase 1 — Tokens, base, fonts, shared components

- Add `tokens.css` (light/dark CSS variables), self-host Geist + Geist Mono in `/fonts`, preload UI font.
- Refactor `style.css` / `site-pages.css` to consume tokens incrementally; introduce shared classes: button variants, input, segmented control, tabs, tooltip/popover, toast, `<dialog>`, callout, code block.
- Theme toggle + `localStorage`; respect `prefers-color-scheme` default.
- **Tests**: full unit + Playwright after changes.

### Phase 2 — Header, footer, growth layer

- Sticky header: desktop nav visible ≥1024px; mobile drawer unchanged behavior.
- Star + Upvote buttons with GitHub API count (6h cache, `STAR_COUNT_MIN = 50`), theme toggle; remove CWS from header.
- Hero proof row (MIT + single PH badge); footer open-source band; Umami events for new CTAs if allowlisted.
- Moment-of-value card after first successful export (`ai_prompt_copied` / PNG), 30-day + dismiss rules.
- Run `sync-site-layout.mjs`; align partials and `index.html`.

### Phase 3 — Home & workspace

- First-visit compact hero + drop zone + sample screenshot CTA; returning-user `html` class early to skip hero flash.
- Three-panel workspace at ≥1280px; tablet/mobile drawers per brief.
- Segmented Reference/Ignore with explanations; export bar hierarchy; rename/copy clarity; empty states; `?` shortcuts dialog; MCP sync → `<dialog>` + status chip.

### Phase 4 — Setup & guides

- Reframe `#workflows` as “Use it your way”; MCP card tabs + shared version from `distribution.json` loader.
- Guides layout: sidebar + scrollspy TOC; fix mcp-setup TOC labels; summary boxes, accordions, prev/next.

### Phase 5 — Tools, Projects, Compare

- Apply header/footer/tokens; empty states; no experimental layouts.

### Phase 6 — A11y, performance, QA

- `@axe-core/playwright` assertions in e2e; Lighthouse targets; `docs/redesign/after/` screenshots; CLS/focus/contrast pass.

**Status (2026-12-25):** See `docs/redesign/PHASE6-QA.md`. Extended axe + responsive + focus e2e; `npm run qa:after-shots` / `npm run qa:lighthouse`.

---

## Phase 0 deliverables checklist

- [x] This audit (`docs/redesign/AUDIT.md`)
- [x] Before screenshots (`docs/redesign/before/`)
- [x] Cursor rule (`.cursor/rules/design.mdc`)
- [x] Phase plan (above)

**Stop here until product owner approves Phase 1.**