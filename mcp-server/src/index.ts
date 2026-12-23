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
  exclusionsForSource,
  normalizeExclusions,
} from "./exclusions.js";
import {
  annotationSummary,
  normalizePickAnnotations,
  pickDesignTokens,
} from "./pick-fields.js";
import sharp from "sharp";
import {
  getReviewBriefFromExport,
  imageBase64FromExport,
  listComparisons,
  readComparisonFile,
} from "./comparison.js";
import { log } from "./log.js";
import { getBackupRoot, PathSecurityError } from "./paths.js";
import {
  listProjectSnapshotFilenames,
  projectSyncStatus,
  readProjectSnapshot,
  boardBriefFromSnapshot,
  projectReviewFromSnapshot,
} from "./project-snapshot.js";

function textContent(text: string) {
  return { content: [{ type: "text" as const, text }] };
}

function toolError(message: string) {
  return { content: [{ type: "text" as const, text: message }], isError: true };
}

export function createServer(): McpServer {
  const server = new McpServer({
    name: "cherrypick",
    version: "1.0.0-beta.2",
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
        const exclusions = exclusionsForSource(
          loaded.payload.board,
          pick.source,
        );
        const image = await cropPickImage(source, pick, exclusions);
        return {
          content: [
            {
              type: "text" as const,
              text: `Pick ${view.displayNumber} (${view.sourceName}) cropped image${exclusions.length ? " (ignored regions masked)" : ""}.`,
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
      includeExclusions: z.boolean().optional(),
    },
    async ({
      board,
      objective,
      includeAnnotations,
      includeDesignTokens,
      includeDimensions,
      includeExclusions,
    }) => {
      try {
        const root = getBackupRoot();
        const loaded = await loadBoard(root, board);
        const md = buildDesignBrief(loaded.payload, {
          objective,
          includeAnnotations,
          includeDesignTokens,
          includeDimensions,
          includeExclusions,
        });
        return textContent(md);
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "get_source_exclusions",
    "List ignored regions on a source screenshot (applies to all picks from that source).",
    {
      board: z.string(),
      sourceIndex: z.number().int().nonnegative(),
    },
    async ({ board, sourceIndex }) => {
      try {
        const root = getBackupRoot();
        const loaded = await loadBoard(root, board);
        const { sources } = loaded.payload.board;
        if (sourceIndex >= sources.length) {
          return toolError(`Source index ${sourceIndex} is out of range.`);
        }
        const all = normalizeExclusions(loaded.payload.board);
        const exclusions = all.filter((e) => e.source === sourceIndex);
        return textContent(
          JSON.stringify(
            {
              board: loaded.id,
              sourceIndex,
              sourceName: sources[sourceIndex]?.name ?? "Unknown",
              exclusions,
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
        const exclusions = exclusionsForSource(
          loaded.payload.board,
          pick.source,
        );
        const input = Buffer.from(source.data, "base64");
        const layer = normalizePickAnnotations(pick.annotations);
        if (!layer.items.length) {
          const image = await cropPickImage(source, pick, exclusions);
          return {
            content: [
              {
                type: "text" as const,
                text: `Pick ${view.displayNumber} has no annotations; returning plain crop${exclusions.length ? " with ignore masks" : ""}.`,
              },
              {
                type: "image" as const,
                data: image.data,
                mimeType: image.mimeType,
              },
            ],
          };
        }
        const image = await cropPickWithAnnotations(
          sharp,
          input,
          pick,
          exclusions,
        );
        return {
          content: [
            {
              type: "text" as const,
              text: `Pick ${view.displayNumber} (${view.sourceName}) annotated crop${exclusions.length ? " (ignored regions masked)" : ""}.`,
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
            const pick = loaded.payload.board.picks[view.listIndex];
            const hay = [
              view.sourceName,
              pick.use ?? "",
              pick.avoid ?? "",
              view.note,
            ]
              .join("\n")
              .toLowerCase();
            if (!hay.includes(needle)) continue;
            const snippet = (
              pick.use ||
              view.note ||
              pick.avoid ||
              view.sourceName
            ).slice(0, 160);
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

  server.tool(
    "list_comparisons",
    "List exported .cherrypick-compare session files in CHERRYPICK_BACKUP_DIR.",
    {},
    async () => {
      try {
        const root = getBackupRoot();
        const comparisons = await listComparisons(root);
        return textContent(JSON.stringify({ comparisons }, null, 2));
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "get_comparison",
    "Return comparison session metadata and viewport pairs.",
    { comparison: z.string().describe("e.g. review.cherrypick-compare") },
    async ({ comparison }) => {
      try {
        const root = getBackupRoot();
        const data = await readComparisonFile(root, comparison);
        return textContent(
          JSON.stringify(
            {
              id: comparison,
              name: data.session.name,
              session: data.session,
              exportedAt: data.exportedAt ?? null,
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
    "list_review_regions",
    "List review regions for a comparison (optional viewportPairId filter).",
    {
      comparison: z.string(),
      viewportPairId: z.string().optional(),
    },
    async ({ comparison, viewportPairId }) => {
      try {
        const root = getBackupRoot();
        const data = await readComparisonFile(root, comparison);
        const regions = (data.session.reviewRegions as { viewportPairId: string }[]).filter(
          (r) => !viewportPairId || r.viewportPairId === viewportPairId,
        );
        return textContent(JSON.stringify({ comparison, regions }, null, 2));
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "get_review_region",
    "Return one review region by id.",
    {
      comparison: z.string(),
      regionId: z.string(),
    },
    async ({ comparison, regionId }) => {
      try {
        const root = getBackupRoot();
        const data = await readComparisonFile(root, comparison);
        const regions = data.session.reviewRegions as { id: string }[];
        const region = regions.find((r) => r.id === regionId);
        if (!region) return toolError("Review region not found.");
        return textContent(JSON.stringify({ comparison, region }, null, 2));
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "get_comparison_images",
    "Return reference and implementation PNGs for a viewport pair.",
    {
      comparison: z.string(),
      viewportPairId: z.string(),
    },
    async ({ comparison, viewportPairId }) => {
      try {
        const root = getBackupRoot();
        const data = await readComparisonFile(root, comparison);
        const pair = (data.session.viewportPairs as {
          id: string;
          referenceImageKey: string | null;
          implementationImageKey: string | null;
          label: string;
        }[]).find((p) => p.id === viewportPairId);
        if (!pair) return toolError("Viewport pair not found.");
        const refB64 = imageBase64FromExport(data, pair.referenceImageKey);
        const implB64 = imageBase64FromExport(data, pair.implementationImageKey);
        return {
          content: [
            {
              type: "text" as const,
              text: `${pair.label}: reference and implementation images.`,
            },
            ...(refB64
              ? [
                  {
                    type: "image" as const,
                    data: refB64,
                    mimeType: "image/png",
                  },
                ]
              : []),
            ...(implB64
              ? [
                  {
                    type: "image" as const,
                    data: implB64,
                    mimeType: "image/png",
                  },
                ]
              : []),
          ],
        };
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "get_visual_diff",
    "Return stored pixel diff stats from comparison export (not recalculated).",
    {
      comparison: z.string(),
      viewportPairId: z.string(),
    },
    async ({ comparison, viewportPairId }) => {
      try {
        const root = getBackupRoot();
        const data = await readComparisonFile(root, comparison);
        const pair = (data.session.viewportPairs as {
          id: string;
          diffStats?: unknown;
        }[]).find((p) => p.id === viewportPairId);
        if (!pair) return toolError("Viewport pair not found.");
        if (!pair.diffStats) {
          return textContent(
            JSON.stringify({
              comparison,
              viewportPairId,
              status: "unavailable",
              message: "No diffStats stored. Re-export after computing pixel diff in the app.",
            }),
          );
        }
        return textContent(
          JSON.stringify({
            comparison,
            viewportPairId,
            status: "stored",
            diffStats: pair.diffStats,
            note: "Changed pixel ratio is not a design quality score.",
          }),
        );
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "get_design_review_brief",
    "Markdown review brief for AI coding agents from comparison export.",
    {
      comparison: z.string(),
      objective: z.string().optional(),
    },
    async ({ comparison, objective }) => {
      try {
        const root = getBackupRoot();
        const data = await readComparisonFile(root, comparison);
        const md = getReviewBriefFromExport(data, objective);
        return textContent(md);
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "list_projects",
    "List .cherrypick-project snapshots synced by the local bridge (or manual export).",
    {},
    async () => {
      try {
        const root = getBackupRoot();
        const names = listProjectSnapshotFilenames(root);
        const projects = [];
        for (const id of names) {
          try {
            const file = await readProjectSnapshot(root, id);
            projects.push({
              id,
              name: file.project.name,
              ...projectSyncStatus(file),
            });
          } catch {
            /* skip */
          }
        }
        return textContent(JSON.stringify({ projects }, null, 2));
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "get_project",
    "Project metadata and board ids from a snapshot file.",
    { project: z.string().describe("e.g. my-id.cherrypick-project") },
    async ({ project }) => {
      try {
        const root = getBackupRoot();
        const file = await readProjectSnapshot(root, project);
        return textContent(
          JSON.stringify(
            {
              project: file.project,
              boards: file.boards.map((b) => ({
                id: b.id,
                name: b.name,
                objective: b.objective,
                pickCount: b.picks?.length ?? 0,
              })),
              sync: projectSyncStatus(file),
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
    "list_project_boards",
    "Boards inside a project snapshot.",
    { project: z.string() },
    async ({ project }) => {
      try {
        const root = getBackupRoot();
        const file = await readProjectSnapshot(root, project);
        return textContent(
          JSON.stringify(
            file.boards.map((b) => ({
              id: b.id,
              name: b.name,
              objective: b.objective,
              sourceCount: b.sources?.length ?? 0,
              pickCount: b.picks?.length ?? 0,
            })),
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
    "get_project_board",
    "Pick metadata for one board inside a project snapshot.",
    { project: z.string(), boardId: z.string() },
    async ({ project, boardId }) => {
      try {
        const root = getBackupRoot();
        const file = await readProjectSnapshot(root, project);
        const board = file.boards.find((b) => b.id === boardId);
        if (!board) return toolError("Board not found.");
        const payload = { cherrypick: 1, board: board as never };
        const views = pickViews(payload as never);
        return textContent(
          JSON.stringify(
            {
              project: file.project.name,
              board: { id: board.id, name: board.name, objective: board.objective },
              picks: views,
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
    "get_project_design_brief",
    "Markdown brief from a board inside a project snapshot.",
    {
      project: z.string(),
      boardId: z.string(),
      objective: z.string().optional(),
      includeAnnotations: z.boolean().optional(),
      includeDesignTokens: z.boolean().optional(),
      includeDimensions: z.boolean().optional(),
      includeExclusions: z.boolean().optional(),
    },
    async ({
      project,
      boardId,
      objective,
      includeAnnotations,
      includeDesignTokens,
      includeDimensions,
      includeExclusions,
    }) => {
      try {
        const root = getBackupRoot();
        const file = await readProjectSnapshot(root, project);
        const md = boardBriefFromSnapshot(file, boardId, {
          objective: objective?.trim() || undefined,
          includeAnnotations,
          includeDesignTokens,
          includeDimensions,
          includeExclusions,
        });
        return textContent(md);
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "list_project_comparisons",
    "Comparison session summaries stored in a project snapshot.",
    { project: z.string() },
    async ({ project }) => {
      try {
        const root = getBackupRoot();
        const file = await readProjectSnapshot(root, project);
        const list = (file.comparisons || []).map((c) => {
          const s = c as { id: string; name?: string; viewportPairs?: unknown[] };
          return {
            id: s.id,
            name: s.name,
            viewportCount: s.viewportPairs?.length ?? 0,
          };
        });
        return textContent(JSON.stringify({ project, comparisons: list }, null, 2));
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "get_project_review",
    "Structured review markdown from comparisons in a project snapshot.",
    { project: z.string() },
    async ({ project }) => {
      try {
        const root = getBackupRoot();
        const file = await readProjectSnapshot(root, project);
        return textContent(projectReviewFromSnapshot(file));
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  server.tool(
    "get_project_sync_status",
    "Snapshot revision and last bridge receive time (not live browser state).",
    { project: z.string() },
    async ({ project }) => {
      try {
        const root = getBackupRoot();
        const file = await readProjectSnapshot(root, project);
        return textContent(
          JSON.stringify(
            {
              ...projectSyncStatus(file),
              note: "This reflects the on-disk snapshot only. Unsynced browser edits are not visible.",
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
    "get_responsive_review",
    "Grouped viewport labels and review regions for mobile/tablet/desktop.",
    { comparison: z.string() },
    async ({ comparison }) => {
      try {
        const root = getBackupRoot();
        const data = await readComparisonFile(root, comparison);
        const pairs = data.session.viewportPairs as {
          id: string;
          label: string;
          category?: string;
          viewportWidth?: number;
          viewportHeight?: number;
        }[];
        const regions = data.session.reviewRegions as {
          viewportPairId: string;
          title?: string;
          priority?: string;
          status?: string;
        }[];
        const grouped = pairs.map((p) => ({
          viewportPairId: p.id,
          label: p.label,
          category: p.category,
          dimensions:
            p.viewportWidth && p.viewportHeight
              ? `${p.viewportWidth}x${p.viewportHeight}`
              : null,
          regions: regions.filter((r) => r.viewportPairId === p.id),
        }));
        return textContent(JSON.stringify({ comparison, grouped }, null, 2));
      } catch (err) {
        return toolError(err instanceof Error ? err.message : String(err));
      }
    },
  );

  return server;
}

export async function runMain() {
  let root: string;
  try {
    root = getBackupRoot();
    log(`Backup folder: ${root}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    log(`Cherrypick MCP failed to start: ${msg}`);
    log(
      "Set CHERRYPICK_BACKUP_DIR to a folder containing .cherrypick, .cherrypick-compare, or .cherrypick-project exports.",
    );
    process.exit(1);
  }

  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  log("stdio transport connected");
}

export { BackupError, PathSecurityError, parseBackupText };