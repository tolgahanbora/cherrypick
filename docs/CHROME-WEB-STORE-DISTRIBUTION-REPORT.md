# Chrome Web Store distribution integration — implementation report

**Date:** 2026-12-21  
**Status:** Ready for review (not committed/deployed by agent unless approved)

## 1. Summary

Site, README, and extension guide now treat **Cherrypick Capture** as publicly available on the Chrome Web Store. A single config source (`config/distribution.json` + `lib/distribution.mjs`) drives the listing URL and extension ID. Primary CTAs use **Add to Chrome** with `rel="noopener noreferrer"` and `target="_blank"`. Manual unpack install remains documented for developers. Umami opt-in analytics tracks store clicks (not confirmed installs), guide views, and manual-install link clicks with whitelisted `source` values only.

## 2. Verified Chrome Web Store URL

| Field | Value |
| --- | --- |
| **Listing URL (canonical)** | https://chromewebstore.google.com/detail/ngjfjfeeigljikffpkfglpfndknmhfni |
| **Extension ID** | `ngjfjfeeigljikffpkfglpfndknmhfni` |
| **HTTP check** | `GET` → **301** (redirect to live listing; public) |

User-provided share link (with UTM) is accepted by `isChromeWebStoreListingUrl()` but canonical copy uses the URL above without query parameters.

## 3. Modified files

| File | Change |
| --- | --- |
| `config/distribution.json` | `chromeWebStore.status: published`, listing URL, `extension` block |
| `lib/distribution.mjs` | **New** — shared URL/ID helpers |
| `lib/analytics.mjs` | Extension events + whitelisted `source` in `data` |
| `js/analytics.mjs` | Store/manual click delegation, `extension_guide_view` |
| `index.html` | CTAs, nav/footer store links, SEO meta, `SoftwareApplication` JSON-LD |
| `guides/browser-extension/index.html` | Full guide restructure |
| `README.md` | Chrome Web Store badge + extension section |
| `partials/site-header.html` / `site-footer.html` | Add to Chrome links |
| `style.css` / `site-pages.css` | `.chrome-cta` styles |
| `icons/chrome-browser.svg` | **New** — Chrome icon for buttons |
| `config/README.md`, `extension/PACKAGING.md` | Published store notes |
| `scripts/validate-routes.mjs` | New static assets |
| `tests/distribution-chrome.test.mjs` | **New** — config/HTML sync |
| `tests/analytics.test.mjs` | Extension event tests |
| `e2e/analytics.spec.mjs`, `e2e/seo.spec.mjs` | `lib/distribution.mjs`; extension guide route |

## 4. CTA locations

| Location | Label | `data-analytics-install-source` |
| --- | --- | --- |
| Homepage `#workflows` extension card | Add to Chrome | `homepage` |
| Homepage site nav | Add to Chrome | `navigation` |
| Homepage footer links | Add to Chrome | `footer` |
| Extension guide (hero + listing link) | Add to Chrome / listing | `extension_guide` |
| `partials/site-header.html` | Add to Chrome | `navigation` |
| `partials/site-footer.html` | Add to Chrome | `footer` |
| README | Badge + text link | (off-site; no analytics) |

Secondary: **Installation guide** → `/guides/browser-extension/`

## 5. README changes

- Official Chrome Web Store badge in badge group.
- Browser extension section: store-first install steps, optional wording, link to guide/privacy, manual install for developers.
- MCP and beta sections unchanged.

## 6. Extension guide changes

- **Recommended:** Chrome Web Store + Add to Chrome CTA + step list.
- **How to use:** Capture region → note → Use capture → confirm import / PNG fallback.
- **Manual installation:** GitHub Releases / clone / Load unpacked (with analytics on manual-install links).
- **Troubleshooting:** Restricted pages, transfer failures, viewport, permissions, MCP not required.
- Removed “submitted for review” / pending copy.

## 7. SEO improvements

- Guide title/description/OG/Twitter updated for “Cherrypick Chrome extension”.
- Homepage meta description mentions optional Chrome extension.
- `SoftwareApplication` JSON-LD with `installUrl` on homepage.
- Sitemap unchanged (guide URL already listed); `e2e/seo.spec.mjs` now includes `/guides/browser-extension/`.

## 8. Analytics events

| Event | When | Payload notes |
| --- | --- | --- |
| `chrome_extension_install_click` | Click `<a>` to verified store URL with `data-analytics-install-source` | `data.source` ∈ `homepage`, `extension_guide`, `feature_page`, `navigation`, `footer` |
| `extension_guide_view` | Opt-in page view on `/guides/browser-extension/` | Route URL only |
| `extension_manual_install_click` | Click link with `data-analytics-manual-install="true"` | `data.source` whitelisted |

Removed: `extension_install_clicked` (replaced). Consent, GPC/DNT, and allowlist unchanged. Clicks are **not** confirmed installs.

## 9. Test results

| Suite | Result |
| --- | --- |
| `node --test tests/*.test.mjs` | **29/29 PASS** |
| `node scripts/validate-routes.mjs` | **PASS** |
| `extension` `node --test test/*.test.js` | **7/7 PASS** |
| `npx playwright test e2e/analytics.spec.mjs e2e/seo.spec.mjs --project=chromium` | **7/7 PASS** |
| Playwright firefox/webkit | **NOT RUN** (browsers not installed locally) |
| Responsive 320–1440px | **NOT RUN** (manual/visual; CSS uses flex-wrap + compact nav breakpoint) |

## 10. Remaining issues

- Historical reports (`DISTRIBUTION-REPORT.md`, `PUBLIC-LAUNCH-REPORT.md`) still mention pre-approval store status — intentionally untouched as snapshots.
- `extension/STORE-LISTING.md` draft header still references old beta draft label (maintainer doc).
- `features/project-workspace` and tool pages do not yet include a dedicated store CTA (`feature_page` source reserved for future use).
- Deploy production site after merge so live HTML matches repo.

---

**Explicit:** No commit, push, deploy, npm publish, or new Web Store submission performed as part of this task.