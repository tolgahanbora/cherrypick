"use strict";

const CherryWorkspaceBar = (() => {
  let wired = false;
  let personalMode = false;

  function setPersonalMode(on) {
    personalMode = !!on;
    const bar = document.getElementById("workspace-bar");
    if (bar && !personalMode) bar.hidden = true;
    else if (personalMode) void refresh();
  }

  async function refresh() {
    const bar = document.getElementById("workspace-bar");
    if (!personalMode || !bar || !window.CherryStorage?.getWorkspace) {
      if (bar) bar.hidden = true;
      return;
    }
    const ws = await CherryStorage.getWorkspace();
    const projectSel = document.getElementById("project-switcher");
    const boardSel = document.getElementById("board-switcher");
    if (!projectSel || !boardSel) return;
    const projects = await CherryStorage.listProjects({ includeArchived: false });
    projectSel.replaceChildren(
      ...projects.map((p) => {
        const o = document.createElement("option");
        o.value = p.id;
        o.textContent = p.name;
        o.selected = p.id === ws.activeProjectId;
        return o;
      }),
    );
    const boards = await CherryStorage.listBoardsForProject(ws.activeProjectId);
    boardSel.replaceChildren(
      ...boards.map((b) => {
        const o = document.createElement("option");
        o.value = b.id;
        o.textContent = b.archivedAt ? `${b.name} (archived)` : b.name;
        o.selected = b.id === ws.activeBoardId;
        return o;
      }),
    );
    bar.hidden = false;
  }

  function wire() {
    if (wired) return;
    wired = true;
    const projectSel = document.getElementById("project-switcher");
    const boardSel = document.getElementById("board-switcher");
    projectSel?.addEventListener("change", async () => {
      const id = projectSel.value;
      const boards = await CherryStorage.listBoardsForProject(id);
      if (!boards.length) return;
      if (window.CherryEditor?.switchBoard) {
        await window.CherryEditor.switchBoard(boards[0].id, id);
      }
      await refresh();
    });
    boardSel?.addEventListener("change", async () => {
      if (window.CherryEditor?.switchBoard) {
        await window.CherryEditor.switchBoard(boardSel.value);
      }
      await refresh();
    });
  }

  window.CherryWorkspaceBar = { refresh, wire, setPersonalMode };

  return { refresh, wire, setPersonalMode };
})();