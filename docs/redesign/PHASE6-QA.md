# Phase 6 — A11y, responsive, QA

**Date:** 2026-12-25

## Playwright (Chromium)

| Suite | Scope |
| --- | --- |
| `e2e/a11y.spec.mjs` | axe: no critical/serious on core routes; WCAG2AA contrast budget on MCP guide |
| `e2e/responsive.spec.mjs` | No horizontal overflow at 360 / 768 / 1280 / 1440 on `/`, projects, compare, MCP guide |
| `e2e/focus.spec.mjs` | Skip links (home, compare); `?` shortcuts dialog |
| Existing editor / projects / compare / SEO / migration / analytics | Unchanged |

`color-contrast` is excluded from default axe smoke (known CWS blue badge exceptions). MCP guide contrast monitored with a small fixed budget.

## Manual / local scripts

```bash
npm run qa:after-shots    # docs/redesign/after/*.png
npm run qa:lighthouse     # .lighthouse/*.json + docs/redesign/lighthouse-local.json
```

## Fixes landed in Phase 6

- Skip links on home and projects (`site-pages.css` focus pattern).
- `#tabs` uses `role="tablist"`; tab buttons use `role="tab"` + `aria-selected`.
- `html`/`body` `overflow-x: clip`; code blocks and app shells constrained.
- Guide sidebar keyboard scroll (`tabindex="0"`); scrollable `pre.code-block` focusable via `guide-toc.mjs`.

## Acceptance bar (brief)

| Item | Status |
| --- | --- |
| axe in CI (Chromium) | **Yes** — extended smoke routes |
| Responsive overflow matrix | **Yes** — Playwright |
| Keyboard skip + shortcuts | **Yes** — Playwright |
| After screenshots | **Script** — `npm run qa:after-shots` |
| Lighthouse ≥95 | **Re-run locally** — `npm run qa:lighthouse` (production scores in `QA-REPORT.md` pre-redesign) |
| CLS &lt; 0.05 | **Not automated** — no layout shift budget in static server CI |

Redesign phases **0–6** are complete pending product sign-off and optional commit/deploy.