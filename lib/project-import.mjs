export const PROJECT_EXPORT_FORMAT = 1;
const MAX_IMPORT_CHARS = 80_000_000;

export function parseProjectSnapshotText(text) {
  if (text.length > MAX_IMPORT_CHARS) throw new Error("Import file is too large.");
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error("That file is not valid JSON.");
  }
  if (payload?.cherrypickProject !== PROJECT_EXPORT_FORMAT || !payload.project?.id)
    throw new Error("Not a .cherrypick-project file.");
  if (!Array.isArray(payload.boards)) throw new Error("Missing boards array.");
  return payload;
}

export function parseBoardBackupText(text) {
  if (text.length > MAX_IMPORT_CHARS) throw new Error("Import file is too large.");
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error("That file is not valid JSON.");
  }
  if (payload?.cherrypick !== 1 || !payload.board)
    throw new Error("Not a .cherrypick board backup.");
  return payload;
}

/** @param {object} snapshot @param {{ projectIds: Set<string>, boardIds: Set<string> }} existing */
export function detectProjectImportConflicts(snapshot, existing) {
  const conflicts = {
    projectId: existing.projectIds.has(snapshot.project.id),
    boardIds: snapshot.boards
      .map((b) => b.id)
      .filter((id) => existing.boardIds.has(id)),
  };
  conflicts.hasConflict = conflicts.projectId || conflicts.boardIds.length > 0;
  return conflicts;
}

function b64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * Deep-copy snapshot with new project, board, image, and comparison IDs.
 * @param {object} snapshot
 * @param {{ nameSuffix?: string }} opts
 */
export function remapProjectSnapshotAsCopy(snapshot, opts = {}) {
  const suffix = opts.nameSuffix ?? " (imported copy)";
  const projectId = crypto.randomUUID();
  const boardIdMap = new Map();
  const imageKeyMap = new Map();
  const comparisonIdMap = new Map();

  for (const b of snapshot.boards) boardIdMap.set(b.id, crypto.randomUUID());
  for (const key of Object.keys(snapshot.images || {}))
    imageKeyMap.set(key, crypto.randomUUID());
  for (const c of snapshot.comparisons || [])
    comparisonIdMap.set(c.id, crypto.randomUUID());

  const boards = snapshot.boards.map((b) => {
    const sources = (b.sources || []).map((s) => ({
      ...s,
      key: imageKeyMap.get(s.key) || crypto.randomUUID(),
    }));
    return {
      ...b,
      id: boardIdMap.get(b.id),
      projectId,
      sources,
      picks: (b.picks || []).map((p) => ({ ...p })),
    };
  });

  const comparisons = (snapshot.comparisons || []).map((session) => {
    const newId = comparisonIdMap.get(session.id) || crypto.randomUUID();
    const pairIdMap = new Map();
    const pairs = (session.viewportPairs || []).map((p) => {
      const newPairId = crypto.randomUUID();
      pairIdMap.set(p.id, newPairId);
      return {
        ...p,
        id: newPairId,
        referenceImageKey: p.referenceImageKey
          ? imageKeyMap.get(p.referenceImageKey) || p.referenceImageKey
          : null,
        implementationImageKey: p.implementationImageKey
          ? imageKeyMap.get(p.implementationImageKey) || p.implementationImageKey
          : null,
      };
    });
    const regions = (session.reviewRegions || []).map((r) => ({
      ...r,
      id: crypto.randomUUID(),
      viewportPairId: pairIdMap.get(r.viewportPairId) || r.viewportPairId,
    }));
    return {
      ...session,
      id: newId,
      projectId,
      viewportPairs: pairs,
      reviewRegions: regions,
    };
  });

  const images = {};
  for (const [oldKey, newKey] of imageKeyMap) {
    if (snapshot.images?.[oldKey]) images[newKey] = snapshot.images[oldKey];
  }

  const project = {
    ...snapshot.project,
    id: projectId,
    name: (snapshot.project.name || "Project") + suffix,
    boardIds: boards.map((b) => b.id),
    comparisonIds: comparisons.map((c) => c.id),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    revision: 1,
    syncMeta: { lastSyncedAt: null, lastSyncedRevision: null },
  };

  return {
    cherrypickProject: PROJECT_EXPORT_FORMAT,
    exportedAt: snapshot.exportedAt,
    project,
    boards,
    comparisons,
    images,
  };
}

export function boardBackupToBoardRecord(boardPayload, projectId, boardId, name) {
  const board = boardPayload.board;
  const sources = [];
  const blobEntries = [];
  for (const s of board.sources) {
    const newKey = crypto.randomUUID();
    sources.push({ key: newKey, name: s.name, type: s.type });
    blobEntries.push({ key: newKey, data: b64ToBytes(s.data), type: s.type });
  }
  const record = {
    v: 1,
    id: boardId,
    projectId,
    name: name || "Imported board",
    objective: "",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    archivedAt: null,
    active: board.active ?? 0,
    nextPick: board.nextPick ?? 1,
    nextExclusion: board.nextExclusion ?? 1,
    sources,
    picks: (board.picks || []).map((p) => ({ ...p })),
    exclusions: (board.exclusions || []).map((e) => ({ ...e })),
  };
  return { board: record, blobEntries };
}