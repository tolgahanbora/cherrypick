const HAS_BOARD_KEY = "cherrypick-has-board-v1";

export function markHasBoard() {
  try {
    localStorage.setItem(HAS_BOARD_KEY, "1");
  } catch {}
  document.documentElement.classList.add("board-returning");
}

export function showBoardToast(message) {
  let el = document.getElementById("board-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "board-toast";
    el.className = "cp-toast-inline";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.append(el);
  }
  el.textContent = message;
  el.hidden = false;
  clearTimeout(showBoardToast._timer);
  showBoardToast._timer = setTimeout(() => {
    el.hidden = true;
  }, 2800);
}

export function flashButtonLabel(button, copiedLabel, restoreLabel, ms = 2200) {
  if (!button) return;
  const prev = button.dataset.defaultLabel || button.textContent;
  button.dataset.defaultLabel = restoreLabel || prev;
  button.textContent = copiedLabel;
  button.disabled = true;
  clearTimeout(flashButtonLabel._timers?.get(button));
  const t = setTimeout(() => {
    button.textContent = button.dataset.defaultLabel;
    button.disabled = false;
  }, ms);
  if (!flashButtonLabel._timers) flashButtonLabel._timers = new WeakMap();
  flashButtonLabel._timers.set(button, t);
}

function wirePicksDrawer() {
  const panel = document.querySelector(".picks-panel");
  const toggle = document.getElementById("picks-drawer-toggle");
  if (!panel || !toggle) return;
  toggle.addEventListener("click", () => {
    const open = panel.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    document.documentElement.classList.toggle("picks-drawer-open", open);
  });
}

function wireTrySample() {
  const btn = document.getElementById("try-sample");
  if (!btn) return;
  btn.addEventListener("click", () => {
    window.CherryBoard?.loadSampleBoard?.();
  });
}

function wireStageModeHelp() {
  const help = document.getElementById("stage-mode-help");
  const ref = document.getElementById("stage-mode-reference");
  const ign = document.getElementById("stage-mode-ignore");
  if (!help || !ref || !ign) return;
  const copy = {
    reference:
      "Drag on the image to add picks — details the AI should match from this source.",
    ignore:
      "Drag on the active source to mark nav, footers, or chrome the AI should not copy.",
  };
  const sync = () => {
    const mode =
      ign.getAttribute("aria-pressed") === "true" ? "ignore" : "reference";
    help.textContent = copy[mode];
  };
  ref.addEventListener("click", sync);
  ign.addEventListener("click", sync);
  sync();
}

function init() {
  wirePicksDrawer();
  wireTrySample();
  wireStageModeHelp();
  window.CherryBoardUi = Object.freeze({
    markHasBoard,
    showBoardToast,
    flashButtonLabel,
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else init();