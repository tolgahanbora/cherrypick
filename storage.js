"use strict";

const CherryStorage = (() => {
  const DB_NAME = "cherrypick";
  const DB_VERSION = 3;
  const META = "meta";
  const BLOBS = "blobs";
  const COMPARISONS = "comparisons";
  const PROJECTS = "projects";
  const BOARDS = "boards";
  const BOARD_KEY = "board";
  const COMPARISON_INDEX_KEY = "comparison-index";
  const WORKSPACE_KEY = "workspace";

  let migrationPromise = null;

  function open() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onerror = () => reject(req.error || new Error("Storage unavailable."));
      req.onupgradeneeded = (event) => {
        const db = req.result;
        if (event.oldVersion < 1) {
          if (!db.objectStoreNames.contains(META)) db.createObjectStore(META);
          if (!db.objectStoreNames.contains(BLOBS)) db.createObjectStore(BLOBS);
        }
        if (event.oldVersion < 2 && !db.objectStoreNames.contains(COMPARISONS))
          db.createObjectStore(COMPARISONS);
        if (event.oldVersion < 3) {
          if (!db.objectStoreNames.contains(PROJECTS)) db.createObjectStore(PROJECTS);
          if (!db.objectStoreNames.contains(BOARDS)) db.createObjectStore(BOARDS);
        }
      };
      req.onsuccess = () => resolve(req.result);
    });
  }

  function txDone(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("Storage write failed."));
      tx.onabort = () => reject(tx.error || new Error("Storage write aborted."));
    });
  }

  function metaGet(db, key) {
    return new Promise((resolve, reject) => {
      const req = db.transaction(META, "readonly").objectStore(META).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
  }

  function storeGet(db, store, key) {
    return new Promise((resolve, reject) => {
      const req = db.transaction(store, "readonly").objectStore(store).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
  }

  function storeGetAll(db, store) {
    return new Promise((resolve, reject) => {
      const req = db.transaction(store, "readonly").objectStore(store).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function ensureMigrated() {
    if (migrationPromise) return migrationPromise;
    migrationPromise = (async () => {
      const db = await open();
      try {
        const ws = await metaGet(db, WORKSPACE_KEY);
        if (ws?.migrationDone) return;
        const boardMeta = await metaGet(db, BOARD_KEY);
        const compIndex =
          (await metaGet(db, COMPARISON_INDEX_KEY)) || { v: 1, activeId: null, ids: [] };
        const comparisonIds = Array.isArray(compIndex.ids) ? [...compIndex.ids] : [];
        const now = Date.now();
        const projectId = crypto.randomUUID();
        const boardId = crypto.randomUUID();
        const project = {
          v: 1,
          id: projectId,
          name: "My workspace",
          description: "",
          tags: [],
          objective: "",
          createdAt: now,
          updatedAt: now,
          archivedAt: null,
          boardIds: [boardId],
          comparisonIds,
          revision: 1,
          syncMeta: { lastSyncedAt: null, lastSyncedRevision: null },
        };
        const board = {
          v: 1,
          id: boardId,
          projectId,
          name: "Main board",
          objective: "",
          createdAt: now,
          updatedAt: now,
          archivedAt: null,
          active: 0,
          nextPick: 1,
          nextExclusion: 1,
          sources: [],
          picks: [],
          exclusions: [],
        };
        if (boardMeta && boardMeta.v === 1) {
          board.active = boardMeta.active ?? 0;
          board.nextPick = boardMeta.nextPick ?? 1;
          board.nextExclusion = boardMeta.nextExclusion ?? 1;
          board.sources = boardMeta.sources || [];
          board.picks = boardMeta.picks || [];
          board.exclusions = boardMeta.exclusions || [];
          board.createdAt = boardMeta.savedAt || now;
          board.updatedAt = boardMeta.savedAt || now;
        }
        const workspace = {
          v: 3,
          migrationDone: true,
          activeProjectId: projectId,
          activeBoardId: boardId,
        };
        const tx = db.transaction([META, PROJECTS, BOARDS, COMPARISONS], "readwrite");
        tx.objectStore(PROJECTS).put(project, projectId);
        tx.objectStore(BOARDS).put(board, boardId);
        for (const cid of comparisonIds) {
          const session = await storeGet(db, COMPARISONS, cid);
          if (session && session.v === 1) {
            session.projectId = projectId;
            tx.objectStore(COMPARISONS).put(session, cid);
          }
        }
        tx.objectStore(META).put(workspace, WORKSPACE_KEY);
        await txDone(tx);
      } finally {
        db.close();
      }
    })().catch((err) => {
      migrationPromise = null;
      throw err;
    });
    return migrationPromise;
  }

  async function getWorkspace() {
    await ensureMigrated();
    const db = await open();
    const ws = await metaGet(db, WORKSPACE_KEY);
    db.close();
    if (!ws?.migrationDone) throw new Error("Workspace not ready.");
    return ws;
  }

  async function loadBoardRecord(boardId) {
    const db = await open();
    const board = await storeGet(db, BOARDS, boardId);
    db.close();
    if (!board || board.v !== 1) return null;
    return board;
  }

  async function load() {
    const ws = await getWorkspace();
    const board = await loadBoardRecord(ws.activeBoardId);
    if (!board) return null;
    return {
      v: 1,
      savedAt: board.updatedAt,
      active: board.active,
      nextPick: board.nextPick,
      nextExclusion: board.nextExclusion ?? 1,
      sources: board.sources,
      picks: board.picks,
      exclusions: board.exclusions ?? [],
    };
  }

  async function readBlob(db, key) {
    return new Promise((resolve, reject) => {
      const req = db.transaction(BLOBS, "readonly").objectStore(BLOBS).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function loadWithBlobs(meta) {
    const db = await open();
    const blobs = new Map();
    for (const source of meta.sources) {
      const blob = await readBlob(db, source.key);
      if (!blob) {
        db.close();
        return null;
      }
      blobs.set(source.key, blob);
    }
    db.close();
    return blobs;
  }

  async function loadBoardWithBlobs(board) {
    return loadWithBlobs({
      sources: board.sources,
    });
  }

  async function saveMeta(meta) {
    return save(meta, {}, []);
  }

  async function save(meta, blobWrites = {}, blobDeletes = []) {
    const ws = await getWorkspace();
    const db = await open();
    const board = await storeGet(db, BOARDS, ws.activeBoardId);
    if (!board) {
      db.close();
      throw new Error("Active board missing.");
    }
    board.active = meta.active;
    board.nextPick = meta.nextPick;
    board.nextExclusion = meta.nextExclusion ?? board.nextExclusion ?? 1;
    board.sources = meta.sources;
    board.picks = meta.picks;
    board.exclusions = meta.exclusions ?? [];
    board.updatedAt = Date.now();
    const project = await storeGet(db, PROJECTS, board.projectId);
    if (project) {
      project.updatedAt = board.updatedAt;
      project.revision = (project.revision || 0) + 1;
    }
    const stores = [META, BLOBS, BOARDS];
    if (project) stores.push(PROJECTS);
    const tx = db.transaction(stores, "readwrite");
    const blobs = tx.objectStore(BLOBS);
    for (const key of blobDeletes) blobs.delete(key);
    for (const [key, blob] of Object.entries(blobWrites)) blobs.put(blob, key);
    tx.objectStore(BOARDS).put(board, board.id);
    if (project) tx.objectStore(PROJECTS).put(project, project.id);
    await txDone(tx);
    db.close();
  }

  async function clear() {
    const ws = await getWorkspace();
    const db = await open();
    const board = await storeGet(db, BOARDS, ws.activeBoardId);
    if (!board) {
      db.close();
      return;
    }
    const keys = board.sources.map((s) => s.key);
    board.sources = [];
    board.picks = [];
    board.exclusions = [];
    board.active = 0;
    board.nextPick = 1;
    board.nextExclusion = 1;
    board.updatedAt = Date.now();
    const tx = db.transaction([BOARDS, BLOBS], "readwrite");
    for (const key of keys) tx.objectStore(BLOBS).delete(key);
    tx.objectStore(BOARDS).put(board, board.id);
    await txDone(tx);
    db.close();
  }

  async function loadComparisonIndex() {
    await ensureMigrated();
    const db = await open();
    const index = await metaGet(db, COMPARISON_INDEX_KEY);
    db.close();
    return index || { v: 1, activeId: null, ids: [] };
  }

  async function saveComparisonSession(session, blobWrites = {}) {
    const ws = await getWorkspace();
    if (!session.projectId) session.projectId = ws.activeProjectId;
    const index = await loadComparisonIndex();
    index.v = 1;
    index.activeId = session.id;
    if (!index.ids.includes(session.id)) index.ids.push(session.id);
    const db = await open();
    const project = await storeGet(db, PROJECTS, session.projectId);
    if (project && !project.comparisonIds.includes(session.id)) {
      project.comparisonIds.push(session.id);
      project.updatedAt = Date.now();
      project.revision = (project.revision || 0) + 1;
    }
    const tx = db.transaction([META, BLOBS, COMPARISONS, PROJECTS], "readwrite");
    tx.objectStore(COMPARISONS).put(session, session.id);
    const blobs = tx.objectStore(BLOBS);
    for (const [key, blob] of Object.entries(blobWrites)) blobs.put(blob, key);
    tx.objectStore(META).put(index, COMPARISON_INDEX_KEY);
    if (project) tx.objectStore(PROJECTS).put(project, project.id);
    await txDone(tx);
    db.close();
  }

  async function loadComparisonSession(id) {
    const db = await open();
    const session = await storeGet(db, COMPARISONS, id);
    db.close();
    if (!session || session.v !== 1) return null;
    return session;
  }

  async function listComparisonSessionsForProject(projectId) {
    const index = await loadComparisonIndex();
    const out = [];
    for (const id of index.ids) {
      const s = await loadComparisonSession(id);
      if (s && s.projectId === projectId) out.push(s);
    }
    return out;
  }

  async function getBlob(key) {
    const db = await open();
    const blob = await readBlob(db, key);
    db.close();
    return blob;
  }

  async function listProjects({ includeArchived = false } = {}) {
    await ensureMigrated();
    const db = await open();
    const all = await storeGetAll(db, PROJECTS);
    db.close();
    return all
      .filter((p) => p && p.v === 1 && (includeArchived || !p.archivedAt))
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }

  async function getProject(id) {
    const db = await open();
    const p = await storeGet(db, PROJECTS, id);
    db.close();
    return p && p.v === 1 ? p : null;
  }

  async function saveProject(project) {
    if (!project?.id) throw new Error("Invalid project.");
    project.updatedAt = Date.now();
    const db = await open();
    const tx = db.transaction(PROJECTS, "readwrite");
    tx.objectStore(PROJECTS).put(project, project.id);
    await txDone(tx);
    db.close();
  }

  async function listBoardsForProject(projectId, { includeArchived = false } = {}) {
    const db = await open();
    const all = await storeGetAll(db, BOARDS);
    db.close();
    return all.filter(
      (b) =>
        b &&
        b.v === 1 &&
        b.projectId === projectId &&
        (includeArchived || !b.archivedAt),
    );
  }

  async function saveBoardRecord(board) {
    board.updatedAt = Date.now();
    const db = await open();
    const tx = db.transaction([BOARDS, PROJECTS], "readwrite");
    tx.objectStore(BOARDS).put(board, board.id);
    const project = await storeGet(db, PROJECTS, board.projectId);
    if (project) {
      if (!project.boardIds.includes(board.id)) project.boardIds.push(board.id);
      project.updatedAt = board.updatedAt;
      project.revision = (project.revision || 0) + 1;
      tx.objectStore(PROJECTS).put(project, project.id);
    }
    await txDone(tx);
    db.close();
  }

  async function setActiveProjectAndBoard(projectId, boardId) {
    const ws = await getWorkspace();
    ws.activeProjectId = projectId;
    ws.activeBoardId = boardId;
    const db = await open();
    const tx = db.transaction(META, "readwrite");
    tx.objectStore(META).put(ws, WORKSPACE_KEY);
    await txDone(tx);
    db.close();
  }

  async function createProject(name, opts = {}) {
    const now = Date.now();
    const project = {
      v: 1,
      id: crypto.randomUUID(),
      name: name || "Untitled project",
      description: opts.description || "",
      tags: opts.tags || [],
      objective: opts.objective || "",
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
      boardIds: [],
      comparisonIds: [],
      revision: 1,
      syncMeta: { lastSyncedAt: null, lastSyncedRevision: null },
    };
    const board = {
      v: 1,
      id: crypto.randomUUID(),
      projectId: project.id,
      name: opts.firstBoardName || "Main board",
      objective: "",
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
      active: 0,
      nextPick: 1,
      nextExclusion: 1,
      sources: [],
      picks: [],
      exclusions: [],
    };
    project.boardIds = [board.id];
    const db = await open();
    const tx = db.transaction([PROJECTS, BOARDS, META], "readwrite");
    tx.objectStore(PROJECTS).put(project, project.id);
    tx.objectStore(BOARDS).put(board, board.id);
    const ws = await new Promise((resolve, reject) => {
      const req = tx.objectStore(META).get(WORKSPACE_KEY);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
    if (ws) {
      ws.activeProjectId = project.id;
      ws.activeBoardId = board.id;
      tx.objectStore(META).put(ws, WORKSPACE_KEY);
    }
    await txDone(tx);
    db.close();
    return { project, board };
  }

  async function createBoardInProject(projectId, name = "Untitled board") {
    const now = Date.now();
    const board = {
      v: 1,
      id: crypto.randomUUID(),
      projectId,
      name,
      objective: "",
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
      active: 0,
      nextPick: 1,
      nextExclusion: 1,
      sources: [],
      picks: [],
      exclusions: [],
    };
    await saveBoardRecord(board);
    return board;
  }

  async function deleteProject(projectId) {
    const db = await open();
    const boards = (await storeGetAll(db, BOARDS)).filter((b) => b.projectId === projectId);
    const tx = db.transaction([PROJECTS, BOARDS, BLOBS, COMPARISONS, META], "readwrite");
    for (const b of boards) {
      for (const s of b.sources || []) tx.objectStore(BLOBS).delete(s.key);
      tx.objectStore(BOARDS).delete(b.id);
    }
    const project = await storeGet(db, PROJECTS, projectId);
    if (project?.comparisonIds) {
      const index = (await metaGet(db, COMPARISON_INDEX_KEY)) || { ids: [] };
      for (const cid of project.comparisonIds) {
        tx.objectStore(COMPARISONS).delete(cid);
        index.ids = index.ids.filter((x) => x !== cid);
      }
      tx.objectStore(META).put(index, COMPARISON_INDEX_KEY);
    }
    tx.objectStore(PROJECTS).delete(projectId);
    await txDone(tx);
    db.close();
  }

  async function cloneBoardIntoProject(oldBoard, projectId) {
    const db = await open();
    const keyMap = new Map();
    const blobWrites = {};
    for (const s of oldBoard.sources || []) {
      const blob = await readBlob(db, s.key);
      const newKey = crypto.randomUUID();
      keyMap.set(s.key, newKey);
      if (blob) blobWrites[newKey] = blob;
    }
    db.close();
    const sources = (oldBoard.sources || []).map((s) => ({
      name: s.name,
      type: s.type,
      key: keyMap.get(s.key) || crypto.randomUUID(),
    }));
    const board = {
      v: 1,
      id: crypto.randomUUID(),
      projectId,
      name: oldBoard.name,
      objective: oldBoard.objective || "",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      archivedAt: oldBoard.archivedAt,
      active: oldBoard.active ?? 0,
      nextPick: oldBoard.nextPick ?? 1,
      nextExclusion: oldBoard.nextExclusion ?? 1,
      sources,
      picks: (oldBoard.picks || []).map((p) => ({ ...p })),
      exclusions: (oldBoard.exclusions || []).map((e) => ({ ...e })),
    };
    const db2 = await open();
    const tx = db2.transaction([BOARDS, BLOBS, PROJECTS], "readwrite");
    for (const [key, blob] of Object.entries(blobWrites))
      tx.objectStore(BLOBS).put(blob, key);
    tx.objectStore(BOARDS).put(board, board.id);
    const project = await storeGet(db2, PROJECTS, projectId);
    if (project) {
      project.boardIds.push(board.id);
      project.updatedAt = Date.now();
      tx.objectStore(PROJECTS).put(project, projectId);
    }
    await txDone(tx);
    db2.close();
    return board;
  }

  async function duplicateProject(sourceId, newName) {
    const src = await getProject(sourceId);
    if (!src) throw new Error("Project not found.");
    const boards = await listBoardsForProject(sourceId, { includeArchived: true });
    const now = Date.now();
    const project = {
      v: 1,
      id: crypto.randomUUID(),
      name: newName || src.name + " copy",
      description: src.description,
      tags: [...src.tags],
      objective: src.objective,
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
      boardIds: [],
      comparisonIds: [],
      revision: 1,
      syncMeta: { lastSyncedAt: null, lastSyncedRevision: null },
    };
    const db = await open();
    const tx = db.transaction(PROJECTS, "readwrite");
    tx.objectStore(PROJECTS).put(project, project.id);
    await txDone(tx);
    db.close();
    for (const b of boards) {
      const cloned = await cloneBoardIntoProject(b, project.id);
      project.boardIds.push(cloned.id);
    }
    await saveProject(project);
    return project;
  }

  async function moveBoardToProject(boardId, targetProjectId) {
    const board = await loadBoardRecord(boardId);
    if (!board) throw new Error("Board not found.");
    const db = await open();
    const oldProject = await storeGet(db, PROJECTS, board.projectId);
    const newProject = await storeGet(db, PROJECTS, targetProjectId);
    if (!newProject) {
      db.close();
      throw new Error("Target project not found.");
    }
    board.projectId = targetProjectId;
    const tx = db.transaction([BOARDS, PROJECTS], "readwrite");
    if (oldProject) {
      oldProject.boardIds = oldProject.boardIds.filter((id) => id !== boardId);
      tx.objectStore(PROJECTS).put(oldProject, oldProject.id);
    }
    if (!newProject.boardIds.includes(boardId)) newProject.boardIds.push(boardId);
    newProject.updatedAt = Date.now();
    tx.objectStore(BOARDS).put(board, boardId);
    tx.objectStore(PROJECTS).put(newProject, targetProjectId);
    await txDone(tx);
    db.close();
  }

  async function buildProjectSnapshot(projectId) {
    const project = await getProject(projectId);
    if (!project) throw new Error("Project not found.");
    const boards = await listBoardsForProject(projectId, { includeArchived: true });
    const comparisons = await listComparisonSessionsForProject(projectId);
    const images = {};
    for (const board of boards) {
      for (const s of board.sources || []) {
        if (images[s.key]) continue;
        const blob = await getBlob(s.key);
        if (!blob) continue;
        const b64 = await new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => {
            const t = r.result;
            if (typeof t !== "string") return reject();
            resolve(t.split(",")[1]);
          };
          r.onerror = reject;
          r.readAsDataURL(blob);
        });
        images[s.key] = b64;
      }
    }
    for (const session of comparisons) {
      for (const pair of session.viewportPairs || []) {
        for (const key of [pair.referenceImageKey, pair.implementationImageKey]) {
          if (!key || images[key]) continue;
          const blob = await getBlob(key);
          if (!blob) continue;
          const b64 = await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => {
              const t = r.result;
              if (typeof t !== "string") return reject();
              resolve(t.split(",")[1]);
            };
            r.onerror = reject;
            r.readAsDataURL(blob);
          });
          images[key] = b64;
        }
      }
    }
    return {
      cherrypickProject: 1,
      exportedAt: Date.now(),
      project,
      boards,
      comparisons,
      images,
    };
  }

  async function listAllBoardIds() {
    await ensureMigrated();
    const db = await open();
    const boards = await storeGetAll(db, BOARDS);
    db.close();
    return boards.map((b) => b.id);
  }

  function bytesFromB64(b64, type) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: type || "image/png" });
  }

  async function applyProjectImport(snapshot) {
    await ensureMigrated();
    const db = await open();
    const existingProject = await storeGet(db, PROJECTS, snapshot.project.id);
    if (existingProject) {
      db.close();
      throw new Error("Project id already exists. Import as a copy instead.");
    }
    const boards = await storeGetAll(db, BOARDS);
    for (const b of snapshot.boards) {
      if (boards.some((x) => x.id === b.id)) {
        db.close();
        throw new Error("Board id conflict. Import as a copy instead.");
      }
    }
    const index = (await metaGet(db, COMPARISON_INDEX_KEY)) || {
      v: 1,
      activeId: null,
      ids: [],
    };
    const tx = db.transaction(
      [PROJECTS, BOARDS, BLOBS, COMPARISONS, META],
      "readwrite",
    );
    tx.objectStore(PROJECTS).put(snapshot.project, snapshot.project.id);
    for (const board of snapshot.boards) {
      tx.objectStore(BOARDS).put(board, board.id);
    }
    const blobs = tx.objectStore(BLOBS);
    for (const [key, b64] of Object.entries(snapshot.images || {})) {
      blobs.put(bytesFromB64(b64), key);
    }
    for (const session of snapshot.comparisons || []) {
      tx.objectStore(COMPARISONS).put(session, session.id);
      if (!index.ids.includes(session.id)) index.ids.push(session.id);
    }
    tx.objectStore(META).put(index, COMPARISON_INDEX_KEY);
    await txDone(tx);
    db.close();
    return snapshot.project.id;
  }

  async function importBoardIntoProject(projectId, boardRecord, blobEntries) {
    await ensureMigrated();
    const project = await getProject(projectId);
    if (!project) throw new Error("Project not found.");
    const db = await open();
    const existing = await storeGet(db, BOARDS, boardRecord.id);
    if (existing) {
      db.close();
      throw new Error("Board id already exists.");
    }
    const tx = db.transaction([BOARDS, BLOBS, PROJECTS], "readwrite");
    for (const { key, data, type } of blobEntries) {
      tx.objectStore(BLOBS).put(new Blob([data], { type }), key);
    }
    tx.objectStore(BOARDS).put(boardRecord, boardRecord.id);
    project.boardIds.push(boardRecord.id);
    project.updatedAt = Date.now();
    tx.objectStore(PROJECTS).put(project, projectId);
    await txDone(tx);
    db.close();
  }

  const api = {
    load,
    loadWithBlobs,
    loadBoardRecord,
    loadBoardWithBlobs,
    saveMeta,
    save,
    clear,
    loadComparisonIndex,
    saveComparisonSession,
    loadComparisonSession,
    listComparisonSessionsForProject,
    getBlob,
    getWorkspace,
    setActiveProjectAndBoard,
    listProjects,
    getProject,
    saveProject,
    listBoardsForProject,
    saveBoardRecord,
    createProject,
    createBoardInProject,
    deleteProject,
    duplicateProject,
    moveBoardToProject,
    buildProjectSnapshot,
    ensureMigrated,
    listAllBoardIds,
    applyProjectImport,
    importBoardIntoProject,
  };
  if (typeof globalThis !== "undefined") globalThis.CherryStorage = api;
  return api;
})();