const STORAGE_KEY = "cherrypick-theme-v1";

const PAGE_BG = { light: "#f8f7f3", dark: "#121211" };
const REVEAL_GLOW = {
  toDark: "rgba(110, 82, 168, 0.45)",
  toLight: "rgba(255, 186, 96, 0.5)",
};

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
    meta.setAttribute("content", PAGE_BG[theme]);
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

/** @param {MouseEvent} event */
function setRevealOrigin(event) {
  const root = document.documentElement;
  const toggle = document.getElementById("theme-toggle");
  const rect = toggle?.getBoundingClientRect();
  const x =
    event.clientX ??
    (rect ? rect.left + rect.width / 2 : window.innerWidth / 2);
  const y =
    event.clientY ??
    (rect ? rect.top + rect.height / 2 : window.innerHeight / 2);
  const r =
    Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    ) + 48;
  root.style.setProperty("--theme-reveal-x", `${x}px`);
  root.style.setProperty("--theme-reveal-y", `${y}px`);
  root.style.setProperty("--theme-reveal-r", `${r}px`);
}

/** @param {"light" | "dark"} next */
function setRevealGlow(next) {
  document.documentElement.style.setProperty(
    "--theme-reveal-glow",
    next === "dark" ? REVEAL_GLOW.toDark : REVEAL_GLOW.toLight,
  );
}

function clearRevealVars() {
  const root = document.documentElement;
  root.classList.remove("theme-reveal-active");
  for (const key of [
    "--theme-reveal-x",
    "--theme-reveal-y",
    "--theme-reveal-r",
    "--theme-reveal-glow",
  ]) {
    root.style.removeProperty(key);
  }
}

function prefersReducedMotion() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** @param {"light" | "dark"} next @param {MouseEvent} event */
function revealWithViewTransition(next, event) {
  const root = document.documentElement;
  setRevealOrigin(event);
  setRevealGlow(next);
  root.classList.add("theme-reveal-active");

  const transition = document.startViewTransition(() => {
    persistTheme(next);
  });

  transition.finished.finally(clearRevealVars);
  transition.ready.catch(clearRevealVars);
}

/** @param {"light" | "dark"} next @param {MouseEvent} event */
function revealWithOverlay(next, event) {
  const current =
    document.documentElement.getAttribute("data-theme") === "dark"
      ? "dark"
      : "light";
  setRevealOrigin(event);
  setRevealGlow(next);

  const shell = document.createElement("div");
  shell.className = "theme-reveal-shell";
  shell.setAttribute("aria-hidden", "true");

  const glow = document.createElement("div");
  glow.className = "theme-reveal-shell__glow";

  const veil = document.createElement("div");
  veil.className = "theme-reveal-shell__veil";
  veil.style.background = PAGE_BG[current];

  shell.append(glow, veil);
  document.documentElement.classList.add("theme-reveal-active");
  document.body.append(shell);

  persistTheme(next);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => shell.classList.add("is-active"));
  });

  const done = () => {
    shell.remove();
    clearRevealVars();
  };
  shell.addEventListener("animationend", done, { once: true });
  setTimeout(done, 1400);
}

/** @param {"light" | "dark"} next @param {MouseEvent} event */
export function transitionTheme(next, event) {
  if (prefersReducedMotion()) {
    persistTheme(next);
    return;
  }
  if (typeof document.startViewTransition === "function") {
    revealWithViewTransition(next, event);
    return;
  }
  revealWithOverlay(next, event);
}

function initThemeToggle() {
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  applyTheme(readStoredTheme());
  btn.addEventListener("click", (event) => {
    const next =
      document.documentElement.getAttribute("data-theme") === "dark"
        ? "light"
        : "dark";
    transitionTheme(next, event);
  });
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initThemeToggle);
  } else {
    initThemeToggle();
  }
}