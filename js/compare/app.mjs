import {
  createSession,
  newImageKey,
  newReviewRegion,
  COMPARISON_EXPORT_FORMAT,
} from "/lib/compare-session.mjs";
import {
  computePixelDiff,
  imageToImageData,
  applyAlignmentDraw,
} from "/lib/pixel-diff.mjs";
import { buildReviewBriefMarkdown, tokenCompareForPair } from "/lib/review-brief.mjs";

const $ = (id) => document.getElementById(id);
const imageCache = new Map();
let session = null;
let blinkTimer = null;
let heatmap = null;
let persistTimer = null;

function status(msg) {
  const el = $("compare-status");
  if (el) el.textContent = msg;
}

function activePair() {
  return session.viewportPairs.find((p) => p.id === session.activeViewportId);
}

async function loadImage(key) {
  if (!key) return null;
  if (imageCache.has(key)) return imageCache.get(key);
  const blob = await CherryStorage.getBlob(key);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  const img = new Image();
  await new Promise((res, rej) => {
    img.onload = () => res();
    img.onerror = rej;
    img.src = url;
  });
  imageCache.set(key, img);
  return img;
}

async function setImage(side, blob) {
  const pair = activePair();
  const key = newImageKey();
  const field = side === "ref" ? "referenceImageKey" : "implementationImageKey";
  pair[field] = key;
  session.updatedAt = Date.now();
  clearTimeout(persistTimer);
  try {
    await CherryStorage.saveComparisonSession(session, { [key]: blob });
  } catch {
    status("Could not save comparison session locally.");
    return;
  }
  imageCache.delete(key);
  await render();
}

async function persist(blobWrites = {}) {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(async () => {
    try {
      await CherryStorage.saveComparisonSession(session, blobWrites);
    } catch {
      status("Could not save comparison session locally.");
    }
  }, 120);
}

function schedulePersistNow(blobWrites) {
  clearTimeout(persistTimer);
  void CherryStorage.saveComparisonSession(session, blobWrites);
}

async function initSession() {
  const index = await CherryStorage.loadComparisonIndex();
  if (index.activeId) {
    const loaded = await CherryStorage.loadComparisonSession(index.activeId);
    if (loaded) {
      session = loaded;
      return;
    }
  }
  session = createSession();
  try {
    const ws = await CherryStorage.getWorkspace();
    session.projectId = ws.activeProjectId;
  } catch {}
  await CherryStorage.saveComparisonSession(session, {});
}

function syncModeControls() {
  const mode = session.comparisonSettings.mode;
  const blink = session.comparisonSettings.blinkEnabled;
  document.querySelectorAll(".mode-control").forEach((el) => {
    const modes = (el.getAttribute("data-show-mode") || "").split(/\s+/);
    const show = modes.includes(mode) || (blink && modes.includes("blink"));
    el.hidden = !show;
  });
}

async function showProjectContext() {
  const el = $("compare-project");
  if (!el || !session?.projectId) {
    if (el) el.textContent = "";
    return;
  }
  try {
    const projects = await CherryStorage.listProjects({ includeArchived: true });
    const p = projects.find((x) => x.id === session.projectId);
    el.textContent = p ? `Active project: ${p.name}` : "";
  } catch {
    el.textContent = "";
  }
}

function renderViewportTabs() {
  const root = $("viewport-tabs");
  const panel = $("compare-workspace");
  root.replaceChildren(
    ...session.viewportPairs.map((p) => {
      const b = document.createElement("button");
      b.type = "button";
      b.role = "tab";
      b.id = `viewport-tab-${p.id}`;
      b.setAttribute("aria-controls", "compare-workspace");
      b.textContent = p.label;
      const active = p.id === session.activeViewportId;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
      b.tabIndex = active ? 0 : -1;
      b.onclick = () => {
        session.activeViewportId = p.id;
        heatmap = null;
        void render();
        void persist();
      };
      return b;
    }),
  );
  if (panel) panel.setAttribute("aria-labelledby", `viewport-tab-${session.activeViewportId}`);
}

function dimensionWarning(refImg, implImg) {
  const dw = $("dim-warning");
  if (!refImg || !implImg) {
    dw.hidden = true;
    return false;
  }
  const ar1 = refImg.naturalWidth / refImg.naturalHeight;
  const ar2 = implImg.naturalWidth / implImg.naturalHeight;
  const mismatch = Math.abs(ar1 - ar2) > 0.08;
  dw.hidden = !mismatch;
  if (mismatch)
    dw.textContent =
      "Reference and implementation differ in aspect ratio or size. Align manually before trusting pixel diff.";
  return mismatch;
}

async function renderCanvas() {
  const canvas = $("compare-canvas");
  const pair = activePair();
  const refImg = await loadImage(pair.referenceImageKey);
  const implImg = await loadImage(pair.implementationImageKey);
  const labels = $("effective-res");
  const pw = $("pair-warning");
  const empty = $("compare-empty");
  const stageWrap = $("compare-stage-wrap");
  if (!refImg || !implImg) {
    const neither = !refImg && !implImg;
    if (empty) {
      empty.hidden = !neither;
      empty.setAttribute("aria-hidden", neither ? "false" : "true");
    }
    if (stageWrap) stageWrap.classList.toggle("is-empty", neither);
    if (pw) {
      pw.hidden = neither;
      if (!neither) {
        pw.textContent = refImg
          ? "Add an implementation image for this viewport."
          : "Add a reference image for this viewport.";
      }
    }
    canvas.height = 200;
    canvas.width = 400;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle =
      getComputedStyle(document.documentElement).getPropertyValue("--cp-bg-muted").trim() ||
      "#eeede7";
    ctx.fillRect(0, 0, 400, 200);
    if (labels) labels.textContent = "";
    return;
  }
  if (empty) {
    empty.hidden = true;
    empty.setAttribute("aria-hidden", "true");
  }
  stageWrap?.classList.remove("is-empty");
  if (pw) pw.hidden = true;
  const mismatch = dimensionWarning(refImg, implImg);
  const wrap = canvas.parentElement;
  const cw = Math.max(320, wrap.clientWidth - 4);
  const ch = Math.min(520, Math.max(280, Math.round(cw * 0.56)));
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#eeede7";
  ctx.fillRect(0, 0, cw, ch);
  const mode = session.comparisonSettings.mode;
  const s = session.comparisonSettings;
  const refA = pair.alignment.reference;
  const implA = pair.alignment.implementation;
  $("ref-scale").value = refA.scale;
  $("impl-scale").value = implA.scale;

  if (mode === "side") {
    const half = cw / 2;
    ctx.fillStyle = "#20211e";
    ctx.font = "12px sans-serif";
    ctx.fillText("Reference", 8, 16);
    ctx.fillText("Implementation", half + 8, 16);
    applyAlignmentDraw(ctx, refImg, half - 8, ch - 24, refA, refA.offsetX, refA.offsetY, refA.scale);
    ctx.save();
    ctx.beginPath();
    ctx.rect(half, 0, half, ch);
    ctx.clip();
    applyAlignmentDraw(ctx, implImg, half, ch - 24, implA, implA.offsetX, implA.offsetY, implA.scale);
    ctx.restore();
    ctx.strokeStyle = "#cac9bf";
    ctx.beginPath();
    ctx.moveTo(half, 0);
    ctx.lineTo(half, ch);
    ctx.stroke();
  } else if (mode === "overlay") {
    applyAlignmentDraw(ctx, refImg, cw, ch, refA, refA.offsetX, refA.offsetY, refA.scale);
    ctx.globalAlpha = s.overlayOpacity;
    applyAlignmentDraw(ctx, implImg, cw, ch, implA, implA.offsetX, implA.offsetY, implA.scale);
    ctx.globalAlpha = 1;
  } else if (mode === "slider") {
    const cut = cw * s.sliderPosition;
    applyAlignmentDraw(ctx, refImg, cw, ch, refA, refA.offsetX, refA.offsetY, refA.scale);
    ctx.save();
    ctx.beginPath();
    ctx.rect(cut, 0, cw - cut, ch);
    ctx.clip();
    applyAlignmentDraw(ctx, implImg, cw, ch, implA, implA.offsetX, implA.offsetY, implA.scale);
    ctx.restore();
    ctx.strokeStyle = "#a72e41";
    ctx.beginPath();
    ctx.moveTo(cut, 0);
    ctx.lineTo(cut, ch);
    ctx.stroke();
  } else if (mode === "diff") {
    applyAlignmentDraw(ctx, refImg, cw, ch, refA, refA.offsetX, refA.offsetY, refA.scale);
    if (heatmap) {
      const tmp = document.createElement("canvas");
      tmp.width = heatmap.width;
      tmp.height = heatmap.height;
      tmp.getContext("2d").putImageData(
        new ImageData(heatmap.heatmapData, heatmap.width, heatmap.height),
        0,
        0,
      );
      ctx.globalAlpha = s.diffOverlayOpacity ?? 0.65;
      ctx.drawImage(tmp, 0, 0, cw, ch);
      ctx.globalAlpha = 1;
    } else if (mismatch) {
      ctx.fillStyle = "#20211e";
      ctx.font="14px sans-serif";
      ctx.fillText("Fix alignment / dimensions, then Compute pixel diff.", 12, 40);
    }
  }
  labels.textContent = `Reference ${refImg.naturalWidth}×${refImg.naturalHeight} · Implementation ${implImg.naturalWidth}×${implImg.naturalHeight}`;
  const stats = $("diff-stats");
  if (pair.diffStats)
    stats.textContent = `Changed pixels: ${pair.diffStats.changedPixels} (${(pair.diffStats.changedRatio * 100).toFixed(2)}% of compared area — not a design score)`;
  else stats.textContent = "";
}

let blinkShowRef = true;
function stopBlink() {
  if (blinkTimer) clearInterval(blinkTimer);
  blinkTimer = null;
  session.comparisonSettings.blinkEnabled = false;
  $("blink-toggle")?.setAttribute("aria-pressed", "false");
  syncModeControls();
}
function startBlink() {
  stopBlink();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    status("Blink disabled — reduced motion is on.");
    return;
  }
  session.comparisonSettings.blinkEnabled = true;
  $("blink-toggle")?.setAttribute("aria-pressed", "true");
  syncModeControls();
  blinkTimer = setInterval(async () => {
    blinkShowRef = !blinkShowRef;
    session.comparisonSettings.mode = "overlay";
    session.comparisonSettings.overlayOpacity = blinkShowRef ? 1 : 1;
    const canvas = $("compare-canvas");
    const pair = activePair();
    const refImg = await loadImage(pair.referenceImageKey);
    const implImg = await loadImage(pair.implementationImageKey);
    if (!refImg || !implImg) return;
    const ctx = canvas.getContext("2d");
    const cw = canvas.width;
    const ch = canvas.height;
    ctx.fillStyle = "#eeede7";
    ctx.fillRect(0, 0, cw, ch);
    const img = blinkShowRef ? refImg : implImg;
    const al = blinkShowRef ? pair.alignment.reference : pair.alignment.implementation;
    applyAlignmentDraw(ctx, img, cw, ch, al, al.offsetX, al.offsetY, al.scale);
  }, session.comparisonSettings.blinkIntervalMs || 1200);
}

async function render() {
  await showProjectContext();
  renderViewportTabs();
  renderReviewList();
  syncModeControls();
  await renderCanvas();
}

function renderReviewList() {
  const pair = activePair();
  const list = $("review-list");
  const empty = $("review-empty");
  const regions = session.reviewRegions.filter((r) => r.viewportPairId === pair.id);
  if (empty) empty.hidden = regions.length > 0;
  list.replaceChildren(
    ...regions.map((r) => {
      const div = document.createElement("div");
      div.className = "review-item";
      const title = document.createElement("input");
      title.type = "text";
      title.className = "review-field";
      title.value = r.title || "";
      title.setAttribute("aria-label", "Region title");
      title.oninput = () => {
        r.title = title.value;
        session.updatedAt = Date.now();
        void persist();
      };
      const row = document.createElement("div");
      row.className = "review-meta-row";
      const pri = document.createElement("select");
      pri.setAttribute("aria-label", "Priority");
      for (const v of ["Low", "Medium", "High"]) {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = v;
        if (r.priority === v) o.selected = true;
        pri.append(o);
      }
      pri.onchange = () => {
        r.priority = pri.value;
        session.updatedAt = Date.now();
        void persist();
      };
      const st = document.createElement("select");
      st.setAttribute("aria-label", "Status");
      for (const v of ["Open", "In progress", "Done"]) {
        const o = document.createElement("option");
        o.value = v;
        o.textContent = v;
        if (r.status === v) o.selected = true;
        st.append(o);
      }
      st.onchange = () => {
        r.status = st.value;
        session.updatedAt = Date.now();
        void persist();
      };
      row.append(pri, st);
      const note = document.createElement("textarea");
      note.rows = 2;
      note.placeholder = "Notes for handoff";
      note.value = r.notes || "";
      note.oninput = () => {
        r.notes = note.value;
        session.updatedAt = Date.now();
        void persist();
      };
      const del = document.createElement("button");
      del.type = "button";
      del.className = "cp-btn cp-btn-ghost";
      del.textContent = "Remove";
      del.onclick = () => {
        session.reviewRegions = session.reviewRegions.filter((x) => x.id !== r.id);
        void render();
        void persist();
      };
      div.append(title, row, note, del);
      return div;
    }),
  );
}

function escapeHtml(t) {
  return String(t).replace(/</g, "&lt;");
}

async function computeDiff() {
  const pair = activePair();
  const refImg = await loadImage(pair.referenceImageKey);
  const implImg = await loadImage(pair.implementationImageKey);
  if (!refImg || !implImg) return;
  const refData = imageToImageData(refImg);
  const implData = imageToImageData(implImg);
  if (refData.width !== implData.width || refData.height !== implData.height) {
    status("Resampling implementation to reference dimensions for diff.");
    const c = document.createElement("canvas");
    c.width = refData.width;
    c.height = refData.height;
    c.getContext("2d").drawImage(implImg, 0, 0, c.width, c.height);
    const implResampled = c.getContext("2d").getImageData(0, 0, c.width, c.height);
    heatmap = computePixelDiff(refData, implResampled, {
      threshold: session.comparisonSettings.diffThreshold,
    });
  } else {
    heatmap = computePixelDiff(refData, implData, {
      threshold: session.comparisonSettings.diffThreshold,
    });
  }
  if (heatmap.error) {
    status("Cannot compute diff: dimension mismatch.");
    return;
  }
  pair.diffStats = {
    changedPixels: heatmap.changedPixels,
    totalPixels: heatmap.totalPixels,
    changedRatio: heatmap.changedRatio,
    width: heatmap.width,
    height: heatmap.height,
    threshold: session.comparisonSettings.diffThreshold,
  };
  session.comparisonSettings.mode = "diff";
  session.updatedAt = Date.now();
  void persist();
  syncModeControls();
  await renderCanvas();
  const pct = (heatmap.changedRatio * 100).toFixed(2);
  status(
    `Pixel diff: ${heatmap.changedPixels.toLocaleString()} changed pixels (${pct}% of compared area). This is not a design quality score.`,
  );
}

async function compareTokens() {
  await new Promise((r) =>
    window.CherryLib ? r() : window.addEventListener("cherry-lib-ready", r, { once: true }),
  );
  const pair = activePair();
  const refImg = await loadImage(pair.referenceImageKey);
  const implImg = await loadImage(pair.implementationImageKey);
  if (!refImg || !implImg) return;
  const refC = document.createElement("canvas");
  refC.width = 128;
  refC.height = Math.round(128 * (refImg.naturalHeight / refImg.naturalWidth));
  refC.getContext("2d").drawImage(refImg, 0, 0, refC.width, refC.height);
  const implC = document.createElement("canvas");
  implC.width = refC.width;
  implC.height = refC.height;
  implC.getContext("2d").drawImage(implImg, 0, 0, implC.width, implC.height);
  pair.referenceTokens = window.CherryLib.extractDesignTokensFromSource(refC, {
    cropWidthPx: refImg.naturalWidth,
    cropHeightPx: refImg.naturalHeight,
  });
  pair.implementationTokens = window.CherryLib.extractDesignTokensFromSource(implC, {
    cropWidthPx: implImg.naturalWidth,
    cropHeightPx: implImg.naturalHeight,
  });
  pair.tokenCompare = tokenCompareForPair(pair.referenceTokens, pair.implementationTokens);
  const out = $("token-compare-out");
  out.hidden = false;
  out.textContent = `Reference dominant: ${pair.tokenCompare.dominantRef ?? "—"} · Implementation dominant: ${pair.tokenCompare.dominantImpl ?? "—"} · Shared: ${pair.tokenCompare.shared.length}, added: ${pair.tokenCompare.added.length}, missing: ${pair.tokenCompare.missing.length}`;
  session.updatedAt = Date.now();
  void persist();
}

async function importBackup(file) {
  const text = await file.text();
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    status("Invalid comparison backup JSON.");
    return;
  }
  if (
    payload.cherrypickComparison !== COMPARISON_EXPORT_FORMAT ||
    !payload.session?.v
  ) {
    status("Not a .cherrypick-compare backup.");
    return;
  }
  const blobWrites = {};
  for (const [key, b64] of Object.entries(payload.images || {})) {
    if (typeof b64 !== "string") continue;
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    blobWrites[key] = new Blob([bytes], { type: "image/png" });
  }
  session = payload.session;
  imageCache.clear();
  heatmap = null;
  await schedulePersistNow(blobWrites);
  await render();
  status("Comparison session imported.");
}

async function exportBackup() {
  const images = {};
  for (const p of session.viewportPairs) {
    for (const key of [p.referenceImageKey, p.implementationImageKey]) {
      if (!key || images[key]) continue;
      const blob = await CherryStorage.getBlob(key);
      if (blob) images[key] = await blobToB64(blob);
    }
  }
  const payload = {
    cherrypickComparison: COMPARISON_EXPORT_FORMAT,
    exportedAt: Date.now(),
    session,
    images,
  };
  const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `cherrypick-comparison-${new Date().toISOString().slice(0, 10)}.cherrypick-compare`;
  a.click();
  status("Comparison backup exported.");
}

function exportJsonMetadata() {
  const payload = {
    cherrypickComparison: COMPARISON_EXPORT_FORMAT,
    exportedAt: Date.now(),
    session,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `cherrypick-comparison-meta-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  status("JSON metadata exported (no embedded images).");
}

function blobToB64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const s = r.result;
      if (typeof s !== "string") return reject();
      resolve(s.split(",")[1]);
    };
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

function bindModes() {
  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.onclick = () => {
      stopBlink();
      session.comparisonSettings.mode = btn.getAttribute("data-mode");
      document.querySelectorAll("[data-mode]").forEach((b) =>
        b.setAttribute("aria-pressed", String(b === btn)),
      );
      syncModeControls();
      void renderCanvas();
    };
  });
}

function bindUpload(side, inputId) {
  $(inputId).onchange = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) await setImage(side, f);
  };
}

async function pasteImage(side) {
  try {
    const items = await navigator.clipboard.read();
    for (const item of items) {
      const t = item.types.find((x) => x.startsWith("image/"));
      if (t) {
        await setImage(side, await item.getType(t));
        return;
      }
    }
    status("No image on clipboard.");
  } catch {
    status("Clipboard image unavailable.");
  }
}

async function captureTo(side) {
  if (!window.CherryScreenCapture?.isSupported()) {
    status("Screen capture not supported here.");
    return;
  }
  try {
    const { video } = await CherryScreenCapture.startPreview();
    const { blob } = await CherryScreenCapture.grabFrame(video);
    CherryScreenCapture.stopStream();
    await setImage(side, blob);
  } catch {
    CherryScreenCapture.stopStream();
    status("Capture cancelled.");
  }
}

async function fromBoard(side) {
  const meta = await CherryStorage.load();
  if (!meta?.sources?.length) {
    status("No reference board sources found on this device.");
    return;
  }
  const name = meta.sources.map((s, i) => `${i + 1}: ${s.name}`).join("\n");
  const pick = prompt(`Source number:\n${name}`);
  const idx = Number(pick) - 1;
  if (idx < 0 || idx >= meta.sources.length) return;
  const blobs = await CherryStorage.loadWithBlobs(meta);
  const blob = blobs?.get(meta.sources[idx].key);
  if (blob) await setImage(side, blob);
}

function bind() {
  bindModes();
  bindUpload("ref", "ref-file");
  bindUpload("impl", "impl-file");
  $("ref-paste").onclick = () => pasteImage("ref");
  $("impl-paste").onclick = () => pasteImage("impl");
  $("ref-capture").onclick = () => captureTo("ref");
  $("impl-capture").onclick = () => captureTo("impl");
  $("ref-board").onclick = () => fromBoard("ref");
  $("impl-board").onclick = () => fromBoard("impl");
  $("run-diff").onclick = () => void computeDiff();
  $("run-tokens").onclick = () => void compareTokens();
  $("overlay-opacity").oninput = (e) => {
    session.comparisonSettings.overlayOpacity = Number(e.target.value);
    void renderCanvas();
  };
  $("slider-position").oninput = (e) => {
    session.comparisonSettings.sliderPosition = Number(e.target.value);
    void renderCanvas();
  };
  $("diff-threshold").oninput = (e) => {
    session.comparisonSettings.diffThreshold = Number(e.target.value);
  };
  $("ref-scale").onchange = (e) => {
    activePair().alignment.reference.scale = Number(e.target.value) || 1;
    void renderCanvas();
    void persist();
  };
  $("impl-scale").onchange = (e) => {
    activePair().alignment.implementation.scale = Number(e.target.value) || 1;
    void renderCanvas();
    void persist();
  };
  $("swap-images").onclick = () => {
    const p = activePair();
    [p.referenceImageKey, p.implementationImageKey] = [
      p.implementationImageKey,
      p.referenceImageKey,
    ];
    [p.referenceTokens, p.implementationTokens] = [
      p.implementationTokens,
      p.referenceTokens,
    ];
    p.diffStats = null;
    heatmap = null;
    void render();
    void persist();
  };
  $("reset-align").onclick = () => {
    const p = activePair();
    const base = { x: 0, y: 0, w: 1, h: 1, offsetX: 0, offsetY: 0, scale: 1 };
    p.alignment.reference = { ...base };
    p.alignment.implementation = { ...base };
    p.diffStats = null;
    heatmap = null;
    void render();
    void persist();
  };
  $("blink-toggle").onclick = () => {
    if (blinkTimer) stopBlink();
    else startBlink();
  };
  $("add-region").onclick = () => {
    session.reviewRegions.push(newReviewRegion(activePair().id));
    session.updatedAt = Date.now();
    void render();
    void persist();
  };
  $("copy-review-prompt").onclick = () => {
    const md = buildReviewBriefMarkdown(session, { includeDiff: true });
    void navigator.clipboard
      .writeText(md)
      .then(() => status("Review prompt copied."))
      .catch(() => status("Clipboard unavailable."));
  };
  $("import-backup")?.addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) void importBackup(f);
  });
  $("export-session")?.addEventListener("click", () => void exportBackup());
  $("export-json")?.addEventListener("click", () => exportJsonMetadata());
  $("export-png").onclick = async () => {
    const canvas = $("compare-canvas");
    const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "cherrypick-comparison.png";
    a.click();
  };
  window.addEventListener("resize", () => void renderCanvas());
}

await initSession();
bind();
await render();
status("Comparison session ready — images stay on this device.");