(() => {
  if (window.__cherrypickCaptureActive) return;
  window.__cherrypickCaptureActive = true;

  const MIN = 5;
  let start = null;
  let rect = null;
  let pointerId = null;

  const root = document.createElement("div");
  root.id = "cherrypick-capture-root";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", "Cherrypick region capture");

  const dim = document.createElement("div");
  dim.className = "cherrypick-cap-dim";
  const box = document.createElement("div");
  box.className = "cherrypick-cap-rect";
  box.hidden = true;

  const panel = document.createElement("div");
  panel.className = "cherrypick-cap-panel";
  panel.innerHTML = `
    <h2>Select a region</h2>
    <p class="cherrypick-cap-hint">Drag to highlight an area. Press Escape to cancel.</p>
    <p class="cherrypick-cap-size" id="cherrypick-cap-size" aria-live="polite">0 × 0</p>
    <span class="cherrypick-cap-note-label">Note (optional)</span>
    <textarea id="cherrypick-cap-note" placeholder="Instruction for this capture" maxlength="1000" aria-label="Note"></textarea>
    <div class="cherrypick-cap-actions">
      <button type="button" id="cherrypick-cap-cancel">Cancel</button>
      <button type="button" class="primary" id="cherrypick-cap-ok" disabled>Use capture</button>
    </div>
  `;

  root.append(dim, box, panel);
  document.documentElement.append(root);

  const sizeEl = panel.querySelector("#cherrypick-cap-size");
  const noteEl = panel.querySelector("#cherrypick-cap-note");
  const okBtn = panel.querySelector("#cherrypick-cap-ok");
  const cancelBtn = panel.querySelector("#cherrypick-cap-cancel");

  function cleanup() {
    window.__cherrypickCaptureActive = false;
    root.remove();
    window.removeEventListener("keydown", onKey, true);
  }

  function updateRect(a, b) {
    const left = Math.min(a.x, b.x);
    const top = Math.min(a.y, b.y);
    const width = Math.abs(a.x - b.x);
    const height = Math.abs(a.y - b.y);
    rect = { left, top, width, height };
    box.hidden = false;
    Object.assign(box.style, {
      left: left + "px",
      top: top + "px",
      width: width + "px",
      height: height + "px",
    });
    sizeEl.textContent =
      Math.round(width) + " × " + Math.round(height) + " px";
    okBtn.disabled = width < MIN || height < MIN;
  }

  function point(e) {
    return { x: e.clientX, y: e.clientY };
  }

  function onKey(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      cancel();
    }
  }

  function cancel() {
    chrome.runtime.sendMessage({ type: "REGION_CAPTURE_CANCELLED" });
    cleanup();
  }

  async function confirm() {
    if (!rect || rect.width < MIN || rect.height < MIN) return;
    okBtn.disabled = true;
    root.dataset.hidden = "true";
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const selection = {
      rect,
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
      },
      devicePixelRatio: window.devicePixelRatio || 1,
    };
    try {
      const res = await chrome.runtime.sendMessage({
        type: "REGION_CAPTURE_CONFIRM",
        selection,
        note: noteEl.value || "",
        pageTitle: document.title,
        pageUrl: location.href,
      });
      if (!res?.ok && res?.payload) {
        await chrome.storage.session.set({ pendingDownload: res.payload });
      }
    } finally {
      cleanup();
    }
  }

  dim.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    pointerId = e.pointerId;
    start = point(e);
    dim.setPointerCapture(e.pointerId);
    updateRect(start, start);
  });

  dim.addEventListener("pointermove", (e) => {
    if (pointerId !== e.pointerId || !start) return;
    updateRect(start, point(e));
  });

  dim.addEventListener("pointerup", (e) => {
    if (pointerId !== e.pointerId) return;
    pointerId = null;
    dim.releasePointerCapture(e.pointerId);
    if (start) updateRect(start, point(e));
    noteEl.focus();
  });

  cancelBtn.addEventListener("click", cancel);
  okBtn.addEventListener("click", confirm);
  window.addEventListener("keydown", onKey, true);
})();