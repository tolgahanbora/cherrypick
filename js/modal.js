"use strict";

/**
 * Shared modal helper for capture, tokens, and other editor dialogs.
 */
window.CherryModal = (() => {
  const openStack = [];
  let focusBefore = null;

  function isDialog(el) {
    return el && el.tagName === "DIALOG";
  }

  function isOpen(el) {
    if (!el) return false;
    if (isDialog(el)) return el.open;
    return !el.hidden && !el.hasAttribute("hidden");
  }

  function open(el) {
    if (!el || isOpen(el)) return;
    focusBefore = document.activeElement;
    if (isDialog(el)) {
      if (typeof el.showModal === "function") el.showModal();
    } else {
      el.removeAttribute("hidden");
      el.hidden = false;
    }
    document.body.classList.add("modal-open");
    openStack.push(el);
    const card = el.querySelector(".modal-card");
    const focusable = el.querySelector(
      "button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled])",
    );
    (focusable || card || el).focus?.();
  }

  function close(el) {
    if (!el) return;
    if (isDialog(el)) {
      if (typeof el.close === "function") el.close();
    } else {
      el.setAttribute("hidden", "");
      el.hidden = true;
    }
    const i = openStack.indexOf(el);
    if (i >= 0) openStack.splice(i, 1);
    if (!openStack.length) document.body.classList.remove("modal-open");
    if (focusBefore && typeof focusBefore.focus === "function") {
      try {
        focusBefore.focus();
      } catch {}
    }
    focusBefore = null;
  }

  function bind(el) {
    if (!el || el.dataset.cherryModalBound === "1") return;
    el.dataset.cherryModalBound = "1";
    el.addEventListener("click", (e) => {
      if (e.target === el) close(el);
    });
    if (isDialog(el)) {
      el.addEventListener("close", () => {
        const i = openStack.indexOf(el);
        if (i >= 0) openStack.splice(i, 1);
        if (!openStack.length) document.body.classList.remove("modal-open");
      });
    }
  }

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !openStack.length) return;
    const top = openStack[openStack.length - 1];
    if (top && isOpen(top)) close(top);
  });

  return { open, close, bind, isOpen };
})();