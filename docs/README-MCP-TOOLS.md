# MCP tool reference

Read-only tools exposed by [`cherrypick-mcp`](https://www.npmjs.com/package/cherrypick-mcp). The server reads **exported files** from `CHERRYPICK_BACKUP_DIR` — not live browser IndexedDB.

Setup: [MCP installation guide](https://cherrypick.tolgahanbora.com/guides/mcp-setup/) · [Connect to MCP](https://cherrypick.tolgahanbora.com/guides/connect-cherrypick-to-mcp/)

## Board backups (`.cherrypick`)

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

## Comparison exports (`.cherrypick-compare`)

Place comparison backups in the same folder as board files.

| Tool | Purpose |
| --- | --- |
| `list_comparisons` | List `.cherrypick-compare` comparison exports |
| `get_comparison` | Session metadata and viewport pairs |
| `list_review_regions` | Review regions for a comparison |
| `get_review_region` | Notes, crops, priority, status |
| `get_comparison_images` | Reference / implementation PNGs for a viewport |
| `get_visual_diff` | Stored diff stats from the export (not a design score) |
| `get_design_review_brief` | Markdown brief for implementation review |
| `get_responsive_review` | Grouped notes by mobile / tablet / desktop |

## Project snapshots (`.cherrypick-project` or local bridge)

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

## Backup format

- Boards validate as `cherrypick: 1` JSON exports from the web app.
- Pass board filenames only (e.g. `landing.cherrypick`), not absolute paths.
- Older backups without annotations or tokens still load in the web app and MCP.

## Troubleshooting

- **`CHERRYPICK_BACKUP_DIR` is not set** — set it in your MCP client `env` block.
- **Board not found** — export again from Cherrypick; confirm the file is in the backup folder.
- **No tools in Cursor** — restart the IDE and check MCP logs (*Command Palette → MCP*).