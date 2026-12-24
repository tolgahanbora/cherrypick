const SHORTCUTS = [
  ["?", "Open this shortcuts reference"],
  ["R", "Reference drawing mode"],
  ["I", "Ignore drawing mode"],
  ["Esc", "Close open panel or dialog"],
];

function initShortcutsDialog() {
  const dialog = document.getElementById("shortcuts-dialog");
  const fab = document.getElementById("board-shortcuts-fab");
  if (!dialog || !fab) return;

  fab.addEventListener("click", () => {
    if (typeof dialog.showModal === "function") dialog.showModal();
  });

  dialog.querySelector("[data-shortcuts-close]")?.addEventListener("click", () => {
    dialog.close();
  });

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = e.target?.tagName;
    const typing =
      tag === "INPUT" || tag === "TEXTAREA" || e.target?.isContentEditable;
    if (e.key === "?" && !typing) {
      e.preventDefault();
      if (typeof dialog.showModal === "function") dialog.showModal();
      return;
    }
    if (typing) return;
    if (e.key === "r" || e.key === "R") window.CherryBoard?.setStageMode?.("reference");
    if (e.key === "i" || e.key === "I") window.CherryBoard?.setStageMode?.("ignore");
  });
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initShortcutsDialog);
  } else initShortcutsDialog();
}