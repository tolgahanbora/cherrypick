"use strict";

/**
 * Click-to-load product demo (YouTube privacy-enhanced embed).
 * Config: /config/distribution.json
 */
(function () {
  const dialog = document.getElementById("demo-video-dialog");
  const trigger = document.getElementById("watch-demo");
  if (!dialog || !trigger) return;

  const stage = document.getElementById("demo-video-stage");
  const closeBtn = document.getElementById("demo-video-close");
  const externalLink = document.getElementById("demo-video-external");
  const titleEl = document.getElementById("demo-video-title");

  let config = null;
  let lastFocus = null;
  let loaded = false;

  function prefersReducedMotion() {
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  async function loadConfig() {
    if (config) return config;
    const res = await fetch("/config/distribution.json", { cache: "default" });
    if (!res.ok) throw new Error("Could not load demo configuration.");
    config = await res.json();
    return config;
  }

  function teardownIframe() {
    if (stage) stage.replaceChildren();
    loaded = false;
  }

  function mountThumbnail(v) {
    if (!stage) return;
    stage.replaceChildren();
    const wrap = document.createElement("button");
    wrap.type = "button";
    wrap.className = "demo-video-thumb";
    wrap.id = "demo-video-play";
    wrap.setAttribute("aria-label", `Play ${v.durationLabel} product demo on YouTube`);
    const img = document.createElement("img");
    img.src = v.thumbnailUrl;
    img.alt = "";
    img.width = 480;
    img.height = 360;
    img.loading = "lazy";
    img.decoding = "async";
    const label = document.createElement("span");
    label.className = "demo-video-play-label";
    label.textContent = `Play ${v.durationLabel} demo`;
    wrap.append(img, label);
    wrap.addEventListener("click", () => loadEmbed(v));
    stage.append(wrap);
  }

  function loadEmbed(v) {
    if (!stage || loaded) return;
    loaded = true;
    void window.CherryAnalytics?.track("demo_video_play_clicked");
    stage.replaceChildren();
    const iframe = document.createElement("iframe");
    iframe.title = v.title;
    iframe.src = `${v.embedPrivacyUrl}?autoplay=1&rel=0`;
    iframe.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    iframe.className = "demo-video-iframe";
    stage.append(iframe);
  }

  function openDialog() {
    lastFocus = document.activeElement;
    dialog.removeAttribute("hidden");
    document.body.classList.add("modal-open");
    closeBtn?.focus();
  }

  function closeDialog() {
    dialog.setAttribute("hidden", "");
    document.body.classList.remove("modal-open");
    teardownIframe();
    loadConfig()
      .then((c) => mountThumbnail(c.demoVideo))
      .catch(() => {});
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  trigger.addEventListener("click", async () => {
    try {
      const c = await loadConfig();
      const v = c.demoVideo;
      if (titleEl) titleEl.textContent = v.title;
      if (externalLink) {
        externalLink.href = v.watchUrl;
        externalLink.textContent = "Open on YouTube";
      }
      mountThumbnail(v);
      openDialog();
    } catch {
      window.open("https://www.youtube.com/watch?v=Wcply0JZdU0", "_blank", "noopener,noreferrer");
    }
  });

  closeBtn?.addEventListener("click", closeDialog);
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) closeDialog();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !dialog.hasAttribute("hidden")) {
      e.preventDefault();
      closeDialog();
    }
  });

  if (prefersReducedMotion()) {
    document.documentElement.classList.add("reduce-motion");
  }
})();