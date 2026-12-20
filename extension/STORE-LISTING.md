# Chrome Web Store listing (draft — not submitted)

## Name

Cherrypick Capture

## Short description

Capture a page region and send it to your local Cherrypick reference board.

## Full description

Cherrypick Capture lets you select a rectangle on any normal web page and import it into Cherrypick — a free, local-first visual reference workspace.

**What it does**
- User-initiated region capture only
- Optional note before import
- Sends PNG to Cherrypick running on localhost

**What it does not do**
- No background monitoring of browsing
- No third-party image upload
- No broad `<all_urls>` access

## Permissions

| Permission | Purpose |
| --- | --- |
| `activeTab` | Capture the tab you activated |
| `scripting` | Show selection overlay after you click Capture |
| `storage` | Remember last status |
| `tabs` | Find or open your Cherrypick tab |
| `localhost` / `127.0.0.1` | Import bridge to the Cherrypick web app |

## Privacy

Images stay on your device. See repository `extension/PACKAGING.md`.

## Distribution ZIP

Build with `node extension/scripts/build-release-zip.mjs` (excludes dev-only files).