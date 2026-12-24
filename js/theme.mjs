const STORAGE_KEY = "cherrypick-theme-v1";

/** @returns {"light" | "dark"} */
export function systemTheme() {
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** @returns {"light" | "dark"} */
export function readStoredTheme() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {}
  return systemTheme();
}

/** @param {"light" | "dark"} theme */
export function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute(
      "content",
      theme === "dark" ? "#121211" : "#f8f7f3",
    );
  }
  const toggle = document.getElementById("theme-toggle");
  if (toggle) {
    const pressed = theme === "dark";
    toggle.setAttribute("aria-pressed", pressed ? "true" : "false");
    toggle.setAttribute(
      "aria-label",
      pressed ? "Switch to light theme" : "Switch to dark theme",
    );
  }
}

/** @param {"light" | "dark"} theme */
export function persistTheme(theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {}
  applyTheme(theme);
}

function initThemeToggle() {
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  applyTheme(readStoredTheme());
  btn.addEventListener("click", () => {
    const next =
      document.documentElement.getAttribute("data-theme") === "dark"
        ? "light"
        : "dark";
    persistTheme(next);
  });
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initThemeToggle);
  } else {
    initThemeToggle();
  }
}