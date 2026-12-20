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

function normalizePath(pathname) {
  if (!pathname || pathname === "/index.html") return "/";
  if (pathname.endsWith("/index.html"))
    return pathname.slice(0, pathname.length - "/index.html".length) + "/";
  if (!pathname.endsWith("/") && !pathname.includes(".")) return `${pathname}/`;
  return pathname;
}

function setCurrentNavLinks() {
  const here = normalizePath(window.location.pathname);
  document.querySelectorAll("[data-nav-route]").forEach((link) => {
    const route = link.getAttribute("data-nav-route");
    if (route && normalizePath(route) === here) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
  document.querySelectorAll(".site-nav a[href^='/']").forEach((link) => {
    if (link.hasAttribute("data-nav-route")) return;
    try {
      const u = new URL(link.getAttribute("href"), window.location.origin);
      if (normalizePath(u.pathname) === here) link.setAttribute("aria-current", "page");
    } catch {}
  });
}

function initNav() {
  setCurrentNavLinks();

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
      if (!open) {
        panel.querySelector("a, button")?.focus();
      }
    });

    panel.addEventListener("keydown", (e) => {
      const links = [...panel.querySelectorAll("a")];
      if (!links.length) return;
      const i = links.indexOf(document.activeElement);
      if (e.key === "Escape") {
        e.preventDefault();
        btn.setAttribute("aria-expanded", "false");
        panel.hidden = true;
        btn.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        links[Math.min(i + 1, links.length - 1)]?.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        links[Math.max(i - 1, 0)]?.focus();
      } else if (e.key === "Home") {
        e.preventDefault();
        links[0]?.focus();
      } else if (e.key === "End") {
        e.preventDefault();
        links[links.length - 1]?.focus();
      }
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