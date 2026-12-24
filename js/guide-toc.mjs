function buildAutoToc(nav) {
  const sections = document.querySelectorAll(".doc-section[id], .guide-article > section[id]");
  if (!sections.length) return;
  const ul = document.createElement("ul");
  for (const sec of sections) {
    const h = sec.querySelector("h2[id], h2");
    if (!h) continue;
    const id = sec.id || h.id;
    if (!id) continue;
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = `#${id}`;
    a.textContent = h.textContent?.trim() || id;
    li.append(a);
    ul.append(li);
  }
  if (!ul.children.length) return;
  if (!nav.querySelector("strong")) {
    const strong = document.createElement("strong");
    strong.textContent = "On this page";
    nav.prepend(strong);
  }
  nav.append(ul);
}

function wireScrollspy(nav) {
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  if (!links.length) return;
  const byId = new Map();
  for (const a of links) {
    const id = a.getAttribute("href")?.slice(1);
    if (id) byId.set(id, a);
  }
  const headings = [...byId.keys()]
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  if (!headings.length) return;

  const setActive = (id) => {
    for (const a of links) a.classList.toggle("is-active", a.getAttribute("href") === `#${id}`);
  };

  if (!("IntersectionObserver" in window)) return;
  const visible = new Map();
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.set(e.target.id, e.intersectionRatio);
        else visible.delete(e.target.id);
      }
      let best = null;
      let bestRatio = 0;
      for (const [id, ratio] of visible) {
        if (ratio >= bestRatio) {
          bestRatio = ratio;
          best = id;
        }
      }
      if (best) setActive(best);
    },
    { rootMargin: "-20% 0px -60% 0px", threshold: [0, 0.1, 0.25, 0.5] },
  );
  for (const el of headings) io.observe(el);
}

function init() {
  for (const pre of document.querySelectorAll("pre.code-block")) {
    if (!pre.hasAttribute("tabindex")) pre.setAttribute("tabindex", "0");
  }
  const nav =
    document.querySelector(".guide-sidebar .guide-toc") ||
    document.querySelector(".guide-toc");
  if (!nav) return;
  if (nav.hasAttribute("data-guide-toc-auto")) buildAutoToc(nav);
  wireScrollspy(nav);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else init();