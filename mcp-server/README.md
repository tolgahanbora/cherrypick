# cherrypick-mcp

Read-only [Model Context Protocol](https://modelcontextprotocol.io) server for Cherrypick export files on disk:

- `.cherrypick` — reference boards  
- `.cherrypick-compare` — visual comparisons  
- `.cherrypick-project` — full project snapshots  

Cherrypick stores boards in **browser IndexedDB**. MCP does **not** read the live web app. Export backups from the app (or use optional local loopback sync) first.

## Requirements

- **Node.js 20+**
- **`CHERRYPICK_BACKUP_DIR`** — absolute path to a folder containing your export files

## Quick start (after npm publish)

```sh
export CHERRYPICK_BACKUP_DIR="$HOME/cherrypick-backups"
npx -y cherrypick-mcp@1.0.0-beta.2
```

Logs go to **stderr**; stdout is reserved for MCP.

## Cursor

Add to `.cursor/mcp.json` or `~/.cursor/mcp.json` ([Cursor MCP docs](https://cursor.com/docs/context/mcp)):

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

Replace `CHERRYPICK_BACKUP_DIR` with your backup folder.

## Claude Code

```sh
export CHERRYPICK_BACKUP_DIR="$HOME/cherrypick-backups"
claude mcp add cherrypick -- npx -y cherrypick-mcp@1.0.0-beta.2
```

See [Claude Code MCP](https://docs.anthropic.com/en/docs/claude-code/mcp).

## Codex

In `config.toml` ([Codex MCP](https://developers.openai.com/codex/mcp)):

```toml
[mcp_servers.cherrypick]
command = "npx"
args = ["-y", "cherrypick-mcp@1.0.0-beta.2"]

[mcp_servers.cherrypick.env]
CHERRYPICK_BACKUP_DIR = "/absolute/path/to/cherrypick-backups"
```

## Install from tarball (before publish)

```sh
cd mcp-server
npm ci
npm pack
mkdir -p /tmp/cp-mcp-test && cd /tmp/cp-mcp-test
npm init -y
npm install /path/to/cherrypick-mcp-1.0.0-beta.2.tgz
export CHERRYPICK_BACKUP_DIR=/path/to/fixtures
npx cherrypick-mcp
```

`prepack` runs `tsc` — consumers do not need TypeScript installed.

## Tools (summary)

Boards, picks, crops, design briefs, comparisons, project snapshots — all **read-only**. See the [MCP setup guide](https://cherrypick.tolgahanbora.com/guides/mcp-setup/) and [tool reference](../docs/README-MCP-TOOLS.md).

`get_design_brief` returns Markdown with per-pick **Use**, **Avoid**, and **Notes** from your export, plus optional stored colors/CSS variable suggestions (`includeDesignTokens`, default on). It does **not** embed image bytes — use `get_pick_image` / `get_annotated_pick_image` for PNGs.

**Local changes:** if you modify this repo’s `mcp-server/src`, run `npm run build` in `mcp-server/` and point your MCP client at `node /path/to/cherrypick/mcp-server/dist/index.js` until a new npm release is published.

## Native `sharp` dependency

`sharp` installs platform-specific binaries via npm `install` scripts. On unusual platforms you may need build tools or a supported Node/OS combo per [sharp install docs](https://sharp.pixelplumbing.com/install).

## License

MIT — [LICENSE](../LICENSE)