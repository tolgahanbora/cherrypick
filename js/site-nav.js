"use strict";

function closeAllDropdowns(except) {
  document.querySelectorAll("[data-nav-dropdown]").forEach((root) => {
    if (root === except) return;
    const btn = root.querySelector("[data-nav-trigger]");
    const panel = root.querySelector("[data-nav-panel]");
    if (btn) btn.setAttribute("aria-expanded", "false");
    if (panel) panel.hidden = true;
  });
}

function initNav() {
  const toggle = document.querySelector("[data-nav-toggle]");
  const nav = document.querySelector("[data-site-nav]");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  document.querySelectorAll("[data-nav-dropdown]").forEach((root) => {
    const btn = root.querySelector("[data-nav-trigger]");
    const panel = root.querySelector("[data-nav-panel]");
    if (!btn || !panel) return;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = btn.getAttribute("aria-expanded") === "true";
      closeAllDropdowns(root);
      btn.setAttribute("aria-expanded", String(!open));
      panel.hidden = open;
    });
    panel.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => closeAllDropdowns(null));
    });
  });

  document.addEventListener("click", () => closeAllDropdowns(null));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeAllDropdowns(null);
      if (nav?.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle?.setAttribute("aria-expanded", "false");
      }
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initNav);
} else {
  initNav();
}