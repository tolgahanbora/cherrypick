import { PROJECT_TEMPLATES, projectFromTemplate } from "/lib/workspace-model.mjs";
import {
  parseProjectSnapshotText,
  detectProjectImportConflicts,
  remapProjectSnapshotAsCopy,
  parseBoardBackupText,
  boardBackupToBoardRecord,
} from "/lib/project-import.mjs";

const $ = (id) => document.getElementById(id);

function status(msg) {
  const el = $("projects-status");
  if (el) el.textContent = msg;
}

async function thumbForProject(project) {
  const boards = await CherryStorage.listBoardsForProject(project.id);
  for (const b of boards) {
    const src = b.sources?.[0];
    if (!src?.key) continue;
    const blob = await CherryStorage.getBlob(src.key);
    if (blob) return URL.createObjectURL(blob);
  }
  return null;
}

function sortProjects(list, mode) {
  const copy = [...list];
  if (mode === "name") copy.sort((a, b) => a.name.localeCompare(b.name));
  else if (mode === "created")
    copy.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  else copy.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return copy;
}

async function render() {
  const q = ($("project-search")?.value || "").toLowerCase();
  const showArchived = $("show-archived")?.checked;
  const sortMode = $("project-sort")?.value || "updated";
  const listEl = $("project-list");
  if (!listEl) return;
  const projects = await CherryStorage.listProjects({ includeArchived: showArchived });
  const filtered = projects.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      (p.description || "").toLowerCase().includes(q) ||
      (p.tags || []).some((t) => t.toLowerCase().includes(q)),
  );
  const sorted = sortProjects(filtered, sortMode);
  const gridView = $("view-grid")?.getAttribute("aria-pressed") === "true";
  listEl.className = gridView ? "projects-grid" : "projects-list";
  listEl.replaceChildren();

  if (!projects.length) {
    const empty = document.createElement("div");
    empty.className = "cp-empty-state projects-empty";
    empty.innerHTML =
      "<strong>No projects on this device</strong><p>Group reference boards and comparisons by product or client.</p>";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cp-btn cp-btn-primary";
    btn.textContent = "Create your first project";
    btn.onclick = () => $("new-project")?.click();
    const actions = document.createElement("div");
    actions.className = "cp-empty-actions";
    actions.append(btn);
    empty.append(actions);
    listEl.append(empty);
    return;
  }

  if (!sorted.length) {
    const empty = document.createElement("div");
    empty.className = "cp-empty-state projects-empty";
    empty.innerHTML =
      "<strong>No matches</strong><p>Try another search term or show archived projects.</p>";
    listEl.append(empty);
    return;
  }

  for (const p of sorted) {
    const card = document.createElement("article");
    card.className = "project-card";
    const thumbWrap = document.createElement("div");
    thumbWrap.className = "project-thumb-wrap";
    const url = await thumbForProject(p);
    if (url) {
      const img = document.createElement("img");
      img.className = "project-thumb";
      img.alt = "";
      img.src = url;
      thumbWrap.append(img);
    } else {
      const ph = document.createElement("div");
      ph.className = "project-thumb project-thumb-placeholder";
      ph.setAttribute("aria-hidden", "true");
      ph.textContent = "No preview";
      thumbWrap.append(ph);
    }
    const boards = await CherryStorage.listBoardsForProject(p.id);
    const comparisons = await CherryStorage.listComparisonSessionsForProject(p.id);
    const h = document.createElement("h2");
    h.textContent = p.name;
    const meta = document.createElement("p");
    meta.className = "project-meta";
    meta.textContent = `${boards.length} board(s) · ${comparisons.length} comparison(s) · ${new Date(p.updatedAt).toLocaleDateString()}`;
    const primary = document.createElement("button");
    primary.type = "button";
    primary.className = "cp-btn cp-btn-primary";
    primary.textContent = "Open board";
    primary.onclick = async () => {
      const first = boards[0];
      if (!first) {
        status("This project has no boards yet. Open the reference board to add one.");
        return;
      }
      await CherryStorage.setActiveProjectAndBoard(p.id, first.id);
      location.href = "/";
    };
    const compare = document.createElement("a");
    compare.href = "/compare/";
    compare.className = "cp-btn cp-btn-secondary";
    compare.textContent = "Compare";
    compare.onclick = async (e) => {
      e.preventDefault();
      const ws = await CherryStorage.getWorkspace();
      const boardId = boards[0]?.id ?? ws.activeBoardId;
      await CherryStorage.setActiveProjectAndBoard(p.id, boardId);
      location.href = "/compare/";
    };
    const secondary = document.createElement("div");
    secondary.className = "project-card-secondary";
    const dup = document.createElement("button");
    dup.type = "button";
    dup.className = "cp-btn cp-btn-ghost";
    dup.textContent = "Duplicate";
    dup.onclick = async () => {
      await CherryStorage.duplicateProject(p.id);
      await render();
      status("Project duplicated.");
    };
    const exp = document.createElement("button");
    exp.type = "button";
    exp.className = "cp-btn cp-btn-ghost";
    exp.textContent = "Export";
    exp.onclick = async () => {
      const snap = await CherryStorage.buildProjectSnapshot(p.id);
      const blob = new Blob([JSON.stringify(snap)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${p.name.replace(/\s+/g, "-").slice(0, 40)}.cherrypick-project`;
      a.click();
    };
    secondary.append(dup, exp);
    const danger = document.createElement("div");
    danger.className = "project-card-row project-card-row--danger";
    const arch = document.createElement("button");
    arch.type = "button";
    arch.className = "cp-btn cp-btn-ghost";
    arch.textContent = p.archivedAt ? "Restore" : "Archive";
    arch.onclick = async () => {
      p.archivedAt = p.archivedAt ? null : Date.now();
      await CherryStorage.saveProject(p);
      await render();
    };
    const del = document.createElement("button");
    del.type = "button";
    del.className = "cp-btn cp-btn-danger";
    del.textContent = "Delete";
    del.onclick = async () => {
      if (!confirm(`Delete “${p.name}” and all boards on this device?`)) return;
      await CherryStorage.deleteProject(p.id);
      await render();
    };
    danger.append(arch, del);
    const primaryRow = document.createElement("div");
    primaryRow.className = "project-card-row project-card-row--primary";
    primaryRow.append(primary, compare);
    secondary.className = "project-card-row";
    const actions = document.createElement("footer");
    actions.className = "project-card-footer";
    actions.append(primaryRow, secondary, danger);
    const body = document.createElement("div");
    body.className = "project-card-body";
    body.append(h, meta);
    card.append(thumbWrap, body, actions);
    if (p.description) {
      const d = document.createElement("p");
      d.className = "project-desc";
      d.textContent = p.description;
      body.insertBefore(d, meta);
    }
    listEl.append(card);
  }
}

async function createFromTemplate() {
  const labels = PROJECT_TEMPLATES.map((t, i) => `${i + 1}. ${t.name}`).join("\n");
  const pick = prompt(`Template number:\n${labels}`);
  const idx = Number(pick) - 1;
  const t = PROJECT_TEMPLATES[idx];
  if (!t) return;
  const built = projectFromTemplate(t.id);
  if (!built) return;
  await CherryStorage.saveProject(built.project);
  for (const b of built.boards) await CherryStorage.saveBoardRecord(b);
  await CherryStorage.setActiveProjectAndBoard(
    built.project.id,
    built.boards[0].id,
  );
  await render();
  status(`Template “${t.name}” created.`);
}

async function importProjectFile(file) {
  if (!file) return;
  let snapshot;
  try {
    snapshot = parseProjectSnapshotText(await file.text());
  } catch (e) {
    status(e.message || "Invalid import.");
    return;
  }
  const projects = await CherryStorage.listProjects({ includeArchived: true });
  const boardIds = await CherryStorage.listAllBoardIds();
  const conflicts = detectProjectImportConflicts(snapshot, {
    projectIds: new Set(projects.map((p) => p.id)),
    boardIds: new Set(boardIds),
  });
  if (conflicts.hasConflict) {
    const ok = confirm(
      "This file conflicts with existing project or board IDs on this device.\n\nImport as a separate copy with new IDs?",
    );
    if (!ok) {
      status("Import cancelled.");
      return;
    }
    snapshot = remapProjectSnapshotAsCopy(snapshot);
  }
  try {
    const id = await CherryStorage.applyProjectImport(snapshot);
    await CherryStorage.setActiveProjectAndBoard(
      id,
      snapshot.project.boardIds[0],
    );
    await render();
    status(`Imported “${snapshot.project.name}”.`);
  } catch (e) {
    status(e.message || "Import failed.");
  }
}

async function importBoardFile(file) {
  const ws = await CherryStorage.getWorkspace();
  let payload;
  try {
    payload = parseBoardBackupText(await file.text());
  } catch (e) {
    status(e.message || "Invalid board backup.");
    return;
  }
  const boardId = crypto.randomUUID();
  const { board, blobEntries } = boardBackupToBoardRecord(
    payload,
    ws.activeProjectId,
    boardId,
    "Imported board",
  );
  try {
    await CherryStorage.importBoardIntoProject(ws.activeProjectId, board, blobEntries);
    await render();
    status("Board imported into active project.");
  } catch (e) {
    status(e.message || "Board import failed.");
  }
}

function bind() {
  $("import-project")?.addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    const name = (f?.name || "").toLowerCase();
    if (name.endsWith(".cherrypick") && !name.endsWith(".cherrypick-project")) {
      void importBoardFile(f);
      return;
    }
    void importProjectFile(f);
  });
  $("new-project")?.addEventListener("click", async () => {
    const name = prompt("Project name");
    if (!name?.trim()) return;
    await CherryStorage.createProject(name.trim());
    await render();
  });
  $("from-template")?.addEventListener("click", () => void createFromTemplate());
  $("project-search")?.addEventListener("input", () => void render());
  $("project-sort")?.addEventListener("change", () => void render());
  $("show-archived")?.addEventListener("change", () => void render());
  $("view-grid")?.addEventListener("click", () => {
    $("view-grid")?.setAttribute("aria-pressed", "true");
    $("view-list")?.setAttribute("aria-pressed", "false");
    void render();
  });
  $("view-list")?.addEventListener("click", () => {
    $("view-list")?.setAttribute("aria-pressed", "true");
    $("view-grid")?.setAttribute("aria-pressed", "false");
    void render();
  });
}

await CherryStorage.ensureMigrated();
bind();
await render();