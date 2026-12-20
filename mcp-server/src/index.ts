#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  BackupError,
  findPick,
  parseBackupText,
  pickViews,
} from "./backup.js";
import { listBoardSummaries, loadBoard } from "./boards.js";
import { aggregateBoardDesignTokens } from "./board-tokens.js";
import { buildDesignBrief } from "./brief.js";
import { cropPickWithAnnotations } from "./annotations-render.js";
import { cropPickImage } from "./crop.js";
import {
  annotationSummary,
  normalizePickAnnotations,
  pickDesignTokens,
} from "./pick-fields.js";
import sharp from "sharp";
import { log } from "./log.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getBackupRoot, PathSecurityError } from "./paths.js";

function textContent(text: string) {
  return { content: [{ type: "text" as const, text }] };
}

function toolError(message: string) {
  return { content: [{ type: "text" as const, text: message }], isError: true };
}

export function createServer(): McpServer {
  const server = new McpServer({
    name: "cherrypick",
    version: "1.0.0",
  });

  server.tool(
    "list_boards",
    "List .cherrypick backup files in CHERRYPICK_BACKUP_DIR.",
    {},
    async () => {
      try {
        const root = getBackupRoot();
        const boards = await listBoardSummaries(root);
        return textContent(JSON.stringify({ boards }, null, 2));
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "get_board",
    "Return sources and picks (order, notes, crops) for a backup board.",
    { board: z.string().describe("Backup filename, e.g. landing.cherrypick") },
    async ({ board }) => {
      try {
        const root = getBackupRoot();
        const loaded = await loadBoard(root, board);
        const views = pickViews(loaded.payload);
        const body = {
          board: loaded.id,
          exportedAt: loaded.payload.exportedAt ?? null,
          sources: loaded.payload.board.sources.map((s, index) => ({
            index,
            key: s.key,
            name: s.name,
            type: s.type,
          })),
          picks: views,
        };
        return textContent(JSON.stringify(body, null, 2));
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "get_pick",
    "Return metadata and note for one pick by internal pick id.",
    {
      board: z.string(),
      pickId: z.number().int().positive(),
    },
    async ({ board, pickId }) => {
      try {
        const root = getBackupRoot();
        const loaded = await loadBoard(root, board);
        const { pick, view } = findPick(loaded.payload, pickId);
        return textContent(
          JSON.stringify(
            {
              board: loaded.id,
              pick: view,
              raw: pick,
            },
            null,
            2,
          ),
        );
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "get_pick_image",
    "Return the cropped PNG for a pick as MCP image content.",
    {
      board: z.string(),
      pickId: z.number().int().positive(),
    },
    async ({ board, pickId }) => {
      try {
        const root = getBackupRoot();
        const loaded = await loadBoard(root, board);
        const { pick, view } = findPick(loaded.payload, pickId);
        const source = loaded.payload.board.sources[pick.source];
        const image = await cropPickImage(source, pick);
        return {
          content: [
            {
              type: "text" as const,
              text: `Pick ${view.displayNumber} (${view.sourceName}) cropped image.`,
            },
            {
              type: "image" as const,
              data: image.data,
              mimeType: image.mimeType,
            },
          ],
        };
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "get_design_brief",
    "Build a Markdown design brief from pick order and notes.",
    {
      board: z.string(),
      objective: z.string().optional(),
      includeAnnotations: z.boolean().optional(),
      includeDesignTokens: z.boolean().optional(),
      includeDimensions: z.boolean().optional(),
    },
    async ({
      board,
      objective,
      includeAnnotations,
      includeDesignTokens,
      includeDimensions,
    }) => {
      try {
        const root = getBackupRoot();
        const loaded = await loadBoard(root, board);
        const md = buildDesignBrief(loaded.payload, {
          objective,
          includeAnnotations,
          includeDesignTokens,
          includeDimensions,
        });
        return textContent(md);
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "get_pick_annotations",
    "Return structured annotations for one pick (empty for older backups).",
    {
      board: z.string(),
      pickId: z.number().int().positive(),
    },
    async ({ board, pickId }) => {
      try {
        const root = getBackupRoot();
        const loaded = await loadBoard(root, board);
        const { pick, view } = findPick(loaded.payload, pickId);
        const layer = normalizePickAnnotations(pick.annotations);
        return textContent(
          JSON.stringify(
            {
              board: loaded.id,
              pickId: view.id,
              displayNumber: view.displayNumber,
              annotations: layer,
              descriptions: annotationSummary(layer),
            },
            null,
            2,
          ),
        );
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "get_pick_design_tokens",
    "Return stored design tokens for a pick from backup export.",
    {
      board: z.string(),
      pickId: z.number().int().positive(),
    },
    async ({ board, pickId }) => {
      try {
        const root = getBackupRoot();
        const loaded = await loadBoard(root, board);
        const { pick, view } = findPick(loaded.payload, pickId);
        const tokens = pickDesignTokens(pick);
        if (!tokens) {
          return textContent(
            JSON.stringify({
              board: loaded.id,
              pickId: view.id,
              status: "unavailable",
              message: "No design tokens stored on this pick. Re-export backup from Cherrypick after extraction.",
            }),
          );
        }
        return textContent(
          JSON.stringify(
            {
              board: loaded.id,
              pickId: view.id,
              status: "ok",
              tokens,
            },
            null,
            2,
          ),
        );
      } catch (err) {
        return toolError(
          err instanceof Error ? err.message : String(err),
        );
      }
    },
  );

  server.tool(
    "get_board_design_tokens",
    "Aggregate palette colors across picks with stored tokens.",
    { board: z.string() },
    async ({ board }) => {
      try {
        const root = getBackupRoot();
        const loaded = await loadBoard(root, board);
        const body = aggregateBoardDesignTokens(loaded.payload);
        return textContent(
          JSON.stringify({ board: loaded.id, ...body }, null, 2),
        );
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "get_annotated_pick_image",
    "Return cropped pick PNG with vector annotations rendered when present.",
    {
      board: z.string(),
      pickId: z.number().int().positive(),
    },
    async ({ board, pickId }) => {
      try {
        const root = getBackupRoot();
        const loaded = await loadBoard(root, board);
        const { pick, view } = findPick(loaded.payload, pickId);
        const source = loaded.payload.board.sources[pick.source];
        const input = Buffer.from(source.data, "base64");
        const layer = normalizePickAnnotations(pick.annotations);
        if (!layer.items.length) {
          const image = await cropPickImage(source, pick);
          return {
            content: [
              {
                type: "text" as const,
                text: `Pick ${view.displayNumber} has no annotations; returning plain crop.`,
              },
              {
                type: "image" as const,
                data: image.data,
                mimeType: image.mimeType,
              },
            ],
          };
        }
        const image = await cropPickWithAnnotations(sharp, input, pick);
        return {
          content: [
            {
              type: "text" as const,
              text: `Pick ${view.displayNumber} (${view.sourceName}) annotated crop.`,
            },
            {
              type: "image" as const,
              data: image.data,
              mimeType: image.mimeType,
            },
          ],
        };
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "search_picks",
    "Search pick notes and source names. Optionally limit to one board.",
    {
      query: z.string().min(1),
      board: z.string().optional(),
    },
    async ({ query, board }) => {
      try {
        const root = getBackupRoot();
        const needle = query.toLowerCase();
        const hits: {
          board: string;
          pickId: number;
          displayNumber: string;
          sourceName: string;
          snippet: string;
        }[] = [];

        const ids = board
          ? [board]
          : (await listBoardSummaries(root)).map((summary) => summary.id);
        const loadedBoards = await Promise.all(
          ids.map((id) => loadBoard(root, id)),
        );

        for (const loaded of loadedBoards) {
          for (const view of pickViews(loaded.payload)) {
            const hay = `${view.sourceName}\n${view.note}`.toLowerCase();
            if (!hay.includes(needle)) continue;
            const snippet = (view.note || view.sourceName).slice(0, 160);
            hits.push({
              board: loaded.id,
              pickId: view.id,
              displayNumber: view.displayNumber,
              sourceName: view.sourceName,
              snippet,
            });
          }
        }
        return textContent(JSON.stringify({ query, results: hits }, null, 2));
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  return server;
}

async function main() {
  try {
    const root = getBackupRoot();
    log(`Backup folder: ${root}`);
  } catch (err) {
    log(err instanceof Error ? err.message : String(err));
  }

  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  log("stdio transport connected");
}

const invoked = process.argv[1] ? path.resolve(process.argv[1]) : "";
const isEntry = fileURLToPath(import.meta.url) === invoked;
if (isEntry) {
  main().catch((err) => {
    log("Fatal", err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}

export { BackupError, PathSecurityError, parseBackupText };