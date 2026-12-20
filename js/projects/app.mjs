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
  listEl.classList.toggle("projects-grid", $("view-grid")?.getAttribute("aria-pressed") === "true");
  listEl.replaceChildren();
  if (!sorted.length) {
    const empty = document.createElement("div");
    empty.className = "projects-empty";
    empty.innerHTML =
      "<p>No projects yet.</p><p><a href=\"/\">Open the reference board</a> or create a project.</p>";
    listEl.append(empty);
    return;
  }
  for (const p of sorted) {
    const card = document.createElement("article");
    card.className = "project-card";
    const img = document.createElement("img");
    img.className = "project-thumb";
    img.alt = "";
    const url = await thumbForProject(p);
    if (url) img.src = url;
    const boards = await CherryStorage.listBoardsForProject(p.id);
    const comparisons = await CherryStorage.listComparisonSessionsForProject(p.id);
    const h = document.createElement("h2");
    h.textContent = p.name;
    const meta = document.createElement("p");
    meta.className = "project-meta";
    meta.textContent = `${boards.length} board(s) · ${comparisons.length} comparison(s) · ${new Date(p.updatedAt).toLocaleDateString()}`;
    const open = document.createElement("a");
    open.href = "/";
    open.textContent = "Open board";
    open.className = "btn-primary";
    open.onclick = async (e) => {
      e.preventDefault();
      const first = boards[0];
      if (!first) return;
      await CherryStorage.setActiveProjectAndBoard(p.id, first.id);
      location.href = "/";
    };
    const actions = document.createElement("div");
    actions.style.marginTop = "10px";
    actions.style.display = "flex";
    actions.style.flexWrap = "wrap";
    actions.style.gap = "6px";
    const dup = document.createElement("button");
    dup.type = "button";
    dup.textContent = "Duplicate";
    dup.onclick = async () => {
      await CherryStorage.duplicateProject(p.id);
      await render();
      status("Project duplicated.");
    };
    const arch = document.createElement("button");
    arch.type = "button";
    arch.textContent = p.archivedAt ? "Restore" : "Archive";
    arch.onclick = async () => {
      p.archivedAt = p.archivedAt ? null : Date.now();
      await CherryStorage.saveProject(p);
      await render();
    };
    const del = document.createElement("button");
    del.type = "button";
    del.textContent = "Delete";
    del.onclick = async () => {
      if (!confirm(`Delete “${p.name}” and all boards on this device?`)) return;
      await CherryStorage.deleteProject(p.id);
      await render();
    };
    const exp = document.createElement("button");
    exp.type = "button";
    exp.textContent = "Export";
    exp.onclick = async () => {
      const snap = await CherryStorage.buildProjectSnapshot(p.id);
      const blob = new Blob([JSON.stringify(snap)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${p.name.replace(/\s+/g, "-").slice(0, 40)}.cherrypick-project`;
      a.click();
    };
    actions.append(open, dup, arch, exp, del);
    card.append(img, h, meta, actions);
    if (p.description) {
      const d = document.createElement("p");
      d.textContent = p.description;
      card.insertBefore(d, meta);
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
    const list = $("project-list");
    if (list) list.className = "";
    void render();
  });
}

await CherryStorage.ensureMigrated();
bind();
await render();