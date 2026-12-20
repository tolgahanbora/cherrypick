import {
  createBoardRecord,
  createProjectRecord,
  legacyMetaToBoardFields,
  WORKSPACE_VERSION,
} from "./workspace-model.mjs";

/**
 * Pure migration plan from legacy single-board meta (v1/v2 DB).
 * @param {{ boardMeta: object|null, comparisonIds: string[] }} input
 */
export function planV3Migration(input) {
  const now = Date.now();
  const project = createProjectRecord("My workspace", {
    name: "My workspace",
    createdAt: now,
    updatedAt: now,
  });
  const board = createBoardRecord(project.id, "Main board");
  if (input.boardMeta && input.boardMeta.v === 1) {
    Object.assign(board, legacyMetaToBoardFields(input.boardMeta));
    board.createdAt = input.boardMeta.savedAt || now;
  }
  project.boardIds = [board.id];
  project.comparisonIds = [...(input.comparisonIds || [])];
  const workspace = {
    v: WORKSPACE_VERSION,
    migrationDone: true,
    activeProjectId: project.id,
    activeBoardId: board.id,
  };
  return { workspace, project, board, comparisonIds: project.comparisonIds };
}

export function validateProjectRecord(p) {
  if (!p || p.v !== 1 || !p.id || !p.name) return false;
  if (!Array.isArray(p.boardIds) || !Array.isArray(p.tags)) return false;
  return true;
}

export function validateBoardRecord(b) {
  if (!b || b.v !== 1 || !b.id || !b.projectId) return false;
  if (!Array.isArray(b.sources) || !Array.isArray(b.picks)) return false;
  return true;
}