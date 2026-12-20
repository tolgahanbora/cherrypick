"use strict";

const CherryModal = (() => {
  const lastFocus = new WeakMap();
  const registered = new WeakSet();

  function focusables(root) {
    return [
      ...root.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ].filter((el) => !el.hidden && el.getAttribute("aria-hidden") !== "true");
  }

  function setInert(on) {
    const main = document.querySelector("main");
    if (!main) return;
    if (on) {
      main.setAttribute("inert", "");
      main.setAttribute("aria-hidden", "true");
    } else {
      main.removeAttribute("inert");
      main.removeAttribute("aria-hidden");
    }
  }

  function open(dialog) {
    if (!dialog) return;
    lastFocus.set(dialog, document.activeElement);
    dialog.removeAttribute("hidden");
    document.body.classList.add("modal-open");
    setInert(true);
    const card = dialog.querySelector(".modal-card, .mcp-sync-card, .demo-video-card");
    const first = focusables(card || dialog)[0];
    (first || dialog.querySelector("button"))?.focus();
  }

  function close(dialog) {
    if (!dialog || dialog.hasAttribute("hidden")) return;
    dialog.setAttribute("hidden", "");
    document.body.classList.remove("modal-open");
    setInert(false);
    const prev = lastFocus.get(dialog);
    if (prev && typeof prev.focus === "function") prev.focus();
    lastFocus.delete(dialog);
  }

  function bind(dialog, options = {}) {
    if (!dialog || registered.has(dialog)) return;
    registered.add(dialog);
    const onClose = options.onClose;
    const closeSelector =
      options.closeSelector || "button[id$='-close'], [data-modal-close]";

    function handleClose() {
      close(dialog);
      onClose?.();
    }

    dialog.querySelectorAll(closeSelector).forEach((btn) => {
      btn.addEventListener("click", handleClose);
    });
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) handleClose();
    });

    dialog.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
        return;
      }
      if (e.key !== "Tab" || dialog.hasAttribute("hidden")) return;
      const card =
        dialog.querySelector(".modal-card, .mcp-sync-card, .demo-video-card") || dialog;
      const list = focusables(card);
      if (list.length < 2) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  return { bind, open, close };
})();

window.CherryModal = CherryModal;