# Chrome Web Store listing — Cherrypick Capture (published)

## Extension name

**Cherrypick — Visual Reference Capture**

## Short description (132 chars max)

Capture website details and send them to Cherrypick for visual design briefs and AI coding workflows.

## Full description

Cherrypick helps designers and developers collect **visual references** for implementation work and AI-assisted coding.

**With this extension you can:**
- Capture a **rectangle** from the current browser tab (user-initiated only).
- Add an optional note before import.
- Send the PNG to your **Cherrypick reference board** at [cherrypick.tolgahanbora.com](https://cherrypick.tolgahanbora.com/) (or local dev).
- Confirm import in Cherrypick — your existing board sources and picks are **not** replaced.

**Single purpose:** Import user-selected screen regions into the Cherrypick web app for annotation and design brief workflows.

**What this extension does not do:**
- No always-on recording or background page monitoring.
- No access to every website without your explicit capture action.
- No upload to a proprietary backend separate from the Cherrypick web app you open.
- No remote code — MV3 bundled scripts only.

**Related product:** Cherrypick web app (free, local-first IndexedDB). Optional MCP server reads **exported** backup files on your machine — not installed by this extension.

## Category

Productivity

## Language

English

## URLs

| Field | Value |
| --- | --- |
| Homepage | https://cherrypick.tolgahanbora.com/ |
| Privacy policy | https://cherrypick.tolgahanbora.com/guides/extension-privacy/ |
| Support | https://github.com/tolgahanbora/cherrypick/issues |

## Permission justifications (Chrome review)

| Permission | Justification |
| --- | --- |
| `activeTab` | Access the active tab only after the user clicks Capture to take a visible-tab screenshot and show the selection overlay. |
| `scripting` | Inject the one-time region-selection UI (CSS + script) on the active tab. |
| `tabs` | Locate an open Cherrypick board tab or open one for import. |
| `storage` | Store short session status and optional Cherrypick base URL (`chrome.storage.sync`). |
| `https://cherrypick.tolgahanbora.com/*` | Content-script bridge so the web app can receive imports on the official site. |
| `http://localhost/*`, `http://127.0.0.1/*` | Same bridge for local development of Cherrypick. |

No `debugger`, `webRequest`, `cookies`, or `<all_urls>`.

## Privacy / data use (store form)

- **Personally identifiable information:** None collected by the extension vendor beyond what the user types as an optional note (stays in user's Cherrypick board).
- **Health / financial / authentication:** None.
- **Personal communications:** None.
- **Location:** None.
- **Web history:** No browsing history database; only the active tab URL (query/hash stripped) at capture time.
- **User activity:** Capture events are user-initiated only.

Certification: See hosted [privacy policy](https://cherrypick.tolgahanbora.com/guides/extension-privacy/).

## Icons (included in ZIP)

- 16×16, 48×48, 128×128 PNG in `icons/`

## Screenshots (required — capture before submit)

Capture from a **real** unpacked extension build. Suggested frames (1280×800 or store-required sizes):

1. Popup: “Capture region” + status text.
2. Page with selection overlay (rectangle drag).
3. Cherrypick confirm dialog for import.
4. Board after import with new source visible.

Store under `extension/store-assets/screenshots/` (not in release ZIP) when ready.

## Promotional tile / marquee

Optional; use brand cherries + “Visual references for AI coding” on neutral background.

## Release notes (1.0.1)

- High-contrast extension icons (readable on Chrome’s extensions page and toolbar).
- `action.default_icon` for consistent toolbar branding.

## Release notes (1.0.0)

- First public beta: region capture, import to cherrypick.tolgahanbora.com, confirm-before-import, PNG download fallback.

## Distribution package

```sh
node extension/scripts/build-release-zip.mjs
```

Artifact: `extension/cherrypick-capture.zip` (manifest, worker, popup, bridge, capture UI, lib, icons only).

## Pre-submit checklist

See [CHROME-WEB-STORE-CHECKLIST.md](../CHROME-WEB-STORE-CHECKLIST.md) at repo root.