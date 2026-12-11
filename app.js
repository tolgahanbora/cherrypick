"use strict";
const $ = (id) => document.getElementById(id);
const sources = [];
let boardMode = "demo";
let active = 0;
let nextPick = 1;
let gesture = null;
const picks = [];
const MAX_PICKS = 24;
const STASH_KEY = "cherrypick-board-stash";
let persistTimer = null;
let persisting = false;
let persistAgain = false;
const status = (text) => {
  $("status").textContent = text;
};
function revokeSource(source) {
  if (source?.url) URL.revokeObjectURL(source.url);
}
function revokeAllSources() {
  for (const source of sources) revokeSource(source);
}
function newSourceKey() {
  return crypto.randomUUID();
}
function buildMeta() {
  return {
    v: 1,
    savedAt: Date.now(),
    active,
    nextPick,
    sources: sources.map((s) => ({
      key: s.key,
      name: s.name,
      type: s.blob?.type || "image/png",
    })),
    picks: picks.map((p) => ({
      source: p.source,
      x: p.x,
      y: p.y,
      w: p.w,
      h: p.h,
      id: p.id,
      note: p.note,
    })),
  };
}
function stashMeta() {
  if (boardMode !== "personal") return;
  try {
    localStorage.setItem(STASH_KEY, JSON.stringify(buildMeta()));
  } catch {}
}
function applyNewerStash(meta) {
  const stash = (() => {
    try {
      const raw = localStorage.getItem(STASH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();
  if (!stash || stash.v !== 1 || stash.savedAt <= (meta.savedAt || 0)) return meta;
  meta.active = stash.active;
  meta.nextPick = stash.nextPick;
  meta.picks = stash.picks;
  meta.savedAt = stash.savedAt;
  if (
    stash.sources.length === meta.sources.length &&
    stash.sources.every((s, i) => s.key === meta.sources[i]?.key)
  ) {
    meta.sources = stash.sources.map((s, i) => ({
      ...meta.sources[i],
      name: s.name,
    }));
  } else {
    meta.picks = meta.picks.filter((p) => p.source < meta.sources.length);
    meta.active = meta.sources.length
      ? Math.min(meta.active, meta.sources.length - 1)
      : 0;
  }
  return meta;
}
function dirtyBlobWrites() {
  const out = {};
  for (const s of sources) {
    if (s.dirtyBlob && s.blob) out[s.key] = s.blob;
  }
  return out;
}
async function flushPersist({ deletes = [], quiet = false } = {}) {
  if (boardMode !== "personal") return;
  if (persisting) {
    persistAgain = true;
    return;
  }
  persisting = true;
  let blobDeletes = deletes;
  try {
    do {
      persistAgain = false;
      const meta = buildMeta();
      const blobWrites = dirtyBlobWrites();
      if (Object.keys(blobWrites).length || blobDeletes.length)
        await CherryStorage.save(meta, blobWrites, blobDeletes);
      else await CherryStorage.saveMeta(meta);
      blobDeletes = [];
      for (const s of sources) {
        if (blobWrites[s.key]) s.dirtyBlob = false;
      }
      stashMeta();
    } while (persistAgain);
    if (!quiet) status("Saved locally.");
  } catch {
    status("Could not save locally. Your work stays in this tab.");
  } finally {
    persisting = false;
  }
}
function schedulePersist(options = {}) {
  if (boardMode !== "personal") return;
  stashMeta();
  const { quiet = true, delay = quiet ? 80 : 0 } = options;
  clearTimeout(persistTimer);
  if (delay) persistTimer = setTimeout(() => flushPersist({ quiet }), delay);
  else void flushPersist({ quiet });
}
const letter = (index) =>
  index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
const button = (text, action, title) => {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = text;
  el.onclick = action;
  if (title) el.setAttribute("aria-label", title);
  return el;
};
function imageFrom(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image could not be opened."));
    img.src = src;
  });
}
function canvas(width, height) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = height;
  return el;
}
function drawCrop(ctx, pick, x, y, width, height) {
  const img = sources[pick.source].img;
  const sw = pick.w * img.naturalWidth,
    sh = pick.h * img.naturalHeight;
  const scale = Math.min(width / sw, height / sh);
  const dw = sw * scale,
    dh = sh * scale;
  ctx.drawImage(
    img,
    pick.x * img.naturalWidth,
    pick.y * img.naturalHeight,
    sw,
    sh,
    x + (width - dw) / 2,
    y + (height - dh) / 2,
    dw,
    dh,
  );
}
function position(el, box) {
  Object.assign(el.style, {
    left: box.x * 100 + "%",
    top: box.y * 100 + "%",
    width: box.w * 100 + "%",
    height: box.h * 100 + "%",
  });
}
function renderSource() {
  if (!sources.length) {
    $("tabs").replaceChildren();
    $("source").removeAttribute("src");
    $("source").alt = "";
    $("boxes").replaceChildren();
    return;
  }
  if (active >= sources.length) active = sources.length - 1;
  const source = sources[active];
  $("tabs").replaceChildren(
    ...sources.map((s, i) => {
      const tab = button(letter(i) + " · " + s.name, () => {
        cancelDrag();
        active = i;
        renderSource();
        schedulePersist();
      });
      tab.setAttribute("aria-pressed", String(active === i));
      return tab;
    }),
  );
  $("source").src = source.img.src;
  $("source").alt = source.name + " reference screenshot";
  $("boxes").replaceChildren(
    ...picks
      .filter((p) => p.source === active)
      .map((p) => {
        const box = document.createElement("div");
        box.className = "box";
        position(box, p);
        const tag = document.createElement("span");
        tag.textContent = "#" + p.id;
        box.append(tag);
        return box;
      }),
  );
}
function uploadLabelText() {
  return boardMode === "demo" ? "Start my board" : "Add images";
}
function syncUploadLabel() {
  $("upload-label").textContent = uploadLabelText();
}
function syncChrome() {
  syncUploadLabel();
  $("new-board").hidden = boardMode !== "personal";
  const localWrap = document.querySelector(".local-wrap");
  if (localWrap) localWrap.hidden = boardMode !== "personal";
}
function renderPicks() {
  $("count").textContent = String(picks.length).padStart(2, "0");
  $("copy").disabled = $("save").disabled = !picks.length;
  $("picks").replaceChildren(
    ...picks.map((p) => {
      const row = document.createElement("section");
      row.className = "pick";
      const top = document.createElement("div");
      top.className = "picktop";
      const name = document.createElement("strong");
      name.textContent = "#" + p.id + "  /  " + sources[p.source].name;
      const remove = button(
        "Remove",
        () => {
          picks.splice(picks.indexOf(p), 1);
          renderPicks();
          renderSource();
          schedulePersist({ quiet: false });
        },
        "Remove pick " + p.id,
      );
      remove.className = "remove";
      top.append(name, remove);
      const body = document.createElement("div");
      body.className = "pickbody";
      const thumb = canvas(200, 132);
      drawCrop(thumb.getContext("2d"), p, 0, 0, 200, 132);
      const note = document.createElement("textarea");
      note.value = p.note;
      note.maxLength = 280;
      note.placeholder = "What should we keep?";
      note.setAttribute("aria-label", "Note for pick " + p.id);
      note.oninput = () => {
        p.note = note.value;
        schedulePersist();
        CherryOnboarding.onTourNote?.();
      };
      body.append(thumb, note);
      row.append(top, body);
      return row;
    }),
  );
  if (!picks.length) {
    const el = document.createElement("p");
    el.className = "empty";
    el.textContent =
      boardMode === "personal" && !sources.length
        ? "Add images to start your board."
        : "Pick a region in any source to start your board.";
    $("picks").append(el);
  }
  CherryOnboarding.afterRender?.();
}
function addPick(box, note = "") {
  if (picks.length >= MAX_PICKS) {
    status("A board holds up to 24 picks. Remove a pick to add another.");
    return;
  }
  const pick = { ...box, source: active, id: nextPick++, note };
  picks.push(pick);
  renderSource();
  renderPicks();
  status("Pick added.");
  schedulePersist({ quiet: false });
  CherryOnboarding.pickAdded?.(pick);
}
function point(e) {
  const r = $("frame").getBoundingClientRect();
  const clamp = (n) => Math.min(1, Math.max(0, n));
  return {
    x: clamp((e.clientX - r.left) / r.width),
    y: clamp((e.clientY - r.top) / r.height),
  };
}
function region(a, b) {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  };
}
function cancelDrag() {
  gesture = null;
  $("draft").hidden = true;
}
$("frame").onpointerdown = (e) => {
  if (e.button !== 0 || gesture || !sources.length) return;
  gesture = { start: point(e), pointer: e.pointerId };
  $("frame").setPointerCapture(e.pointerId);
  position($("draft"), region(gesture.start, gesture.start));
  $("draft").hidden = false;
};
$("frame").onpointermove = (e) => {
  if (gesture?.pointer === e.pointerId)
    position($("draft"), region(gesture.start, point(e)));
};
$("frame").onpointerup = (e) => {
  if (gesture?.pointer !== e.pointerId) return;
  const box = region(gesture.start, point(e));
  cancelDrag();
  const r = $("frame").getBoundingClientRect();
  if (box.w * r.width >= 5 && box.h * r.height >= 5) addPick(box);
};
$("frame").onlostpointercapture = cancelDrag;
for (const [field, value] of [
  ["X", 10],
  ["Y", 10],
  ["Width", 60],
  ["Height", 30],
]) {
  const label = document.createElement("label");
  label.textContent = field + " ";
  const input = document.createElement("input");
  input.type = "number";
  input.required = true;
  input.min = field === "X" || field === "Y" ? 0 : 1;
  input.max = 100;
  input.value = value;
  input.name = field;
  label.append(input);
  document.querySelector(".inputs").append(label);
}
$("manual").onclick = () => {
  $("coords").hidden = !$("coords").hidden;
};
$("coords").onsubmit = (e) => {
  e.preventDefault();
  const data = new FormData(e.target);
  const [x, y, w, h] = ["X", "Y", "Width", "Height"].map(
    (k) => Number(data.get(k)) / 100,
  );
  if (x + w > 1.000001 || y + h > 1.000001) {
    status("The crop extends past the image edge. Reduce its width or height.");
    return;
  }
  addPick({ x, y, w, h });
  $("coords").hidden = true;
};
function applyImport(loaded, firstActive) {
  cancelDrag();
  active = firstActive;
  for (const item of loaded) sources.push(item);
  renderSource();
  renderPicks();
  syncChrome();
}
function enterPersonalBoard(loaded) {
  CherryOnboarding.endForPersonalBoard?.();
  boardMode = "personal";
  sources.length = 0;
  picks.length = 0;
  nextPick = 1;
  applyImport(loaded, 0);
}
async function importFiles(files) {
  if (!files.length) return;
  const loaded = [];
  let skipped = 0;
  for (const file of files) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      skipped++;
      continue;
    }
    const url = URL.createObjectURL(file);
    try {
      const img = await imageFrom(url);
      loaded.push({
        key: newSourceKey(),
        name: file.name,
        img,
        blob: file,
        url,
        dirtyBlob: true,
      });
    } catch {
      URL.revokeObjectURL(url);
      skipped++;
    }
  }
  if (!loaded.length) {
    if (skipped)
      status(skipped + " skipped. Use PNG, JPEG or WebP.");
    return;
  }
  if (boardMode === "demo") enterPersonalBoard(loaded);
  else applyImport(loaded, sources.length);
  status(
    loaded.length +
      " image(s) added." +
      (skipped ? " " + skipped + " skipped. Use PNG, JPEG or WebP." : ""),
  );
  await flushPersist({ quiet: false });
}
$("files").onchange = (e) => {
  const files = Array.from(e.target.files);
  e.target.value = "";
  importFiles(files);
};
window.addEventListener("paste", (e) => {
  if (e.clipboardData?.files.length) {
    e.preventDefault();
    importFiles(e.clipboardData.files);
  }
});
window.ondragover = (e) => {
  if (e.dataTransfer.types.includes("Files")) {
    e.preventDefault();
    document.body.classList.add("over");
  }
};
window.ondragleave = (e) => {
  if (!e.relatedTarget) document.body.classList.remove("over");
};
window.ondrop = (e) => {
  e.preventDefault();
  document.body.classList.remove("over");
  if (e.dataTransfer.files.length) importFiles(e.dataTransfer.files);
};
function wrap(ctx, text, width) {
  const lines = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      const candidate = line ? line + " " + word : word;
      if (ctx.measureText(candidate).width <= width) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      for (const char of word) {
        if (line && ctx.measureText(line + char).width > width) {
          lines.push(line);
          line = "";
        }
        line += char;
      }
    }
    lines.push(line);
  }
  return lines;
}
function boardBlob() {
  const width = 1000,
    pad = 38,
    noteFont = "22px sans-serif";
  const measure = canvas(1, 1).getContext("2d");
  measure.font = noteFont;
  const rows = picks.map((p) => {
    const lines = wrap(measure, p.note || "—", 500);
    return { p, lines, height: Math.max(202, 100 + lines.length * 29) };
  });
  const out = canvas(width, 128 + rows.reduce((n, r) => n + r.height, 0) + 24);
  const ctx = out.getContext("2d");
  ctx.fillStyle = "#f8f7f3";
  ctx.fillRect(0, 0, width, out.height);
  ctx.fillStyle = "#24251f";
  ctx.font = "bold 46px sans-serif";
  ctx.fillText("Reference board", pad, 74);
  ctx.font = "18px sans-serif";
  ctx.fillText("cherrypick", width - 122, 70);
  let y = 115;
  for (const { p, lines, height } of rows) {
    ctx.fillStyle = "#d4d5ca";
    ctx.fillRect(pad, y, width - 2 * pad, 1);
    ctx.fillStyle = "#e9e9e2";
    ctx.fillRect(pad, y + 18, 365, height - 36);
    drawCrop(ctx, p, pad, y + 18, 365, height - 36);
    ctx.fillStyle = "#a22c40";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(
      "#" + p.id + "  /  " + sources[p.source].name,
      430,
      y + 50,
      520,
    );
    ctx.fillStyle = "#23241e";
    ctx.font = noteFont;
    lines.forEach((line, i) => ctx.fillText(line, 430, y + 91 + i * 29));
    y += height;
  }
  return new Promise((resolve, reject) =>
    out.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Export failed."))),
      "image/png",
    ),
  );
}
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.write([
      new ClipboardItem({ "image/png": boardBlob() }),
    ]);
    status("Board copied. Paste it into your chat or document.");
    CherryOnboarding.exportSucceeded?.();
  } catch {
    status(
      "Clipboard unavailable here. Choose Download PNG to save your board.",
    );
  }
};
$("save").onclick = async () => {
  try {
    const url = URL.createObjectURL(await boardBlob());
    const a = document.createElement("a");
    a.href = url;
    a.download = "cherrypick-board.png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    status("Board exported as PNG.");
    CherryOnboarding.exportSucceeded?.();
  } catch {
    status("Export failed. Try a smaller board.");
  }
};
async function restoreBoard(meta, blobs) {
  boardMode = "personal";
  for (const src of meta.sources) {
    const blob = blobs.get(src.key);
    const url = URL.createObjectURL(blob);
    const img = await imageFrom(url);
    sources.push({
      key: src.key,
      name: src.name,
      blob,
      img,
      url,
      dirtyBlob: false,
    });
  }
  active = sources.length ? Math.min(meta.active, sources.length - 1) : 0;
  nextPick = meta.nextPick || 1;
  picks.push(...meta.picks);
  syncChrome();
  renderSource();
  renderPicks();
  stashMeta();
}
const EXAMPLE_PICKS = [
  {
    source: 0,
    x: 0.023,
    y: 0.317,
    w: 0.475,
    h: 0.385,
    note: "Keep the oversized editorial headline.",
  },
  {
    source: 1,
    x: 0.35,
    y: 0.43,
    w: 0.296,
    h: 0.48,
    note: "Use this pricing card layout.",
  },
  {
    source: 2,
    x: 0.043,
    y: 0.495,
    w: 0.919,
    h: 0.332,
    note: "Bring in these muted print colours.",
  },
];
function addExamplePicks() {
  picks.push(...EXAMPLE_PICKS.map((p) => ({ ...p, id: nextPick++ })));
}
function capturePersonal() {
  return {
    boardMode,
    active,
    nextPick,
    sources: [...sources],
    picks: picks.map((p) => ({ ...p })),
  };
}
function restorePersonal(snap) {
  revokeAllSources();
  sources.length = 0;
  picks.length = 0;
  boardMode = snap.boardMode;
  active = snap.active;
  nextPick = snap.nextPick;
  sources.push(...snap.sources);
  picks.push(...snap.picks);
  syncChrome();
  renderSource();
  renderPicks();
  stashMeta();
}
async function initDemo({ withExamples = true } = {}) {
  boardMode = "demo";
  revokeAllSources();
  sources.length = 0;
  picks.length = 0;
  nextPick = 1;
  active = 0;
  const loaded = await Promise.all(
    samples.map(async (s) => ({ name: s.name, img: await imageFrom(s.src) })),
  );
  sources.push(...loaded);
  if (withExamples) addExamplePicks();
  syncChrome();
  renderSource();
  renderPicks();
}
async function bootstrap() {
  let startTour = false;
  try {
    let meta = await CherryStorage.load();
    if (meta) {
      if (meta.sources.length) {
        meta = applyNewerStash(meta);
        const blobs = await CherryStorage.loadWithBlobs(meta);
        if (!blobs) throw new Error("Missing images.");
        await restoreBoard(meta, blobs);
      } else {
        meta = applyNewerStash(meta);
        boardMode = "personal";
        nextPick = meta.nextPick || 1;
        active = meta.active || 0;
        picks.push(...meta.picks);
        syncChrome();
        renderSource();
        renderPicks();
        stashMeta();
      }
      return;
    }
    startTour = CherryOnboarding.shouldAutoStart(false);
    await initDemo({ withExamples: !startTour });
  } catch {
    revokeAllSources();
    sources.length = 0;
    picks.length = 0;
    try {
      await initDemo();
    } catch {
      boardMode = "demo";
      syncChrome();
    }
    status("Saved board could not be restored.");
  } finally {
    document.body.classList.remove("booting");
  }
  if (startTour) CherryOnboarding.start();
}
$("new-board").onclick = async () => {
  if (
    (sources.length || picks.length) &&
    !confirm(
      "Start a new board? Your current images and picks will be cleared.",
    )
  )
    return;
  const deletes = sources.map((s) => s.key);
  revokeAllSources();
  sources.length = 0;
  picks.length = 0;
  nextPick = 1;
  active = 0;
  boardMode = "personal";
  cancelDrag();
  syncChrome();
  renderSource();
  renderPicks();
  try {
    localStorage.removeItem(STASH_KEY);
  } catch {}
  await flushPersist({ deletes, quiet: false });
  status("New board started.");
};
function persistOnHide() {
  clearTimeout(persistTimer);
  void flushPersist({ quiet: true });
}
window.addEventListener("pagehide", persistOnHide);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") persistOnHide();
});
CherryOnboarding.init({
  getBoardMode: () => boardMode,
  capturePersonal,
  restorePersonal,
  enterDemoTour: () => initDemo({ withExamples: false }),
  enterDemoFull: () => {
    if (boardMode === "demo" && !picks.length) {
      addExamplePicks();
      renderSource();
      renderPicks();
    }
  },
  render: () => {
    renderSource();
    renderPicks();
  },
});
bootstrap();
