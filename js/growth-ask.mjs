import { GITHUB_REPOSITORY_URL } from "/lib/distribution.mjs";
import {
  shouldShowGrowthAsk,
  ASK_COMPLETED_KEY,
  ASK_DISMISS_KEY,
  ASK_LAST_SHOWN_KEY,
  EXPORT_FLAG_KEY,
} from "/lib/growth-ask.mjs";

function readInt(key, fallback = 0) {
  try {
    const v = localStorage.getItem(key);
    return v == null ? fallback : Number.parseInt(v, 10) || fallback;
  } catch {
    return fallback;
  }
}

function readBool(key) {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

function state() {
  return {
    completed: readBool(ASK_COMPLETED_KEY),
    dismissCount: readInt(ASK_DISMISS_KEY, 0),
    lastShownAt: (() => {
      try {
        const v = localStorage.getItem(ASK_LAST_SHOWN_KEY);
        return v == null ? null : Number(v);
      } catch {
        return null;
      }
    })(),
  };
}

function removeCard() {
  document.getElementById("growth-ask-card")?.remove();
}

function buildCard(phUrl) {
  if (document.getElementById("growth-ask-card")) return;
  const card = document.createElement("aside");
  card.id = "growth-ask-card";
  card.className = "cp-growth-ask";
  card.setAttribute("aria-live", "polite");
  card.innerHTML = `
    <p class="cp-growth-ask__text">Your prompt is ready to paste. If Cherrypick saved you time, a star or an upvote helps a lot.</p>
    <div class="cp-growth-ask__actions">
      <a class="cp-btn cp-btn--secondary cp-growth-ask__btn" data-growth-ask="github" href="${GITHUB_REPOSITORY_URL}" rel="noopener noreferrer" target="_blank">Star on GitHub</a>
      <a class="cp-btn cp-btn--secondary cp-growth-ask__btn" data-growth-ask="ph" href="${phUrl || "#"}" rel="noopener noreferrer" target="_blank">Upvote</a>
      <button type="button" class="cp-btn cp-btn--ghost cp-growth-ask__btn" data-growth-ask="dismiss">Dismiss</button>
    </div>`;
  document.body.append(card);

  card.querySelector('[data-growth-ask="github"]')?.addEventListener("click", () => {
    write(ASK_COMPLETED_KEY, "1");
    void window.CherryAnalytics?.track("github_star_click");
    removeCard();
  });
  card.querySelector('[data-growth-ask="ph"]')?.addEventListener("click", () => {
    write(ASK_COMPLETED_KEY, "1");
    void window.CherryAnalytics?.track("product_hunt_upvote_click");
    removeCard();
  });
  card.querySelector('[data-growth-ask="dismiss"]')?.addEventListener("click", () => {
    write(ASK_DISMISS_KEY, String(readInt(ASK_DISMISS_KEY, 0) + 1));
    removeCard();
  });
}

async function tryShow() {
  const s = state();
  if (
    !shouldShowGrowthAsk({
      exportJustSucceeded: true,
      completed: s.completed,
      dismissCount: s.dismissCount,
      lastShownAt: s.lastShownAt,
    })
  ) {
    return;
  }
  let phUrl = "";
  try {
    const res = await fetch("/config/distribution.json", { credentials: "same-origin" });
    if (res.ok) phUrl = (await res.json())?.productHunt?.listingUrl || "";
  } catch {}
  buildCard(phUrl);
  write(ASK_LAST_SHOWN_KEY, String(Date.now()));
}

function onExportSuccess() {
  write(EXPORT_FLAG_KEY, "1");
  void tryShow();
}

window.CherryGrowth = Object.freeze({
  onExportSuccess,
});

export { onExportSuccess };