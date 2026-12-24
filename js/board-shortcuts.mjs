function initShortcutsDialog() {
  const dialog = document.getElementById("shortcuts-dialog");
  const fab = document.getElementById("board-shortcuts-fab");
  if (!dialog) return;

  const open = () => {
    if (window.CherryModal) window.CherryModal.open(dialog);
    else if (typeof dialog.showModal === "function") dialog.showModal();
  };

  fab?.addEventListener("click", open);

  dialog.querySelector("[data-shortcuts-close]")?.addEventListener("click", () => {
    if (window.CherryModal) window.CherryModal.close(dialog);
    else dialog.close();
  });
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initShortcutsDialog);
  } else initShortcutsDialog();
}