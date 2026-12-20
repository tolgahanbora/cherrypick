# Cherrypick MCP server

Read-only [Model Context Protocol](https://modelcontextprotocol.io) server for Cherrypick **`.cherrypick`**, **`.cherrypick-compare`**, and **`.cherrypick-project`** files on disk.

Cherrypick cannot expose browser IndexedDB to MCP directly — export backups from the web app (or use the optional local bridge) first.

## Requirements

- **Node.js 20+**
- Environment variable **`CHERRYPICK_BACKUP_DIR`** pointing at a folder containing export files

## Install from repository

```sh
cd mcp-server
npm install
npm run build
export CHERRYPICK_BACKUP_DIR=~/cherrypick-backups
node dist/index.js
```

## Local package install (before npm publish)

```sh
npm pack
npm install -g ./cherrypick-mcp-server-1.0.0.tgz
cherrypick-mcp
```

> **Package name:** `@cherrypick/mcp-server` is scoped. On npm, verify scope availability before publishing. Until then, use `npm pack` or run from the repo.

## Cursor

```json
{
  "mcpServers": {
    "cherrypick": {
      "command": "node",
      "args": ["/absolute/path/to/cherrypick/mcp-server/dist/index.js"],
      "env": {
        "CHERRYPICK_BACKUP_DIR": "/absolute/path/to/backups"
      }
    }
  }
}
```

See `example-mcp.json` and [MCP setup guide](https://cherrypick.tolgahanbora.com/guides/mcp-setup/).

## Tools (summary)

- Boards: `list_boards`, `get_board`, `get_pick`, `get_pick_image`, `get_design_brief`, …
- Comparisons: `list_comparisons`, `get_comparison`, `get_design_review_brief`, …
- Project snapshots: `list_projects`, `get_project`, `get_project_board`, …

All tools are **read-only**. Logs go to **stderr**; stdout is reserved for MCP.

## License

MIT — see repository root `LICENSE`.