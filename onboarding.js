"use strict";

const CherryOnboarding = (() => {
  const STORAGE_KEY = "cherrypick-onboarding-v1";
  const STEPS = [
    {
      id: 1,
      title: "Pick a detail",
      text: "Drag a box around what you want the AI to match. Use Ignore mode below the image to mark nav, footers, or other chrome it should not copy.",
      anchor: () => document.getElementById("stage"),
    },
    {
      id: 2,
      title: "Describe it",
      text: "Tell us what to keep.",
      anchor: () =>
        document.querySelector(".pick.tour-pick textarea") ||
        document.querySelector(".pick textarea"),
    },
    {
      id: 3,
      title: "Take the board",
      text: "Your references and notes become one image. Copy or download when you are ready, or choose Done.",
      anchor: () => document.getElementById("copy"),
      placement: "above",
    },
  ];

  let step = 0;
  let active = false;
  let autoStarted = false;
  let personalBackup = null;
  let tourPickId = null;
  let openInfo = null;
  let hooks = {};

  const $ = (id) => document.getElementById(id);

  function state() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return "skipped";
    }
  }

  function setState(value) {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {}
  }

  function shouldAutoStart(hasPersonalSave) {
    return !hasPersonalSave && !state();
  }

  function prefersReducedMotion() {
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function clearHighlights() {
    document.querySelectorAll(".tour-highlight, .tour-highlight-soft").forEach((el) => {
      el.classList.remove("tour-highlight", "tour-highlight-soft");
    });
  }

  function placeCard() {
    const card = $("tour-card");
    const stepDef = STEPS[step - 1];
    const anchor = stepDef?.anchor?.();
    if (!card || !anchor) return;
    clearHighlights();
    if (step === 3) {
      document.querySelector(".actions")?.classList.add("tour-highlight-soft");
      $("copy")?.classList.add("tour-highlight-soft");
      $("save")?.classList.add("tour-highlight-soft");
    } else anchor.classList.add("tour-highlight");
    anchor.scrollIntoView({
      block: "nearest",
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
    const rect = anchor.getBoundingClientRect();
    const margin = 10;
    const cardRect = card.getBoundingClientRect();
    const placeAbove = stepDef.placement === "above" || step === 3;
    let top = placeAbove
      ? rect.top - cardRect.height - margin
      : rect.bottom + margin;
    let left = Math.min(
      Math.max(margin, rect.left + rect.width / 2 - cardRect.width / 2),
      window.innerWidth - cardRect.width - margin,
    );
    if (!placeAbove && top + cardRect.height > window.innerHeight - margin)
      top = Math.max(margin, rect.top - cardRect.height - margin);
    if (placeAbove && top < margin) top = rect.bottom + margin;
    card.style.top = top + "px";
    card.style.left = left + "px";
  }

  function syncStepUi() {
    const root = $("tour-root");
    const done = $("tour-done");
    if (!root) return;
    if (!active) {
      root.hidden = true;
      document.body.classList.remove("tour-active");
      return;
    }
    root.hidden = false;
    document.body.classList.add("tour-active");
    if (step > 3) {
      $("tour-card").hidden = true;
      done.hidden = false;
      placeDone();
      return;
    }
    $("tour-card").hidden = false;
    done.hidden = true;
    const current = STEPS[step - 1];
    $("tour-indicator").textContent = step + " / 3";
    $("tour-title").textContent = current.title;
    $("tour-text").textContent = current.text;
    const cont = $("tour-continue");
    cont.hidden = step !== 2;
    cont.disabled = step !== 2 || !noteReady();
    const doneStep = $("tour-done-step");
    if (doneStep) doneStep.hidden = step !== 3;
    requestAnimationFrame(() => placeCard());
    if (step === 2) focusTourNote();
  }

  function placeDone() {
    const done = $("tour-done");
    const upload = document.querySelector(".upload");
    clearHighlights();
    upload?.classList.add("tour-highlight");
    if (!done || !upload) return;
    upload.scrollIntoView({
      block: "nearest",
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
    const rect = upload.getBoundingClientRect();
    const cardRect = done.getBoundingClientRect();
    const margin = 10;
    let top = rect.bottom + margin;
    let left = Math.min(
      Math.max(margin, rect.left),
      window.innerWidth - cardRect.width - margin,
    );
    if (top + cardRect.height > window.innerHeight - margin) {
      top = Math.max(margin, rect.top - cardRect.height - margin);
    }
    done.style.top = top + "px";
    done.style.left = left + "px";
  }

  function tourNoteEl() {
    return document.querySelector(".pick.tour-pick textarea");
  }

  function noteReady() {
    const el = tourNoteEl();
    return el && el.value.trim().length > 0;
  }

  function focusTourNote() {
    const el = tourNoteEl();
    if (!el) return;
    el.placeholder = "Use this layout, with our brand colors.";
    el.focus();
  }

  async function start({ fromPersonal = false } = {}) {
    if (active) return;
    personalBackup = fromPersonal ? hooks.capturePersonal?.() || null : null;
    await hooks.enterDemoTour?.(!!personalBackup);
    tourPickId = null;
    step = 1;
    active = true;
    autoStarted = !fromPersonal;
    syncStepUi();
    window.addEventListener("resize", onReflow);
    window.addEventListener("scroll", onReflow, true);
  }

  function onReflow() {
    if (!active) return;
    if (step > 3) placeDone();
    else placeCard();
  }

  function dismissUi() {
    active = false;
    step = 0;
    tourPickId = null;
    window.removeEventListener("resize", onReflow);
    window.removeEventListener("scroll", onReflow, true);
    clearHighlights();
    $("tour-root").hidden = true;
    $("tour-card").hidden = false;
    $("tour-done").hidden = true;
    document.body.classList.remove("tour-active");
    document.querySelectorAll(".pick.tour-pick").forEach((el) => {
      el.classList.remove("tour-pick");
    });
  }

  function finish(restored) {
    const backup = personalBackup;
    dismissUi();
    if (backup && hooks.restorePersonal) {
      hooks.restorePersonal(backup);
      personalBackup = null;
      return;
    }
    personalBackup = null;
    if (!restored && autoStarted) hooks.enterDemoFull?.();
  }

  function endForPersonalBoard() {
    if (!active) return;
    setState("complete");
    autoStarted = false;
    personalBackup = null;
    dismissUi();
  }

  function skip() {
    setState("skipped");
    finish(false);
  }

  function completeTour() {
    setState("complete");
    step = 4;
    syncStepUi();
  }

  function pickAdded(pick) {
    if (!active || step !== 1) return;
    pick.tour = true;
    tourPickId = pick.id;
    step = 2;
    hooks.render?.();
    syncStepUi();
  }

  function afterRender() {
    if (!active || tourPickId == null) return;
    for (const row of document.querySelectorAll(".pick")) {
      if (row.dataset.pickId === String(tourPickId)) row.classList.add("tour-pick");
    }
    if (step === 2) {
      const el = tourNoteEl();
      if (el) {
        el.placeholder = "Use this layout, with our brand colors.";
        el.addEventListener("input", onTourNote, { once: false });
      }
    }
  }

  function onTourNote() {
    if (step !== 2) return;
    $("tour-continue").disabled = !noteReady();
  }

  function continueStep2() {
    if (step !== 2 || !noteReady()) return;
    step = 3;
    syncStepUi();
  }

  function completeStep3() {
    if (!active || step !== 3) return;
    setState("complete");
    if (personalBackup) finish(false);
    else completeTour();
  }

  function exportSucceeded() {
    if (!active || step !== 3) return;
    completeStep3();
  }

  function bindInfoButtons() {
    document.querySelectorAll("[data-info]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleInfo(btn);
      });
    });
    document.addEventListener("click", (e) => {
      if (!openInfo) return;
      const btn = openInfo._infoBtn || openInfo.previousElementSibling;
      if (openInfo.contains(e.target) || btn === e.target || btn?.contains(e.target))
        return;
      closeInfo();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeInfo();
    });
  }

  function placeInfoPanel(btn, panel) {
    const margin = 8;
    const gap = 6;
    const br = btn.getBoundingClientRect();
    const height = panel.offsetHeight;
    const width = panel.offsetWidth;
    let top = br.bottom + gap;
    if (top + height > window.innerHeight - margin)
      top = br.top - height - gap;
    top = Math.max(margin, Math.min(top, window.innerHeight - height - margin));
    let left = br.left + br.width / 2 - width / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - width - margin));
    panel.style.top = top + "px";
    panel.style.left = left + "px";
  }

  function toggleInfo(btn) {
    const panel = btn.nextElementSibling;
    if (!panel?.classList.contains("info-panel")) return;
    const open = !panel.hidden;
    closeInfo();
    if (!open) {
      panel.hidden = false;
      panel.classList.add("info-panel-floating");
      btn.setAttribute("aria-expanded", "true");
      openInfo = panel;
      panel._infoBtn = btn;
      panel._reposition = () => placeInfoPanel(btn, panel);
      panel._reposition();
      window.addEventListener("resize", panel._reposition);
      window.addEventListener("scroll", panel._reposition, true);
      panel.focus();
    }
  }

  function closeInfo() {
    if (!openInfo) return;
    const btn = openInfo._infoBtn || openInfo.previousElementSibling;
    if (openInfo._reposition) {
      window.removeEventListener("resize", openInfo._reposition);
      window.removeEventListener("scroll", openInfo._reposition, true);
    }
    openInfo.classList.remove("info-panel-floating");
    openInfo.style.top = "";
    openInfo.style.left = "";
    openInfo.hidden = true;
    btn?.setAttribute("aria-expanded", "false");
    openInfo = null;
  }

  function init(h) {
    hooks = h;
    bindInfoButtons();
    $("tour-skip")?.addEventListener("click", skip);
    $("tour-continue")?.addEventListener("click", continueStep2);
    $("tour-done-step")?.addEventListener("click", completeStep3);
    $("tour-done-close")?.addEventListener("click", () => finish(false));
    const howLink = document.querySelector('a[href="/#how-it-works"], #how-it-works');
    howLink?.addEventListener("click", (e) => {
      const onHome =
        location.pathname === "/" ||
        location.pathname === "" ||
        location.pathname.endsWith("/index.html");
      if (!onHome) return;
      e.preventDefault();
      const fromPersonal = hooks.getBoardMode?.() === "personal";
      start({ fromPersonal });
    });
  }

  return {
    init,
    shouldAutoStart,
    start,
    pickAdded,
    afterRender,
    exportSucceeded,
    onTourNote,
    endForPersonalBoard,
  };
})();