<p align="center">
  <img src="docs/assets/readme/hero-light.png" alt="Cherrypick — Visual context for AI coding" width="800" />
</p>

<h1 align="center">Cherrypick</h1>

<p align="center">
  
  Cherrypick turns screenshots and visual references into structured design context for AI coding agents.
  Select the parts of a design you want, annotate them, extract design tokens, compare implementations, and connect reference boards to coding agents through MCP.
</p>

<p align="center">
  <strong>Free</strong> · <strong>open source</strong> · <strong>local-first</strong> · <strong>no account</strong> for the core web app
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/tolgahanbora/cherrypick?style=flat-square" alt="MIT License" /></a>
  <a href="https://github.com/tolgahanbora/cherrypick/releases"><img src="https://img.shields.io/github/v/release/tolgahanbora/cherrypick?include_prereleases&amp;label=release&amp;style=flat-square" alt="GitHub release" /></a>
  <a href="https://github.com/tolgahanbora/cherrypick/actions/workflows/ci.yml"><img src="https://github.com/tolgahanbora/cherrypick/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://www.npmjs.com/package/cherrypick-mcp"><img src="https://img.shields.io/npm/v/cherrypick-mcp?label=mcp&amp;style=flat-square" alt="npm cherrypick-mcp version" /></a>
  <a href="https://www.npmjs.com/package/cherrypick-mcp"><img src="https://img.shields.io/npm/dm/cherrypick-mcp?style=flat-square" alt="npm weekly downloads" /></a>
  <a href="https://mcpservers.org/servers/tolgahanbora/cherrypick"><img src="https://mcpservers.org/badge.svg" alt="Listed on mcpservers.org" /></a>
</p>

<p align="center">
  <a href="https://cherrypick.tolgahanbora.com/">Open Web App</a>
  ·
  <a href="https://chromewebstore.google.com/detail/ngjfjfeeigljikffpkfglpfndknmhfni">Add to Chrome</a>
  ·
  <a href="https://cherrypick.tolgahanbora.com/guides/mcp-setup/">MCP Setup</a>
  ·
  <a href="https://www.youtube.com/watch?v=Wcply0JZdU0">Watch Demo</a>
  ·
  <a href="#documentation">Documentation</a>
</p>

<p align="center">
  <a href="https://chromewebstore.google.com/detail/ngjfjfeeigljikffpkfglpfndknmhfni">
    <img src="docs/assets/readme/chrome-web-store-badge.png" alt="Get Cherrypick Capture on the Chrome Web Store" height="48" />
  </a>
  &nbsp;&nbsp;
  <a href="https://www.producthunt.com/products/cherrypick-2?embed=true&amp;utm_source=badge-featured&amp;utm_medium=badge&amp;utm_campaign=badge-cherrypick-4">
    <img src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1376805&amp;theme=light&amp;t=1797947447993" alt="Cherrypick on Product Hunt — featured" width="250" height="54" />
  </a>
</p>

<p align="center">
  <img src="docs/assets/readme/product-preview.webp" alt="Cherrypick reference board with sources, region picks, and notes" width="900" />
</p>

<p align="center">
  <em>Web app <code>1.0.0-beta.1</code> · MCP package <code>cherrypick-mcp@1.0.0-beta.2</code> · <a href="https://cherrypick.tolgahanbora.com/changelog/">Changelog</a></em>
</p>

## Quick start

1. Open the **[reference board](https://cherrypick.tolgahanbora.com/)**.
2. **Add images** — upload, paste, or capture the screen (extension optional).
3. Drag a region → add a note → **Download PNG** or **Copy AI prompt**.
4. For agents: **Export backup** → point MCP at the folder — see [MCP setup](#mcp-for-coding-agents) below.

## How it works

<p align="center">
  <img src="docs/assets/readme/workflow.png" alt="Cherrypick workflow: Capture, Pick, Annotate, Build" width="720" />
</p>

| Step | What you do |
| --- | --- |
| **Capture** | Import screenshots, paste images, use native screen capture, or capture webpage regions with [Cherrypick Capture](https://chromewebstore.google.com/detail/ngjfjfeeigljikffpkfglpfndknmhfni). |
| **Pick** | Select specific components and meaningful visual details on each source; use **Ignore** to mark nav, footers, or chrome the AI should not copy. |
| **Annotate** | Add notes, arrows, highlights, markers, and locally extracted design tokens. |
| **Build** | Copy a structured prompt, export a visual board, or connect a coding agent through MCP. |

## Core features

| Feature | Purpose |
| --- | --- |
| Reference boards | Combine visual references into a structured brief |
| Screenshot annotations | Communicate precise implementation details |
| Ignore regions | Mark parts of a source screenshot agents should not implement; masked in MCP pick images |
| Design tokens | Extract palettes and useful measurements (local processing) |
| AI-ready prompts | Per-pick **What to use** / **What to avoid** / **Notes**, optional design tokens — **Copy AI prompt** is text-only; images via board PNG or MCP |
| Projects | Organize multiple boards per product |
| Visual comparison | Review reference vs implementation |
| Browser extension | Capture webpage regions into your board (optional) |
| MCP integration | Give agents access to **exported** references on disk |

<p align="center">
  <img src="docs/assets/readme/features-annotation.webp" alt="Annotated picks on the Cherrypick board" width="480" />
  &nbsp;&nbsp;
  <img src="docs/assets/readme/features-extension.webp" alt="Cherrypick Capture extension icon" width="160" />
</p>

## Product demo

<p align="center">
  <a href="https://www.youtube.com/watch?v=Wcply0JZdU0">
    <img src="docs/assets/readme/demo-thumbnail.webp" alt="Play the 65-second Cherrypick product demo on YouTube" width="640" />
  </a>
</p>

<p align="center">
  <a href="https://www.youtube.com/watch?v=Wcply0JZdU0"><strong>Watch the 65-second demo</strong></a> — board, picks, compare, extension, and MCP overview.
</p>

## MCP for coding agents

Coding agents **cannot** read live browser IndexedDB. Cherrypick provides a **read-only** MCP server over **stdio** that reads backups you export to a folder on disk.

| | |
| --- | --- |
| **npm package** | [`cherrypick-mcp@1.0.0-beta.2`](https://www.npmjs.com/package/cherrypick-mcp/v/1.0.0-beta.2) |
| **Registry** | [`io.github.tolgahanbora/cherrypick`](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.tolgahanbora%2Fcherrypick/versions/latest) |
| **Requires** | Node.js **20+**, `CHERRYPICK_BACKUP_DIR` pointing at exported `.cherrypick` / comparison / project files |

### 1. Export backups

On your personal board: **Export backup** → save `.cherrypick` files to e.g. `~/cherrypick-backups` (files may contain private screenshots and notes).

### 2. Quick setup (Cursor)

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

Full guide: **[MCP setup](https://cherrypick.tolgahanbora.com/guides/mcp-setup/)** · **[Connect to MCP](https://cherrypick.tolgahanbora.com/guides/connect-cherrypick-to-mcp/)**

<details>
<summary><strong>Claude Code</strong></summary>

```sh
export CHERRYPICK_BACKUP_DIR="$HOME/cherrypick-backups"
claude mcp add cherrypick -- npx -y cherrypick-mcp@1.0.0-beta.2
```

</details>

<details>
<summary><strong>Codex</strong></summary>

```toml
[mcp_servers.cherrypick]
command = "npx"
args = ["-y", "cherrypick-mcp@1.0.0-beta.2"]

[mcp_servers.cherrypick.env]
CHERRYPICK_BACKUP_DIR = "/absolute/path/to/cherrypick-backups"
```

</details>

### Essential MCP tools

| Tool | Purpose |
| --- | --- |
| `list_boards` / `get_board` | Discover and read exported boards |
| `get_pick_image` / `get_annotated_pick_image` | Cropped visuals for agents |
| `get_design_brief` | Markdown brief from notes and order |
| `get_pick_annotations` / `get_pick_design_tokens` | Structured annotation and token data |
| `list_comparisons` / `get_design_review_brief` | Implementation review from exports |

**[Complete MCP tool reference →](docs/README-MCP-TOOLS.md)**

### Example agent prompt

> List my Cherrypick boards. Inspect the visual references and annotations in `landing.cherrypick`, then use them to implement a responsive landing page in my current project.

## Cherrypick Capture (browser extension)

**Optional.** Capture webpage regions and send them to your reference board.

<p align="center">
  <a href="https://chromewebstore.google.com/detail/ngjfjfeeigljikffpkfglpfndknmhfni">
    <img src="docs/assets/readme/chrome-web-store-badge.png" alt="Install from Chrome Web Store" height="48" />
  </a>
</p>

1. Install from the **[Chrome Web Store](https://chromewebstore.google.com/detail/ngjfjfeeigljikffpkfglpfndknmhfni)** and pin the toolbar icon.
2. Open a normal webpage → **Capture region** → draw a rectangle → **Use capture**.
3. Confirm import on an open Cherrypick tab (production or localhost).

**[Installation guide](https://cherrypick.tolgahanbora.com/guides/browser-extension/)** · **[Extension privacy](https://cherrypick.tolgahanbora.com/guides/extension-privacy/)**

<details>
<summary><strong>Manual install (developers)</strong></summary>

Load unpacked from [`extension/`](extension/) or a [GitHub Release](https://github.com/tolgahanbora/cherrypick/releases) zip (`node extension/scripts/build-release-zip.mjs`). See [extension/PACKAGING.md](extension/PACKAGING.md).

</details>

## Architecture

```mermaid
flowchart TB
  subgraph inputs [Inputs]
    A[Screenshot / clipboard]
    B[Screen capture]
    C[Browser extension]
  end
  W[Cherrypick Web App]
  DB[(IndexedDB)]
  E[Explicit export .cherrypick]
  M[Read-only MCP server]
  CLI[Cursor / Claude Code / Codex]
  inputs --> W --> DB --> E --> M --> CLI
  B2[Optional local bridge] -. one-way sync .-> E
  W -. optional pairing .-> B2
```

- Images are processed in the browser; personal boards stay in **IndexedDB** until you export.
- MCP reads **files you place on disk** — not live browser storage.
- Optional **local bridge** (`local-bridge/`) can write project snapshots for MCP; treat it as experimental. Manual export is the reliable path.
- The extension uses narrow host permissions (Cherrypick origins only); captures stay on your device until you import them.
- Production may offer **opt-in** Umami analytics on public pages (no screenshots or notes in events). See [docs/REGISTRY-AND-ANALYTICS.md](docs/REGISTRY-AND-ANALYTICS.md).

## Beta limitations

- Public beta: **web app `1.0.0-beta.1`**, **MCP `1.0.0-beta.2`** — expect rough edges; see the [changelog](https://cherrypick.tolgahanbora.com/changelog/).
- Compare UI: partial alignment controls; pixel diff % is not a design quality score.
- HTTPS production → loopback MCP sync may be blocked by browser policies.
- Project import conflicts use a minimal duplicate-ID flow.

## Documentation

| Topic | Link |
| --- | --- |
| Getting started | [cherrypick.tolgahanbora.com](https://cherrypick.tolgahanbora.com/) |
| MCP setup | [guides/mcp-setup](https://cherrypick.tolgahanbora.com/guides/mcp-setup/) |
| Browser extension | [guides/browser-extension](https://cherrypick.tolgahanbora.com/guides/browser-extension/) |
| Extension privacy | [guides/extension-privacy](https://cherrypick.tolgahanbora.com/guides/extension-privacy/) |
| Compare workflow | [compare](https://cherrypick.tolgahanbora.com/compare/) |
| Projects | [projects](https://cherrypick.tolgahanbora.com/projects/) |
| MCP tool reference | [docs/README-MCP-TOOLS.md](docs/README-MCP-TOOLS.md) |
| Local development | [docs/README-DEVELOPMENT.md](docs/README-DEVELOPMENT.md) |
| Contributing | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Security | [SECURITY.md](SECURITY.md) |
| Changelog | [cherrypick.tolgahanbora.com/changelog](https://cherrypick.tolgahanbora.com/changelog/) · [CHANGELOG.md](CHANGELOG.md) |

## Contributing

Issues and PRs are welcome. For larger changes, open an issue first. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT — see [LICENSE](LICENSE).

<p align="center">
  Built by <a href="https://tolgahanbora.com">Tolgahan Bora</a>
  ·
  <a href="https://www.linkedin.com/in/tolgahan-bora">LinkedIn</a>
</p>
