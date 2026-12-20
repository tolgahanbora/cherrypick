# Chrome Web Store checklist — v1.0.0-beta.1

**Do not submit until you explicitly authorize.**

## Package

| Item | Location / command |
| --- | --- |
| Release ZIP | `node extension/scripts/build-release-zip.mjs` → `extension/cherrypick-capture.zip` |
| Manifest version | `1.0.0` (MV3; four integers if using nightly) |
| Manifest name | Cherrypick — Visual Reference Capture |

## Automated tests (run before upload)

```sh
node --test extension/test/*.test.js   # 7 tests after URL production case
```

## Manual QA (document results)

| Test | Pass? |
| --- | --- |
| Load unpacked from ZIP contents | |
| Capture region on https://example.com | |
| Cancel selection — no import | |
| Import to https://cherrypick.tolgahanbora.com/ — confirm dialog | |
| Existing board picks preserved | |
| Wrong origin (extension bridge not injected) — no cross-site import | |
| Popup download fallback when Cherrypick tab missing / error | |
| `chrome://` page shows friendly error | |

## Store console

- [ ] Developer account + one-time fee
- [ ] Upload ZIP
- [ ] Listing text from `extension/STORE-LISTING.md`
- [ ] Privacy policy URL: https://cherrypick.tolgahanbora.com/guides/extension-privacy/
- [ ] Screenshots (real captures — not yet in repo)
- [ ] Data use form aligned with privacy policy
- [ ] Single purpose declaration
- [ ] Permission justifications per field

## Distribution scope

- **Unlisted** or **Public** — product decision
- Beta: consider limited testers first

## After approval

- [ ] Replace “pending” copy on site with verified CWS URL
- [ ] GitHub Release: attach `cherrypick-capture.zip` (optional)

## Known limitations

- No Firefox Add-ons build in this checklist (Chrome-focused).
- Extension does not enable MCP or browser IndexedDB access for external tools.