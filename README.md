# 🍒 Cherrypick

**Turn visual references into AI-ready design instructions.**

Crop regions from screenshots, add notes and design tokens, and share one annotated board — locally in your browser, no account.

**Live app:** [cherrypick.tolgahanbora.com](https://cherrypick.tolgahanbora.com/) · **Repo:** [github.com/tolgahanbora/cherrypick](https://github.com/tolgahanbora/cherrypick) · **Beta:** `v1.0.0-beta.1`

[![Watch the 65-second product demo](https://img.youtube.com/vi/Wcply0JZdU0/hqdefault.jpg)](https://www.youtube.com/watch?v=Wcply0JZdU0)

*Or open the [reference board](https://cherrypick.tolgahanbora.com/) and choose **Watch 65-sec demo**.*

![Cherrypick board export](docs/cherrypick-demo.gif)

## Quick start

1. Open the [reference board](https://cherrypick.tolgahanbora.com/).
2. **Start my board** → upload or paste PNG / JPEG / WebP.
3. Drag a rectangle on the image → add a note.
4. **Download PNG** or **Copy AI prompt**.

Optional: [Projects](https://cherrypick.tolgahanbora.com/projects/), [Compare](https://cherrypick.tolgahanbora.com/compare/), [MCP](#ai-agents-mcp), [extension](#browser-extension-region-capture).

> **Release status:** `1.0.0-beta.1` — see [CHANGELOG.md](CHANGELOG.md), [PRODUCTION-READINESS.md](PRODUCTION-READINESS.md).

## Main workflows

| Area | Link | Purpose |
| --- | --- | --- |
| Reference board | `/` | Picks, notes, PNG, AI prompt |
| Projects | `/projects/` | Multiple boards per product |
| Compare | `/compare/` | Reference vs implementation review |
| AI / MCP | [guides](https://cherrypick.tolgahanbora.com/guides/mcp-setup/) | Backups + read-only MCP server |
| Tools & guides | `/tools/*` | SEO docs and tutorials |

## Editor capabilities

- **Capture screen** — `getDisplayMedia` in supported desktop browsers (no extension); one still frame imported as a source.
- **Pick annotations** — arrows, shapes, freehand, highlights, numbered markers, and text on each crop (vector data, non-destructive).
- **Design tokens** — local median-cut palette, measured dimensions, labeled heuristics; copy CSS / JSON from each pick.
- **Copy AI prompt** — optional inclusion of tokens, annotation labels, and crop coordinates.
- **MCP** — `get_pick_annotations`, `get_pick_design_tokens`, `get_board_design_tokens`, `get_annotated_pick_image`; extended `get_design_brief`.

Older `.cherrypick` backups without annotations or tokens still load.

## Multi-project workspace

- **Projects** (`/projects/`) — create, duplicate, archive, export and search projects.
- **Multiple boards** per project — switch active board from the reference editor header.
- **Migration** — existing single-board IndexedDB data becomes **My workspace → Main board** on first load (DB v3).
- **Project export** — `.cherrypick-project` JSON (boards, comparisons, embedded images).
- **Optional local bridge** — `local-bridge/` writes authorized snapshots to disk for MCP `list_projects` (see [Connect to MCP](/guides/connect-cherrypick-to-mcp/)).

Manual `.cherrypick` board export still works and remains compatible with existing MCP tools.

## Visual comparison workflow

1. Collect references on the **reference board** (`/`).
2. Implement with your AI coding tool.
3. Open **Compare** (`/compare/`) and load reference vs implementation screenshots per viewport (mobile, tablet, desktop).
4. Align manually, run **pixel diff** (changed pixel % is not a design score), compare design tokens, add **review regions**.
5. **Copy review prompt** or export `.cherrypick-compare` for MCP (`list_comparisons`, `get_design_review_brief`, `get_comparison_images`, …).

Comparison sessions persist in IndexedDB (per project) separately from board blobs.

**Comparison modes:** side by side, overlay, slider, pixel diff, blink (manual). **Alignment:** uniform scale per side; offset/crop fields exist in the data model but the UI is still minimal — align carefully before diffing.

**Limitations:** changed pixel percentage measures RGB deltas, not design correctness. Cherrypick does not call external vision APIs. Very large images are downsampled for diff (max edge 1200px). Pan/zoom sync is partial in the current UI.

## Testing

```sh
node --test tests/*.test.mjs
cd mcp-server && npm ci && npm run build && npm test
cd local-bridge && npm test
node scripts/validate-routes.mjs
```

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Architecture (short)

- **Web:** static HTML/CSS/JS, IndexedDB v3 (`storage.js`)
- **MCP:** Node 20 stdio server (`mcp-server/`)
- **Bridge:** optional loopback sync (`local-bridge/`)
- **Extension:** MV3, localhost import (`extension/`)

## License

MIT — [LICENSE](LICENSE)

---

## Show exactly what you want to build

You have three designs you like. One has the right typography. Another has a great pricing section. The third gets the colors right.

Cherrypick brings those references together. Select the parts you want, explain what to keep, and share a board that puts your instructions beside the relevant visuals.

Send it to your designer, discuss it with your team, or paste it into ChatGPT, Claude, Cursor, or Codex.

## From screenshots to a design brief

1. **Add your references.** Choose **Start my board** and import PNG, JPEG, or WebP images. You can also drag files into the app or paste images from your clipboard.
2. **Pick the useful parts.** Drag a rectangle around a headline, card, navigation bar, color palette, or any other detail.
3. **Add a clear instruction.** Try “Keep this spacing,” “Use this card layout,” or “Match these colors.”
4. **Share the board.** Choose **Copy board** to paste it into another tool, or **Download PNG** to save it.

Your first import creates a personal workspace. Add more images as your ideas develop.

## Built for visual decisions

- **Combine multiple references.** Bring selected regions from different designs into one board.
- **Keep notes beside the details.** Each pick includes its source name, number, and instruction.
- **Export a single image.** Share a PNG containing both the visual references and your brief.
- **Continue after a refresh.** Your images, picks, notes, and active source are saved in your browser.
- **Make precise selections.** Use pointer selection or enter crop coordinates with the keyboard.
- **Start with a working example.** Explore three original sample layouts and a ready-made board.
- **Start fresh when needed.** Choose **New board** to clear your personal workspace.

## Use it in your workflow

| When you are… | Use Cherrypick to… |
| --- | --- |
| Building with an AI coding tool | Show the exact components and styling you want |
| Briefing a designer | Combine visual references with specific instructions |
| Reviewing design options | Pick the strongest details from each direction |
| Working with a client | Turn scattered screenshots into a focused revision brief |

## AI agents (MCP)

Cherrypick boards can drive **Cursor**, **Claude Code**, **Codex**, and other MCP clients. Agents cannot read your browser IndexedDB directly; export a **`.cherrypick` backup** (personal board → **Export backup**) into a folder on disk, then point the MCP server at that folder.

**Official MCP Registry:** [`io.github.tolgahanbora/cherrypick`](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.tolgahanbora%2Fcherrypick/versions/latest) · [registry.modelcontextprotocol.io](https://registry.modelcontextprotocol.io/) · npm [`cherrypick-mcp@1.0.0-beta.2`](https://www.npmjs.com/package/cherrypick-mcp/v/1.0.0-beta.2)

### 1. Export backups from the web app

1. Open your personal board in Cherrypick.
2. Choose **Export backup** (files stay on your device and may contain private screenshots and notes).
3. Save `.cherrypick` files to a dedicated folder, for example `~/cherrypick-backups`.

### 2. Install the MCP server

Requirements: **Node.js 20+**.

**Recommended** — install from npm (package [`cherrypick-mcp`](https://www.npmjs.com/package/cherrypick-mcp)):

```sh
export CHERRYPICK_BACKUP_DIR="$HOME/cherrypick-backups"
npx -y cherrypick-mcp@1.0.0-beta.2
```

**Alternative** — build from this repo: `cd mcp-server && npm ci && npm run build && node dist/cli.js` (or `npm pack` for a local tarball).

The server is read-only, uses **stdio**, and logs to **stderr** (stdout is reserved for MCP). Missing or invalid `CHERRYPICK_BACKUP_DIR` exits with a setup message.

### 3. Configure your client

**Cursor** — `.cursor/mcp.json` or `~/.cursor/mcp.json` ([docs](https://cursor.com/docs/context/mcp)):

```json
{
  "mcpServers": {
    "cherrypick": {
      "command": "npx",
      "args": ["-y", "cherrypick-mcp@1.0.0-beta.2"],
      "env": {
        "CHERRYPICK_BACKUP_DIR": "/absolute/path/to/cherrypick-backups"
      }
    }
  }
}
```

**Claude Code** ([docs](https://docs.anthropic.com/en/docs/claude-code/mcp)):

```sh
export CHERRYPICK_BACKUP_DIR="$HOME/cherrypick-backups"
claude mcp add cherrypick -- npx -y cherrypick-mcp@1.0.0-beta.2
```

**Codex** — `config.toml` ([docs](https://developers.openai.com/codex/mcp)):

```toml
[mcp_servers.cherrypick]
command = "npx"
args = ["-y", "cherrypick-mcp@1.0.0-beta.2"]

[mcp_servers.cherrypick.env]
CHERRYPICK_BACKUP_DIR = "/absolute/path/to/cherrypick-backups"
```

Full guide: [cherrypick.tolgahanbora.com/guides/mcp-setup/](https://cherrypick.tolgahanbora.com/guides/mcp-setup/). Optional **local bridge sync** is experimental; manual export remains the reliable path.

### 4. MCP tools

| Tool | Purpose |
| --- | --- |
| `list_boards` | List `.cherrypick` files (name, pick count, export date) |
| `get_board` | Sources, ordered picks, notes, normalized crop rectangles |
| `get_pick` | One pick’s metadata and note |
| `get_pick_image` | Cropped PNG for that pick (not the full source screenshot) |
| `get_design_brief` | Markdown brief from pick order and notes |
| `search_picks` | Search source names and notes |
| `get_pick_annotations` | Structured vector annotations for a pick |
| `get_pick_design_tokens` | Stored tokens from backup (or `unavailable`) |
| `get_board_design_tokens` | Aggregated palette across picks |
| `get_annotated_pick_image` | Cropped PNG with annotations rendered |
| `list_comparisons` | List `.cherrypick-compare` comparison exports |
| `get_comparison` | Session metadata and viewport pairs |
| `list_review_regions` | Review regions for a comparison |
| `get_review_region` | Notes, crops, priority, status |
| `get_comparison_images` | Reference / implementation PNGs for a viewport |
| `get_visual_diff` | Stored diff stats from the export (not a design score) |
| `get_design_review_brief` | Markdown brief for implementation review |
| `get_responsive_review` | Grouped notes by mobile / tablet / desktop |

Place comparison backups in the same `CHERRYPICK_BACKUP_DIR` folder as board files.

### Project snapshot tools (local bridge or `.cherrypick-project` export)

| Tool | Purpose |
| --- | --- |
| `list_projects` | Snapshot files on disk |
| `get_project` | Metadata and board list |
| `list_project_boards` | Boards in a snapshot |
| `get_project_board` | Pick metadata for one board |
| `get_project_design_brief` | Markdown brief from snapshot board |
| `list_project_comparisons` | Comparisons included in snapshot |
| `get_project_review` | Combined comparison review markdown |
| `get_project_sync_status` | Revision / last bridge receive time (not live browser) |

### Local bridge (optional)

```sh
export CHERRYPICK_SNAPSHOT_DIR=~/cherrypick-backups
cd local-bridge
npm start
```

Pair from **Local MCP sync** in the web app. Sync is **one-way** (browser → disk), **opt-in per project**, and uses a **session pairing secret** by default.

### 5. Example agent prompt

> Cherrypick panolarımı listele. `landing.cherrypick` içindeki ilk üç pick’i ve görsellerini incele. Notları kullanarak mevcut projede responsive bir sayfa geliştir.

### 6. Copy AI prompt (web app)

On a personal board with picks, use **Copy AI prompt** to copy a Markdown brief to the clipboard. **Images are not included** in that text; use **Copy board**, **Download PNG**, **Export backup**, or MCP `get_pick_image` for visuals.

### Troubleshooting

- **`CHERRYPICK_BACKUP_DIR` is not set** — export the env var in your MCP config `env` block.
- **Board not found** — pass the filename only (e.g. `landing.cherrypick`), not a full path.
- **Invalid backup** — re-export from Cherrypick; the server validates format version `cherrypick: 1`.
- **No tools in Cursor** — restart the IDE and check MCP logs (*Command Palette → MCP*).

## Browser extension (region capture)

Capture a visible region from any normal website and send it to your Cherrypick board (Chrome / Edge, Manifest V3).

### Install (Chrome)

1. Run Cherrypick locally (see below) or use your hosted URL — default `http://127.0.0.1:4173/`.
2. Open `chrome://extensions`.
3. Enable **Developer mode**.
4. Choose **Load unpacked** and select the `extension/` folder in this repo.
5. Pin **Cherrypick Capture** from the toolbar menu.

### Install (Edge)

1. Open `edge://extensions`.
2. Enable **Developer mode**.
3. **Load unpacked** → select the `extension/` folder.

### Use

1. Open a normal HTTPS/HTTP page (not `chrome://` or the extension gallery).
2. Click the Cherrypick extension → **Capture region**.
3. Drag a rectangle, add an optional note, choose **Use capture**.
4. If Cherrypick is open on `localhost` / `127.0.0.1`, confirm the import dialog. Otherwise a new Cherrypick tab opens.
5. If transfer fails, reopen the popup for **Download PNG fallback**.

### Permissions

| Permission | Why |
| --- | --- |
| `activeTab` | Capture only the tab you invoke the extension on |
| `scripting` | Inject the selection overlay after you click Capture |
| `storage` | Remember last status and optional settings |
| `tabs` | Find or open your Cherrypick tab for import |
| `http://localhost/*`, `http://127.0.0.1/*` | Talk to the Cherrypick web app bridge only |

No broad `<all_urls>` access. No background capture without your click. Images are not sent to third-party servers.

### Extension development

```sh
cd extension
npm install pngjs   # only to regenerate icons
node scripts/write-icons.mjs
node --test test/*.test.js
```

After code changes, click **Reload** on `chrome://extensions`.

### Known limitations

- Captures the **visible viewport** only (not full-page scroll).
- Restricted pages (browser settings, Web Store, PDF viewer quirks) may fail with an error.
- Cherrypick must be served over `http://localhost` or `http://127.0.0.1` for one-click import (`file://` is not supported by the bridge).
- Host must match the port you use (default **4173**). Set `cherrypickBaseUrl` in extension sync storage via devtools if needed.
- MCP and `.cherrypick` backups are unchanged — export backups after adding web captures if agents need them.

See `extension/PACKAGING.md` for zip packaging.

## Run locally

Clone the repository and start a local server:

```sh
git clone https://github.com/tolgahanbora/cherrypick.git
cd cherrypick
python3 -m http.server 4173 --bind 127.0.0.1
```

Open **http://localhost:4173**.

Cherrypick uses HTML, CSS, and JavaScript. Use a local HTTP server (not `file://`) so root-absolute assets and nested routes work reliably.

### Site pages (SEO)

Static directory routes share `/style.css`, `/site-pages.css`, and `/js/site-nav.js`. The editor remains at `/` (`index.html`).

| URL | Purpose |
| --- | --- |
| `/` | Reference board editor |
| `/tools/screenshot-annotator/` | Screenshot region selection tool page |
| `/tools/visual-design-brief/` | Visual design brief tool page |
| `/tools/ai-design-prompt/` | Copy AI prompt tool page |
| `/guides/visual-references-for-cursor/` | Cursor workflow guide |
| `/guides/mcp-setup/` | MCP installation guide |

Also at the site root: `robots.txt`, `sitemap.xml`, `404.html`.

Hosting must serve `index.html` for directory paths (e.g. `tools/screenshot-annotator/index.html` → `/tools/screenshot-annotator/`). Most static hosts (Netlify, Cloudflare Pages, nginx `try_files`, GitHub Pages with folders) do this by default.

### Post-deployment checklist

1. Open each canonical URL on production and hard-refresh (including nested tool/guide paths).
2. Confirm `https://cherrypick.tolgahanbora.com/robots.txt` and `…/sitemap.xml`.
3. Verify unique `<title>` and meta description per route; canonical matches sitemap.
4. In Google Search Console (if configured), submit the sitemap and inspect the homepage + one tool URL.
5. Smoke-test the editor: import, paste, picks, PNG export, Copy AI prompt, backup export — unchanged from pre-SEO release.

## Your workspace stays in your browser

Image processing and PNG export happen locally. Your personal board is stored in IndexedDB and belongs to the browser profile and site address you use.

Clearing browser data can remove the saved workspace. If storage is unavailable or full, Cherrypick shows a status message. You can continue working in the current tab and download your board.

PNG export works offline once the app is loaded. If your browser blocks clipboard access, use **Download PNG**.

## Open source

Cherrypick is free and open source under the MIT License. The code lives on GitHub:

**[github.com/tolgahanbora/cherrypick](https://github.com/tolgahanbora/cherrypick)**

If the app helps your workflow, **[star the repository](https://github.com/tolgahanbora/cherrypick)**. It is the easiest way to bookmark the project and see updates in your GitHub feed when something ships.

## Contributing

Contributions are welcome. For larger changes, open an issue first so we can discuss the approach.

Useful contributions include bug reports with reproduction steps, browser compatibility fixes, accessibility improvements, and clearer board exports.

## License

Cherrypick is available under the [MIT License](LICENSE).

Built by [Tolgahan Bora](https://tolgahanbora.com) · [LinkedIn](https://www.linkedin.com/in/tolgahan-bora) · [tolgahanbora@outlook.com](mailto:tolgahanbora@outlook.com)
