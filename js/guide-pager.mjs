import { guideNeighbors } from "/lib/guides-nav.mjs";

function renderPager(slug) {
  const el = document.querySelector("[data-guide-pager]");
  if (!el) return;
  const { prev, next } = guideNeighbors(slug);
  if (!prev && !next) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.replaceChildren();
  if (prev) {
    const a = document.createElement("a");
    a.href = prev.href;
    a.innerHTML = `<span class="guide-pager-label">Previous</span>${prev.title}`;
    el.append(a);
  }
  if (next) {
    const a = document.createElement("a");
    a.href = next.href;
    a.style.marginLeft = prev ? "auto" : undefined;
    a.innerHTML = `<span class="guide-pager-label">Next</span>${next.title}`;
    el.append(a);
  }
}

function init() {
  const slug = document.body.dataset.guide;
  if (slug) renderPager(slug);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else init();