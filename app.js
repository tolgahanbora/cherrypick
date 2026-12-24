"use strict";
const $ = (id) => document.getElementById(id);
const sources = [];
let boardMode = "demo";
let active = 0;
let nextPick = 1;
let gesture = null;
const picks = [];
const exclusions = [];
let nextExclusion = 1;
let stageMode = "reference";
const MAX_PICKS = 24;
const MAX_EXCLUSION_NOTE_CHARS = 240;
const MAX_NOTE_CHARS = 1000;
const BACKUP_FORMAT = 1;
const UNDO_MS = 6500;
let noteLimitWarned = false;
const undoStack = [];
let undoTimer = null;
let pickReorder = null;
function pickLabel(index) {
  return index + 1;
}
function fitNote(text, limit = MAX_NOTE_CHARS) {
  if (text.length <= limit) return text;
  const slice = text.slice(0, limit);
  const lastSpace = slice.lastIndexOf(" ");
  if (lastSpace > limit * 0.75) return slice.slice(0, lastSpace).trimEnd();
  return slice;
}
function applyExclusionNoteInput(textarea, exclusion) {
  let value = textarea.value;
  if (value.length > MAX_EXCLUSION_NOTE_CHARS) {
    value = fitNote(value, MAX_EXCLUSION_NOTE_CHARS);
    textarea.value = value;
  }
  exclusion.note = value;
}
function applyPickFieldInput(textarea, pick, field) {
  let value = textarea.value;
  if (value.length > MAX_NOTE_CHARS) {
    value = fitNote(value);
    textarea.value = value;
    if (field === "note" && !noteLimitWarned) {
      status("Notes are limited to 1,000 characters.");
      noteLimitWarned = true;
    }
  } else if (field === "note") {
    noteLimitWarned = false;
  }
  pick[field] = value;
  const counter = textarea.parentElement?.querySelector(".note-count");
  if (counter) {
    counter.textContent = value.length + " / " + MAX_NOTE_CHARS;
    counter.classList.toggle("at-limit", value.length >= MAX_NOTE_CHARS);
  }
}
function applyNoteInput(textarea, pick) {
  applyPickFieldInput(textarea, pick, "note");
}
function normalizePickFields(p) {
  return {
    ...p,
    note: fitNote(p.note || ""),
    use: fitNote(p.use || ""),
    avoid: fitNote(p.avoid || ""),
  };
}
function makePickTextarea(pick, field, { label, placeholder, className = "" }) {
  const fieldWrap = document.createElement("label");
  fieldWrap.className = "note-field";
  const labelEl = document.createElement("span");
  labelEl.className = "field-label";
  labelEl.textContent = label;
  const note = document.createElement("textarea");
  note.dataset.pickField = field;
  if (className) note.className = className;
  const text = fitNote(pick[field] ?? "");
  if (text !== (pick[field] ?? "")) pick[field] = text;
  note.value = text;
  note.placeholder = placeholder;
  note.setAttribute("aria-label", label);
  note.setAttribute("aria-describedby", `${field}-count-${pick.id}`);
  const counter = document.createElement("span");
  counter.className = "note-count";
  counter.id = `${field}-count-${pick.id}`;
  counter.textContent = (pick[field]?.length ?? 0) + " / " + MAX_NOTE_CHARS;
  counter.classList.toggle("at-limit", (pick[field]?.length ?? 0) >= MAX_NOTE_CHARS);
  note.oninput = () => {
    applyPickFieldInput(note, pick, field);
    schedulePersist();
    if (field === "note") CherryOnboarding.onTourNote?.();
  };
  fieldWrap.append(labelEl, note, counter);
  return fieldWrap;
}
const STASH_KEY = "cherrypick-board-stash";
const AI_OBJECTIVE_KEY = "cherrypick-ai-objective";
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
function serializePick(p) {
  const out = {
    source: p.source,
    x: p.x,
    y: p.y,
    w: p.w,
    h: p.h,
    id: p.id,
    note: fitNote(p.note || ""),
  };
  if (
    p.annotations?.v === 1 &&
    Array.isArray(p.annotations.items) &&
    p.annotations.items.length
  )
    out.annotations = p.annotations;
  if (p.designTokens?.v === 1) out.designTokens = p.designTokens;
  const useText = fitNote(p.use || "");
  const avoidText = fitNote(p.avoid || "");
  if (useText) out.use = useText;
  if (avoidText) out.avoid = avoidText;
  return out;
}
function serializeExclusion(ex) {
  const out = {
    id: ex.id,
    source: ex.source,
    x: ex.x,
    y: ex.y,
    w: ex.w,
    h: ex.h,
    note: fitNote(ex.note || "", MAX_EXCLUSION_NOTE_CHARS),
  };
  return out;
}
function buildMeta() {
  return {
    v: 1,
    savedAt: Date.now(),
    active,
    nextPick,
    nextExclusion,
    sources: sources.map((s) => ({
      key: s.key,
      name: s.name,
      type: s.blob?.type || "image/png",
    })),
    picks: picks.map(serializePick),
    exclusions: exclusions.map(serializeExclusion),
  };
}
function exclusionsForActiveSource() {
  return exclusions.filter((e) => e.source === active);
}
function exclusionCountForSource(sourceIndex) {
  return exclusions.filter((e) => e.source === sourceIndex).length;
}
function syncStageModeUi() {
  const refBtn = $("stage-mode-reference");
  const ignBtn = $("stage-mode-ignore");
  const draft = $("draft");
  const hint = $("stage-hint");
  const manual = $("manual");
  if (refBtn) {
    refBtn.classList.toggle("is-active", stageMode === "reference");
    refBtn.setAttribute("aria-pressed", String(stageMode === "reference"));
  }
  if (ignBtn) {
    ignBtn.classList.toggle("is-active", stageMode === "ignore");
    ignBtn.setAttribute("aria-pressed", String(stageMode === "ignore"));
  }
  if (draft) draft.classList.toggle("draft-ignore", stageMode === "ignore");
  if (hint) {
    hint.textContent =
      stageMode === "ignore"
        ? "Drag to mark what the AI should not copy."
        : "Drag across the image to pick a region.";
  }
  const modeHelp = $("stage-mode-help");
  if (modeHelp) {
    modeHelp.textContent =
      stageMode === "ignore"
        ? "Drag on the active source to mark nav, footers, or chrome the AI should not copy."
        : "Drag on the image to add picks — details the AI should match from this source.";
  }
  if (manual) manual.hidden = stageMode === "ignore";
}

function isBoardTypingTarget(el) {
  if (!el || el === document.body) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (el.isContentEditable) return true;
  return Boolean(el.closest?.("[contenteditable='true']"));
}

function wantsShortcutsHelp(e) {
  if (e.key === "?") return true;
  if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
    return e.code === "Slash" || e.key === "/";
  }
  return false;
}

function bindStageKeyboardShortcuts() {
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const shortcutsDialog = $("shortcuts-dialog");
    const typing = isBoardTypingTarget(e.target);

    if (wantsShortcutsHelp(e)) {
      if (typing) return;
      e.preventDefault();
      if (shortcutsDialog && window.CherryModal) CherryModal.open(shortcutsDialog);
      else if (shortcutsDialog && typeof shortcutsDialog.showModal === "function")
        shortcutsDialog.showModal();
      return;
    }

    if (typing) return;
    if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      setStageMode("reference");
    } else if (e.key === "i" || e.key === "I") {
      e.preventDefault();
      setStageMode("ignore");
    }
  });
}
function setStageMode(mode) {
  if (mode !== "reference" && mode !== "ignore") return;
  stageMode = mode;
  syncStageModeUi();
  if (mode === "ignore" && boardMode === "personal")
    void window.CherryAnalytics?.track("ignore_mode_enabled");
}
function whenLibReady() {
  return new Promise((resolve) => {
    if (window.CherryLib) resolve(window.CherryLib);
    else
      window.addEventListener("cherry-lib-ready", () => resolve(window.CherryLib), {
        once: true,
      });
  });
}
function pickCropPx(pick) {
  const img = sources[pick.source]?.img;
  if (!img) return { cropWidthPx: 0, cropHeightPx: 0 };
  return {
    cropWidthPx: Math.round(pick.w * img.naturalWidth),
    cropHeightPx: Math.round(pick.h * img.naturalHeight),
  };
}
function letterboxDest(sw, sh, width, height) {
  const scale = Math.min(width / sw, height / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  return {
    x: (width - dw) / 2,
    y: (height - dh) / 2,
    w: dw,
    h: dh,
  };
}
function drawPickVisual(ctx, pick, x, y, width, height) {
  const rect = drawCrop(ctx, pick, x, y, width, height);
  if (pick.annotations?.items?.length && window.CherryLib)
    window.CherryLib.drawAnnotations(
      ctx,
      pick.annotations,
      rect.ix,
      rect.iy,
      rect.iw,
      rect.ih,
    );
}
function stashMeta() {
  if (boardMode !== "personal") return;
  try {
    localStorage.setItem(STASH_KEY, JSON.stringify(buildMeta()));
    window.CherryBoardUi?.markHasBoard?.();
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
  meta.nextExclusion = stash.nextExclusion ?? meta.nextExclusion ?? 1;
  meta.picks = stash.picks;
  meta.exclusions = stash.exclusions ?? meta.exclusions ?? [];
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
    meta.exclusions = (meta.exclusions || []).filter(
      (e) => e.source < meta.sources.length,
    );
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
    window.CherryMcpSync?.scheduleAutoSync?.();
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
  const sw = pick.w * img.naturalWidth;
  const sh = pick.h * img.naturalHeight;
  const dest = letterboxDest(sw, sh, width, height);
  ctx.drawImage(
    img,
    pick.x * img.naturalWidth,
    pick.y * img.naturalHeight,
    sw,
    sh,
    x + dest.x,
    y + dest.y,
    dest.w,
    dest.h,
  );
  return { ix: x + dest.x, iy: y + dest.y, iw: dest.w, ih: dest.h };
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
      const tab = button("", () => {
        cancelDrag();
        active = i;
        renderSource();
        renderExclusions();
        schedulePersist();
      });
      tab.append(
        document.createTextNode(letter(i) + " · " + s.name + " "),
      );
      const exclN = exclusionCountForSource(i);
      if (exclN > 0) {
        const badge = document.createElement("span");
        badge.className = "tab-excl-badge";
        badge.textContent = String(exclN);
        badge.title = exclN + " ignored region(s) on this source";
        tab.append(badge);
      }
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", active === i ? "true" : "false");
      return tab;
    }),
  );
  $("source").src = source.img.src;
  $("source").alt = source.name + " reference screenshot";
  const onSource = picks.filter((p) => p.source === active);
  const onSourceExcl = exclusions.filter((e) => e.source === active);
  $("boxes").replaceChildren(
    ...onSource.map((p) => {
      const box = document.createElement("div");
      box.className = "box";
      position(box, p);
      const tag = document.createElement("span");
      tag.textContent = "#" + pickLabel(picks.indexOf(p));
      box.append(tag);
      return box;
    }),
    ...onSourceExcl.map((e) => {
      const box = document.createElement("div");
      box.className = "box box-exclude";
      position(box, e);
      const tag = document.createElement("span");
      tag.textContent = "ignore";
      box.append(tag);
      return box;
    }),
  );
  syncStageModeUi();
}
function drawExclusionThumb(ctx, exclusion, x, y, width, height) {
  drawCrop(ctx, exclusion, x, y, width, height);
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
  const backupActions = $("backup-actions");
  if (backupActions) backupActions.hidden = boardMode !== "personal";
  const aiBlock = $("ai-prompt-block");
  const showAi = boardMode === "personal" && picks.length > 0;
  if (aiBlock) aiBlock.hidden = !showAi;
  const exclBlock = $("exclusions-block");
  if (exclBlock) exclBlock.hidden = boardMode !== "personal" || !sources.length;
  const copyAi = $("copy-ai-prompt");
  if (copyAi) copyAi.disabled = !showAi;
  const localWrap = document.querySelector(".local-wrap");
  if (localWrap) localWrap.hidden = boardMode !== "personal";
  const demoBanner = $("demo-banner");
  if (demoBanner) demoBanner.hidden = boardMode !== "demo";
  const mcpBtn = $("mcp-sync-open");
  if (mcpBtn) mcpBtn.hidden = boardMode !== "personal";
  window.CherryWorkspaceBar?.setPersonalMode?.(boardMode === "personal");
  const src = $("source");
  const stageEmpty = $("stage-empty");
  if (stageEmpty) {
    const hasSrc = !!(src?.getAttribute("src") || src?.src);
    stageEmpty.hidden = hasSrc;
  }
  const sourcesEmpty = $("sources-empty");
  if (sourcesEmpty) {
    sourcesEmpty.hidden = sources.length > 0;
  }
  const picksEmpty = $("picks-empty");
  if (picksEmpty) picksEmpty.hidden = picks.length > 0;
  const exportBar = $("export-bar");
  if (exportBar) exportBar.hidden = !picks.length;
}
function clearUndoOffers() {
  clearTimeout(undoTimer);
  undoTimer = null;
  undoStack.length = 0;
  const toast = $("undo-toast");
  if (toast) toast.hidden = true;
}
function offerUndo(action) {
  undoStack.push(action);
  const toast = $("undo-toast");
  const msg = $("undo-toast-msg");
  if (msg)
    msg.textContent =
      action.kind === "exclusion" ? "Ignore region removed." : "Pick removed.";
  if (toast) toast.hidden = false;
  clearTimeout(undoTimer);
  undoTimer = setTimeout(clearUndoOffers, UNDO_MS);
}
function undoRemove() {
  const action = undoStack.pop();
  if (!action) return;
  if (action.kind === "exclusion") {
    if (exclusions.some((e) => e.id === action.exclusion.id)) {
      status("That ignore region is already on the board.");
      return;
    }
    const at = Math.min(action.index, exclusions.length);
    exclusions.splice(at, 0, { ...action.exclusion });
    renderExclusions();
    renderSource();
    schedulePersist({ quiet: false });
    status("Ignore region restored.");
  } else {
    if (picks.some((p) => p.id === action.pick.id)) {
      status("That pick is already on the board.");
      return;
    }
    const at = Math.min(action.index, picks.length);
    picks.splice(at, 0, { ...action.pick });
    renderPicks();
    renderSource();
    schedulePersist({ quiet: false });
    status("Pick restored.");
  }
  if (!undoStack.length) $("undo-toast").hidden = true;
  clearTimeout(undoTimer);
  if (undoStack.length) undoTimer = setTimeout(clearUndoOffers, UNDO_MS);
}
function removePick(pick) {
  syncNotesFromDom();
  const index = picks.indexOf(pick);
  if (index === -1) return;
  offerUndo({ kind: "pick", pick: { ...pick, note: pick.note ?? "" }, index });
  picks.splice(index, 1);
  renderPicks();
  renderSource();
  schedulePersist({ quiet: false });
}
function movePick(fromIndex, toIndex) {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
  if (fromIndex >= picks.length || toIndex >= picks.length) return;
  const item = picks.splice(fromIndex, 1)[0];
  picks.splice(toIndex, 0, item);
  renderPicks();
  renderSource();
  schedulePersist();
}
function pickRowDropIndex(clientY) {
  const rows = [...document.querySelectorAll("#picks .pick")];
  if (!rows.length) return 0;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i].getBoundingClientRect();
    if (clientY < r.top + r.height / 2) return i;
  }
  return rows.length - 1;
}
function clearPickDropMarkers() {
  document
    .querySelectorAll(".pick-drop-before")
    .forEach((el) => el.classList.remove("pick-drop-before"));
}
function renderPicks() {
  const countText = String(picks.length).padStart(2, "0");
  $("count").textContent = countText;
  const drawerCount = document.querySelector(".picks-drawer-count");
  if (drawerCount) drawerCount.textContent = countText;
  $("copy").disabled = $("save").disabled = !picks.length;
  $("picks").replaceChildren(
    ...picks.map((p, index) => {
      const row = document.createElement("section");
      row.className = "pick";
      row.dataset.pickId = String(p.id);
      const top = document.createElement("div");
      top.className = "picktop";
      const handle = button(
        "⠿",
        () => {},
        "Drag to reorder pick " + pickLabel(index),
      );
      handle.className = "pick-handle";
      handle.setAttribute("aria-grabbed", "false");
      const name = document.createElement("strong");
      name.textContent =
        "#" + pickLabel(index) + "  /  " + sources[p.source].name;
      const order = document.createElement("div");
      order.className = "pick-order";
      const up = button("Up", () => movePick(index, index - 1), "Move pick up");
      const down = button(
        "Down",
        () => movePick(index, index + 1),
        "Move pick down",
      );
      up.disabled = index === 0;
      down.disabled = index === picks.length - 1;
      order.append(up, down);
      const remove = button(
        "Remove",
        () => removePick(p),
        "Remove pick " + pickLabel(index),
      );
      remove.className = "remove";
      handle.onpointerdown = (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        pickReorder = {
          pickId: p.id,
          fromIndex: index,
          pointer: e.pointerId,
        };
        row.classList.add("pick-dragging");
        handle.setPointerCapture(e.pointerId);
        handle.setAttribute("aria-grabbed", "true");
      };
      handle.onpointermove = (e) => {
        if (pickReorder?.pointer !== e.pointerId) return;
        clearPickDropMarkers();
        const to = pickRowDropIndex(e.clientY);
        const rows = document.querySelectorAll("#picks .pick");
        if (rows[to]) rows[to].classList.add("pick-drop-before");
      };
      const endPickDrag = (e) => {
        if (pickReorder?.pointer !== e.pointerId) return;
        const from = pickReorder.fromIndex;
        const to = pickRowDropIndex(e.clientY);
        pickReorder = null;
        row.classList.remove("pick-dragging");
        handle.setAttribute("aria-grabbed", "false");
        clearPickDropMarkers();
        try {
          handle.releasePointerCapture(e.pointerId);
        } catch {}
        movePick(from, to);
      };
      handle.onpointerup = endPickDrag;
      handle.onlostpointercapture = (e) => {
        if (!pickReorder || pickReorder.pointer !== e.pointerId) return;
        endPickDrag(e);
      };
      top.append(handle, name, order, remove);
      const body = document.createElement("div");
      body.className = "pickbody";
      const thumb = canvas(200, 132);
      drawPickVisual(thumb.getContext("2d"), p, 0, 0, 200, 132);
      const actions = document.createElement("div");
      actions.className = "pick-actions";
      const annotateBtn = button(
        "Annotate",
        () => void openAnnotateForPick(p),
        "Annotate pick " + pickLabel(index),
      );
      const tokenBtn = button(
        "Design tokens",
        () => void openTokensForPick(p, index),
        "Extract design tokens for pick " + pickLabel(index),
      );
      actions.append(annotateBtn, tokenBtn);
      const fields = document.createElement("div");
      fields.className = "instruction-fields";
      fields.append(
        makePickTextarea(p, "use", {
          label: "What to use",
          placeholder:
            "Use the spacing and typography from this hero section.",
          className: "instruction-use",
        }),
        makePickTextarea(p, "avoid", {
          label: "What to avoid",
          placeholder:
            "Do not copy the illustrations or the background gradient.",
          className: "instruction-avoid",
        }),
        makePickTextarea(p, "note", {
          label: "Notes",
          placeholder: "Keep the implementation responsive.",
          className: "instruction-note",
        }),
      );
      body.append(thumb, fields);
      row.append(top, body, actions);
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
  renderExclusions();
  CherryOnboarding.afterRender?.();
}
function syncExclusionNotesFromDom() {
  for (const row of document.querySelectorAll("#exclusions .exclusion-row")) {
    const ex = exclusions.find((e) => String(e.id) === row.dataset.exclusionId);
    const note = row.querySelector("textarea");
    if (ex && note) applyExclusionNoteInput(note, ex);
  }
}
function renderExclusions() {
  const root = $("exclusions");
  if (!root) return;
  syncChrome();
  const list = exclusionsForActiveSource();
  root.replaceChildren(
    ...list.map((ex) => {
      const row = document.createElement("div");
      row.className = "exclusion-row";
      row.dataset.exclusionId = String(ex.id);
      const top = document.createElement("div");
      top.className = "picktop";
      const name = document.createElement("strong");
      name.textContent =
        "Ignore · " + (sources[ex.source]?.name || "Source");
      const remove = button(
        "Remove",
        () => removeExclusion(ex),
        "Remove ignored region",
      );
      remove.className = "remove";
      top.append(name, remove);
      const body = document.createElement("div");
      body.className = "pickbody";
      const thumb = canvas(200, 132);
      drawExclusionThumb(thumb.getContext("2d"), ex, 0, 0, 200, 132);
      const field = document.createElement("div");
      field.className = "note-field";
      const note = document.createElement("textarea");
      note.value = fitNote(ex.note || "", MAX_EXCLUSION_NOTE_CHARS);
      ex.note = note.value;
      note.placeholder = "What should we skip? e.g. top navigation";
      note.setAttribute("aria-label", "Note for ignored region");
      note.oninput = () => {
        applyExclusionNoteInput(note, ex);
        schedulePersist();
      };
      field.append(note);
      body.append(thumb, field);
      row.append(top, body);
      return row;
    }),
  );
  if (!list.length) {
    const el = document.createElement("p");
    el.className = "empty";
    el.textContent =
      "Switch to Ignore and drag on the image to exclude nav, footer, or other chrome.";
    root.append(el);
  }
}
function maxExclusionsLib() {
  return window.CherryLib?.MAX_EXCLUSIONS_PER_SOURCE ?? 8;
}
function maxExclusionsTotalLib() {
  return window.CherryLib?.MAX_EXCLUSIONS_TOTAL ?? 24;
}
function addExclusion(box, note = "") {
  const perSource = exclusionCountForSource(active);
  if (perSource >= maxExclusionsLib()) {
    status(
      "Up to " +
        maxExclusionsLib() +
        " ignored regions per source. Remove one to add another.",
    );
    return;
  }
  if (exclusions.length >= maxExclusionsTotalLib()) {
    status(
      "Up to " +
        maxExclusionsTotalLib() +
        " ignored regions per board. Remove one to add another.",
    );
    return;
  }
  const item = {
    ...box,
    source: active,
    id: nextExclusion++,
    note,
  };
  exclusions.push(item);
  renderSource();
  renderExclusions();
  schedulePersist({ quiet: false });
  status("Ignored region marked.");
  void window.CherryAnalytics?.track("exclusion_created");
}
function removeExclusion(ex) {
  syncExclusionNotesFromDom();
  const index = exclusions.indexOf(ex);
  if (index === -1) return;
  offerUndo({
    kind: "exclusion",
    exclusion: { ...ex, note: ex.note ?? "" },
    index,
  });
  exclusions.splice(index, 1);
  renderExclusions();
  renderSource();
  schedulePersist({ quiet: false });
  void window.CherryAnalytics?.track("exclusion_removed");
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
  syncChrome();
  status("Pick added.");
  schedulePersist({ quiet: false });
  CherryOnboarding.pickAdded?.(pick);
  if (boardMode === "personal") void window.CherryAnalytics?.track("pick_created");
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
  if (box.w * r.width >= 5 && box.h * r.height >= 5) {
    if (stageMode === "ignore") addExclusion(box);
    else addPick(box);
  }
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
  exclusions.length = 0;
  nextPick = 1;
  nextExclusion = 1;
  clearUndoOffers();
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
  if (boardMode === "demo") {
    enterPersonalBoard(loaded);
    void window.CherryAnalytics?.track("board_created");
  }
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
function syncPickFieldsFromDom() {
  for (const row of document.querySelectorAll("#picks .pick")) {
    const pick = picks.find((p) => String(p.id) === row.dataset.pickId);
    if (!pick) continue;
    for (const textarea of row.querySelectorAll("textarea[data-pick-field]")) {
      const field = textarea.dataset.pickField;
      if (field === "note" || field === "use" || field === "avoid")
        applyPickFieldInput(textarea, pick, field);
    }
  }
}
function syncNotesFromDom() {
  syncPickFieldsFromDom();
}
function aiPromptFlags() {
  return {
    tokens: $("ai-include-tokens")?.checked !== false,
    annotations: $("ai-include-annotations")?.checked !== false,
    coords: $("ai-include-coords")?.checked === true,
    exclusions: $("ai-include-exclusions")?.checked !== false,
  };
}
function pickBoardExportNote(p) {
  const parts = [];
  if ((p.use || "").trim()) parts.push("Use:\n" + p.use.trim());
  if ((p.avoid || "").trim()) parts.push("Avoid:\n" + p.avoid.trim());
  if ((p.note || "").trim()) parts.push("Notes:\n" + p.note.trim());
  return parts.join("\n\n");
}
function buildAiPromptMarkdown() {
  syncNotesFromDom();
  syncExclusionNotesFromDom();
  const flags = aiPromptFlags();
  const fromField = $("ai-objective")?.value?.trim();
  const stored = (() => {
    try {
      return localStorage.getItem(AI_OBJECTIVE_KEY) || "";
    } catch {
      return "";
    }
  })();
  const objective =
    fromField ||
    stored.trim() ||
    "Implement the selected visual references in the current project.";
  const lines = ["# Design brief", "", "## Objective", objective, ""];
  if (flags.exclusions && exclusions.length && window.CherryLib) {
    lines.push(
      ...window.CherryLib.exclusionBriefLines(exclusions, sources, {
        includeCoords: flags.coords,
      }),
    );
  }
  picks.forEach((p, index) => {
    const num = String(index + 1).padStart(2, "0");
    const sourceName = sources[p.source]?.name || "Source";
    const title =
      window.CherryLib?.pickBriefTitle?.(p, sourceName) ||
      sourceName;
    lines.push(`## Reference ${num} — ${title}`, "");
    if (window.CherryLib?.pickInstructionBriefLines) {
      lines.push(...window.CherryLib.pickInstructionBriefLines(p));
    } else {
      const note = (p.note || "").trim();
      lines.push("Notes:", note || "- Follow the cropped visual reference.", "");
    }
    const { cropWidthPx, cropHeightPx } = pickCropPx(p);
    if (cropWidthPx && cropHeightPx) {
      lines.push(
        `Reference dimensions (measured): ${cropWidthPx}×${cropHeightPx}px`,
        "",
      );
    }
    if (flags.tokens && p.designTokens?.v === 1 && window.CherryLib) {
      lines.push(...window.CherryLib.designTokensBriefMarkdown(p.designTokens));
    }
    if (flags.annotations && p.annotations?.items?.length && window.CherryLib) {
      lines.push("Annotations:");
      for (const a of window.CherryLib.annotationDescriptions(p.annotations))
        lines.push(`- ${a.label}`);
      lines.push("");
    }
    if (flags.coords) {
      lines.push(
        `Crop (normalized): x=${p.x.toFixed(4)}, y=${p.y.toFixed(4)}, w=${p.w.toFixed(4)}, h=${p.h.toFixed(4)}`,
        "",
      );
    }
    if (
      flags.exclusions &&
      exclusions.length &&
      window.CherryLib?.sourceHasExclusions(p.source, exclusions)
    ) {
      lines.push(
        "Respect Exclusions for this source — do not reproduce ignored regions or adjacent chrome.",
        "",
      );
    }
  });
  lines.push(
    "## Implementation",
    "Follow the existing project's stack and responsive conventions.",
    "Do not implement UI shown under Exclusions (ignored regions).",
    "Inspect the supplied reference images before implementing.",
    "",
    "## Images",
    "This clipboard text does not include image bytes. Use Copy board / Download PNG for a combined image, Export backup for agent tools, or the Cherrypick MCP server to fetch cropped pick images.",
    "",
  );
  return lines.join("\n");
}
const BOARD_EXPORT_WIDTH = 1200;
const BOARD_PAD = 48;
const BOARD_THUMB_COL = 520;
const BOARD_NOTE_GAP = 40;
const BOARD_HEADER = 168;
const BOARD_ROW_EDGE = 18;
const BOARD_NOTE_TOP = 92;
const BOARD_BOTTOM_PAD = 28;
const BOARD_THUMB_MIN = 160;
const BOARD_THUMB_MAX = 720;
const BOARD_ROW_INNER_PAD = 18;
const BOARD_MAX_PX_H = 16300;
const BOARD_MAX_PX_W = 16384;
const BOARD_PREFERRED_SCALE = 2;
let boardBrandLogo;

function boardCropPixels(box) {
  const img = sources[box.source]?.img;
  if (!img?.naturalWidth) return { sw: 1, sh: 1 };
  return {
    sw: Math.max(1, box.w * img.naturalWidth),
    sh: Math.max(1, box.h * img.naturalHeight),
  };
}
function boardThumbSlot(sw, sh) {
  const colW = BOARD_THUMB_COL;
  let drawH = colW * (sh / sw);
  let drawW = colW;
  if (drawH > BOARD_THUMB_MAX) {
    drawH = BOARD_THUMB_MAX;
    drawW = drawH * (sw / sh);
  }
  if (drawH < BOARD_THUMB_MIN) {
    drawH = BOARD_THUMB_MIN;
    drawW = Math.min(colW, drawH * (sw / sh));
  }
  const slotH = drawH + BOARD_ROW_INNER_PAD * 2;
  return { slotW: colW, slotH, innerW: drawW, innerH: drawH };
}
function boardExportLayout(measure) {
  syncNotesFromDom();
  syncExclusionNotesFromDom();
  const width = BOARD_EXPORT_WIDTH;
  const pad = BOARD_PAD;
  const noteX = pad + BOARD_THUMB_COL + BOARD_NOTE_GAP;
  const noteW = width - noteX - pad;
  let fontPx = 24;
  let lineH = 32;
  let rows = [];
  let totalH = 0;
  do {
    const noteFont = `${fontPx}px sans-serif`;
    const titleFont = "bold 18px sans-serif";
    measure.font = noteFont;
    rows = [];
    picks.forEach((p, pickIndex) => {
      const { sw, sh } = boardCropPixels(p);
      const thumb = boardThumbSlot(sw, sh);
      const noteText = pickBoardExportNote(p);
      const lines = noteText ? wrap(measure, noteText, noteW) : [];
      measure.font = titleFont;
      const title = `#${pickLabel(pickIndex)}  /  ${sources[p.source]?.name || "Source"}`;
      const titleLines = wrap(measure, title, noteW);
      const titleBlockH = titleLines.length * 22 + 8;
      measure.font = noteFont;
      const noteBlockH = lines.length
        ? BOARD_NOTE_TOP + lines.length * lineH + BOARD_BOTTOM_PAD
        : titleBlockH + 12;
      const height = Math.max(
        thumb.slotH + BOARD_ROW_EDGE * 2,
        titleBlockH + noteBlockH,
      );
      rows.push({
        kind: "pick",
        p,
        lines,
        titleLines,
        height,
        noteFont,
        lineH,
        thumb,
      });
    });
    if (exclusions.length) {
      rows.push({ kind: "exclusion-header", height: 56 });
      exclusions.forEach((ex) => {
        const { sw, sh } = boardCropPixels(ex);
        const thumb = boardThumbSlot(sw, sh);
        const note =
          (ex.note || "").trim() ||
          "Ignored region — do not copy this chrome into the implementation.";
        const lines = wrap(measure, note, noteW);
        measure.font = titleFont;
        const titleLines = wrap(
          measure,
          "Ignore  /  " + (sources[ex.source]?.name || "Source"),
          noteW,
        );
        const titleBlockH = titleLines.length * 22 + 8;
        measure.font = noteFont;
        const noteBlockH = BOARD_NOTE_TOP + lines.length * lineH + BOARD_BOTTOM_PAD;
        const height = Math.max(
          thumb.slotH + BOARD_ROW_EDGE * 2,
          titleBlockH + noteBlockH,
        );
        rows.push({
          kind: "exclusion",
          ex,
          lines,
          titleLines,
          height,
          noteFont,
          lineH,
          thumb,
        });
      });
    }
    totalH = BOARD_HEADER + rows.reduce((n, r) => n + r.height, 0);
    if (totalH <= BOARD_MAX_PX_H / BOARD_PREFERRED_SCALE || fontPx <= 14) break;
    fontPx -= 1;
    lineH -= 1;
  } while (true);
  let exportScale = BOARD_PREFERRED_SCALE;
  while (
    (totalH * exportScale > BOARD_MAX_PX_H ||
      width * exportScale > BOARD_MAX_PX_W) &&
    exportScale > 1
  )
    exportScale -= 0.25;
  exportScale = Math.max(1, exportScale);
  return { width, pad, noteX, noteW, rows, totalH, exportScale };
}
function loadBoardBrandLogo() {
  if (boardBrandLogo) return Promise.resolve(boardBrandLogo);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      boardBrandLogo = img;
      resolve(img);
    };
    img.onerror = () => reject(new Error("Brand logo failed to load."));
    img.src = "/icons/favicon-32.png";
  });
}
function drawBoardExportHeader(ctx, layout, logo) {
  const { width, pad } = layout;
  ctx.fillStyle = "#24251f";
  ctx.font = "bold 48px system-ui, sans-serif";
  ctx.fillText("Reference board", pad, 78);
  const brand = "cherrypick";
  ctx.font = "600 22px system-ui, sans-serif";
  const brandW = ctx.measureText(brand).width;
  const logoSz = 34;
  const brandX = width - pad - brandW;
  const brandY = 74;
  if (logo) {
    ctx.drawImage(logo, brandX - logoSz - 10, brandY - logoSz + 6, logoSz, logoSz);
  }
  ctx.fillStyle = "#3d3e38";
  ctx.fillText(brand, brandX, brandY);
}
function drawBoardExportThumb(ctx, row, x, y, pickOrExcl, isExclusion) {
  const { thumb } = row;
  const bg = isExclusion ? "#ebeae4" : "#e9e9e2";
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, thumb.slotW, thumb.slotH);
  const drawX = x + (thumb.slotW - thumb.innerW) / 2;
  const drawY = y + (thumb.slotH - thumb.innerH) / 2;
  if (isExclusion) drawExclusionThumb(ctx, pickOrExcl, drawX, drawY, thumb.innerW, thumb.innerH);
  else drawPickVisual(ctx, pickOrExcl, drawX, drawY, thumb.innerW, thumb.innerH);
}
function drawBoardExportRowText(ctx, row, layout, y) {
  const { noteX, noteW } = layout;
  const titleColor = row.kind === "pick" ? "#a22c40" : "#5c5660";
  ctx.fillStyle = titleColor;
  ctx.font = "bold 18px system-ui, sans-serif";
  let titleY = y + 44;
  row.titleLines.forEach((line) => {
    ctx.fillText(line, noteX, titleY, noteW);
    titleY += 22;
  });
  if (row.lines.length) {
    ctx.fillStyle = "#23241e";
    ctx.font = row.noteFont;
    let noteY = y + BOARD_NOTE_TOP;
    row.lines.forEach((line) => {
      ctx.fillText(line, noteX, noteY, noteW);
      noteY += row.lineH;
    });
  }
}
async function boardBlob() {
  const logo = await loadBoardBrandLogo().catch(() => null);
  const measure = canvas(1, 1).getContext("2d");
  const layout = boardExportLayout(measure);
  const { width, pad, rows, totalH, exportScale } = layout;
  const out = canvas(Math.round(width * exportScale), Math.round(totalH * exportScale));
  const ctx = out.getContext("2d");
  ctx.scale(exportScale, exportScale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#f8f7f3";
  ctx.fillRect(0, 0, width, totalH);
  drawBoardExportHeader(ctx, layout, logo);
  let y = BOARD_HEADER - 16;
  rows.forEach((row) => {
    if (row.kind === "exclusion-header") {
      ctx.fillStyle = "#d4d5ca";
      ctx.fillRect(pad, y + 8, width - 2 * pad, 1);
      ctx.fillStyle = "#5c5660";
      ctx.font = "bold 15px system-ui, sans-serif";
      ctx.fillText("Ignored regions — do not copy into implementation", pad, y + 40);
      y += row.height;
      return;
    }
    ctx.fillStyle = "#d4d5ca";
    ctx.fillRect(pad, y, width - 2 * pad, 1);
    const thumbY = y + BOARD_ROW_EDGE;
    const thumbX = pad;
    if (row.kind === "pick") {
      drawBoardExportThumb(ctx, row, thumbX, thumbY, row.p, false);
    } else {
      drawBoardExportThumb(ctx, row, thumbX, thumbY, row.ex, true);
    }
    drawBoardExportRowText(ctx, row, layout, y);
    y += row.height;
  });
  return new Promise((resolve, reject) =>
    out.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Export failed."))),
      "image/png",
    ),
  );
}
async function measureBoardExportForTest() {
  const measure = canvas(1, 1).getContext("2d");
  const layout = boardExportLayout(measure);
  const blob = await boardBlob();
  const buf = new Uint8Array(await blob.arrayBuffer());
  const pngW =
    (buf[16] << 24) | (buf[17] << 16) | (buf[18] << 8) | buf[19];
  const pngH =
    (buf[20] << 24) | (buf[21] << 16) | (buf[22] << 8) | buf[23];
  const pickThumbs = layout.rows
    .filter((r) => r.kind === "pick")
    .map((r) => r.thumb.innerH);
  return {
    pngW,
    pngH,
    exportScale: layout.exportScale,
    logicalWidth: layout.width,
    minPickThumbH: pickThumbs.length ? Math.min(...pickThumbs) : 0,
    pickCount: pickThumbs.length,
  };
}
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.write([
      new ClipboardItem({ "image/png": boardBlob() }),
    ]);
    status("Board copied. Paste it into your chat or document.");
    window.CherryBoardUi?.showBoardToast?.("Board PNG copied to clipboard.");
    window.CherryBoardUi?.flashButtonLabel?.($("copy"), "Copied", "Copy board PNG");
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
    if (boardMode === "personal") void window.CherryAnalytics?.track("png_exported");
    window.CherryBoardUi?.showBoardToast?.("PNG download started.");
    window.CherryGrowth?.onExportSuccess?.();
    CherryOnboarding.exportSucceeded?.();
  } catch {
    status("Export failed. Try a smaller board.");
  }
};
async function switchBoard(boardId, projectId) {
  if (boardMode === "personal") await flushPersist({ quiet: true });
  revokeAllSources();
  sources.length = 0;
  picks.length = 0;
  exclusions.length = 0;
  nextPick = 1;
  nextExclusion = 1;
  active = 0;
  const board = await CherryStorage.loadBoardRecord(boardId);
  if (!board) {
    status("Board not found.");
    return;
  }
  const meta = {
    v: 1,
    active: board.active,
    nextPick: board.nextPick,
    nextExclusion: board.nextExclusion ?? 1,
    sources: board.sources,
    picks: board.picks,
    exclusions: board.exclusions ?? [],
  };
  const blobs = board.sources.length
    ? await CherryStorage.loadBoardWithBlobs(board)
    : new Map();
  if (board.sources.length && !blobs) {
    status("Missing images for this board.");
    return;
  }
  await restoreBoard(meta, blobs || new Map());
  const pid = projectId || board.projectId;
  await CherryStorage.setActiveProjectAndBoard(pid, boardId);
  window.CherryWorkspaceBar?.refresh?.();
  status("Switched board.");
}
async function restoreBoard(meta, blobs) {
  boardMode = "personal";
  clearUndoOffers();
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
  nextExclusion = meta.nextExclusion || 1;
  picks.push(
    ...meta.picks.map((p) => normalizePickFields(p)),
  );
  exclusions.push(
    ...(meta.exclusions || []).map((e) => ({
      ...e,
      note: fitNote(e.note || "", MAX_EXCLUSION_NOTE_CHARS),
    })),
  );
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
    nextExclusion,
    sources: sources.map((s) => ({
      key: s.key,
      name: s.name,
      blob: s.blob,
      img: s.img,
      url: s.url,
      dirtyBlob: s.dirtyBlob,
    })),
    picks: picks.map((p) => ({ ...p })),
    exclusions: exclusions.map((e) => ({ ...e })),
  };
}
function restorePersonal(snap) {
  revokeAllSources();
  sources.length = 0;
  picks.length = 0;
  exclusions.length = 0;
  boardMode = snap.boardMode;
  active = snap.active;
  nextPick = snap.nextPick;
  nextExclusion = snap.nextExclusion ?? 1;
  sources.push(...snap.sources);
  picks.push(...snap.picks);
  exclusions.push(...(snap.exclusions || []));
  syncChrome();
  renderSource();
  renderPicks();
  stashMeta();
}
async function initDemo({
  withExamples = true,
  loadSamples = true,
  keepSourcesAlive = false,
} = {}) {
  boardMode = "demo";
  if (keepSourcesAlive) sources.length = 0;
  else {
    revokeAllSources();
    sources.length = 0;
  }
  picks.length = 0;
  exclusions.length = 0;
  nextPick = 1;
  nextExclusion = 1;
  active = 0;
  if (loadSamples) {
    const loaded = await Promise.all(
      samples.map(async (s) => ({ name: s.name, img: await imageFrom(s.src) })),
    );
    sources.push(...loaded);
  }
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
        nextExclusion = meta.nextExclusion || 1;
        active = meta.active || 0;
        picks.push(...meta.picks.map((p) => normalizePickFields(p)));
        exclusions.push(
          ...(meta.exclusions || []).map((e) => ({
            ...e,
            note: fitNote(e.note || "", MAX_EXCLUSION_NOTE_CHARS),
          })),
        );
        syncChrome();
        renderSource();
        renderPicks();
        stashMeta();
      }
      return;
    }
    startTour = CherryOnboarding.shouldAutoStart(false);
    await initDemo({ withExamples: false, loadSamples: false });
  } catch {
    revokeAllSources();
    sources.length = 0;
    picks.length = 0;
    exclusions.length = 0;
    try {
      await initDemo();
    } catch {
      boardMode = "demo";
      syncChrome();
    }
    status("Saved board could not be restored.");
  } finally {
    document.body.classList.remove("booting");
    if (boardMode === "personal") {
      window.CherryBoardUi?.markHasBoard?.();
    }
    window.CherryWorkspaceBar?.wire?.();
    window.CherryWorkspaceBar?.refresh?.();
  }
  if (location.hash === "#how-it-works") {
    CherryOnboarding.start({ fromPersonal: boardMode === "personal" });
    history.replaceState(
      null,
      "",
      `${location.pathname}${location.search}#editor`,
    );
  } else if (startTour) {
    CherryOnboarding.start();
  }
}
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== "string" || !dataUrl.includes(","))
        return reject(new Error("Could not encode image."));
      resolve(dataUrl.split(",")[1]);
    };
    reader.onerror = () => reject(reader.error || new Error("Read failed."));
    reader.readAsDataURL(blob);
  });
}
function base64ToBlob(b64, type) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: type || "application/octet-stream" });
}
function validateBackupBoard(board) {
  if (!board || board.v !== 1) throw new Error("Unsupported board version.");
  if (!Array.isArray(board.sources) || !Array.isArray(board.picks))
    throw new Error("Backup is missing board data.");
  for (const s of board.sources) {
    if (!s.key || !s.name || !s.type || !s.data)
      throw new Error("Backup has an invalid source entry.");
    if (typeof s.data !== "string") throw new Error("Invalid image data.");
  }
  for (const p of board.picks) {
    if (
      typeof p.source !== "number" ||
      typeof p.id !== "number" ||
      [p.x, p.y, p.w, p.h].some((n) => typeof n !== "number")
    )
      throw new Error("Backup has an invalid pick.");
    if (p.source < 0 || p.source >= board.sources.length)
      throw new Error("Backup pick references a missing source.");
  }
  if (board.exclusions != null) {
    if (!Array.isArray(board.exclusions))
      throw new Error("Backup has invalid exclusions.");
    for (const ex of board.exclusions) {
      if (
        typeof ex.source !== "number" ||
        typeof ex.id !== "number" ||
        [ex.x, ex.y, ex.w, ex.h].some((n) => typeof n !== "number")
      )
        throw new Error("Backup has an invalid exclusion.");
      if (ex.source < 0 || ex.source >= board.sources.length)
        throw new Error("Backup exclusion references a missing source.");
    }
  }
  return board;
}
function parseBackupFile(text) {
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error("That file is not valid JSON.");
  }
  if (payload?.cherrypick !== BACKUP_FORMAT || !payload.board)
    throw new Error("That is not a cherrypick backup file.");
  return validateBackupBoard(payload.board);
}
async function buildBackupPayload() {
  syncNotesFromDom();
  syncExclusionNotesFromDom();
  const board = {
    v: 1,
    active,
    nextPick,
    nextExclusion,
    sources: [],
    picks: picks.map(serializePick),
    exclusions: exclusions.map(serializeExclusion),
  };
  for (const s of sources) {
    let blob = s.blob;
    if (!blob && s.url) {
      try {
        blob = await fetch(s.url).then((r) => r.blob());
      } catch {
        throw new Error("Could not read image for “" + s.name + "”.");
      }
    }
    if (!blob) throw new Error("Could not read image for “" + s.name + "”.");
    board.sources.push({
      key: s.key,
      name: s.name,
      type: blob.type || "image/png",
      data: await blobToBase64(blob),
    });
  }
  return {
    cherrypick: BACKUP_FORMAT,
    exportedAt: Date.now(),
    board,
  };
}
async function applyBackupBoard(board) {
  const loadedSources = [];
  for (const src of board.sources) {
    const blob = base64ToBlob(src.data, src.type);
    const url = URL.createObjectURL(blob);
    const img = await imageFrom(url);
    loadedSources.push({
      key: src.key || newSourceKey(),
      name: src.name,
      img,
      blob,
      url,
      dirtyBlob: true,
    });
  }
  revokeAllSources();
  sources.length = 0;
  picks.length = 0;
  exclusions.length = 0;
  sources.push(...loadedSources);
  active = sources.length
    ? Math.min(board.active ?? 0, sources.length - 1)
    : 0;
  nextPick = board.nextPick || 1;
  nextExclusion = board.nextExclusion || 1;
  picks.push(...board.picks.map((p) => normalizePickFields(p)));
  exclusions.push(
    ...(board.exclusions || []).map((e) => ({
      ...e,
      note: fitNote(e.note || "", MAX_EXCLUSION_NOTE_CHARS),
    })),
  );
  boardMode = "personal";
  cancelDrag();
  clearUndoOffers();
  syncChrome();
  renderSource();
  renderPicks();
}
async function exportBackupFile() {
  if (boardMode !== "personal") return;
  try {
    const payload = await buildBackupPayload();
    const blob = new Blob([JSON.stringify(payload)], {
      type: "application/json",
    });
    const stamp = new Date().toISOString().slice(0, 10);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cherrypick-backup-" + stamp + ".cherrypick";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    status("Backup exported. Store the file somewhere you trust.");
    void window.CherryAnalytics?.track("backup_exported");
  } catch (e) {
    status(e.message || "Could not export backup.");
  }
}
async function importBackupFile(file) {
  if (boardMode !== "personal" || !file) return;
  let board;
  try {
    const text = await file.text();
    if (text.length > 80_000_000)
      throw new Error("Backup file is too large.");
    board = parseBackupFile(text);
  } catch (e) {
    status(e.message || "Invalid backup file.");
    return;
  }
  const hasBoard = sources.length || picks.length;
  if (
    hasBoard &&
    !confirm(
      "Import backup? This replaces your current board on this device.",
    )
  )
    return;
  const rollback = capturePersonal();
  const oldKeys = sources.map((s) => s.key);
  try {
    await applyBackupBoard(board);
    await flushPersist({ deletes: oldKeys, quiet: false });
    stashMeta();
    status("Backup imported.");
  } catch (e) {
    restorePersonal(rollback);
    status(
      e.message || "Import failed. Your previous board was restored.",
    );
  }
}
const aiObjective = $("ai-objective");
if (aiObjective) {
  try {
    const saved = localStorage.getItem(AI_OBJECTIVE_KEY);
    if (saved) aiObjective.value = saved;
  } catch {}
  aiObjective.addEventListener("input", () => {
    try {
      localStorage.setItem(AI_OBJECTIVE_KEY, aiObjective.value);
    } catch {}
  });
}
$("copy-ai-prompt")?.addEventListener("click", () => {
  void navigator.clipboard
    .writeText(buildAiPromptMarkdown())
    .then(() => {
      status("AI prompt copied. Images are not included — use Copy board PNG, PNG download, or MCP.");
      if (boardMode === "personal") void window.CherryAnalytics?.track("ai_prompt_copied");
      window.CherryBoardUi?.showBoardToast?.("AI prompt copied to clipboard.");
      window.CherryBoardUi?.flashButtonLabel?.(
        $("copy-ai-prompt"),
        "Copied",
        "Copy AI prompt",
      );
      window.CherryGrowth?.onExportSuccess?.();
    })
    .catch(() =>
      status("Clipboard unavailable. Allow clipboard access or copy manually."),
    );
});
$("undo-remove")?.addEventListener("click", undoRemove);
$("stage-mode-reference")?.addEventListener("click", () =>
  setStageMode("reference"),
);
$("stage-mode-ignore")?.addEventListener("click", () => setStageMode("ignore"));
bindStageKeyboardShortcuts();
$("export-backup")?.addEventListener("click", exportBackupFile);
$("import-backup")?.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  e.target.value = "";
  void importBackupFile(file);
});
$("new-board").onclick = async () => {
  if (
    (sources.length || picks.length) &&
    !confirm(
      "Start a new board? Your current images and picks will be cleared.",
    )
  )
    return;
  const name = prompt("Board name", "Untitled board");
  if (name === null) return;
  await flushPersist({ quiet: true });
  const ws = await CherryStorage.getWorkspace();
  const board = await CherryStorage.createBoardInProject(
    ws.activeProjectId,
    name.trim() || "Untitled board",
  );
  const deletes = sources.map((s) => s.key);
  revokeAllSources();
  sources.length = 0;
  picks.length = 0;
  exclusions.length = 0;
  nextPick = 1;
  nextExclusion = 1;
  active = 0;
  boardMode = "personal";
  cancelDrag();
  clearUndoOffers();
  syncChrome();
  renderSource();
  renderPicks();
  try {
    localStorage.removeItem(STASH_KEY);
  } catch {}
  await CherryStorage.setActiveProjectAndBoard(ws.activeProjectId, board.id);
  for (const key of deletes) {
    try {
      await CherryStorage.getBlob(key);
    } catch {}
  }
  await flushPersist({ deletes, quiet: false });
  window.CherryWorkspaceBar?.refresh?.();
  status("New board started.");
  void window.CherryAnalytics?.track("board_created");
};
window.CherryEditor = { switchBoard, measureBoardExportForTest };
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
  enterDemoTour: (keepSourcesAlive) =>
    initDemo({ withExamples: false, keepSourcesAlive: !!keepSourcesAlive }),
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
async function waitBootReady() {
  if (!document.body.classList.contains("booting")) return;
  await new Promise((resolve) => {
    const tick = () => {
      if (!document.body.classList.contains("booting")) resolve();
      else requestAnimationFrame(tick);
    };
    tick();
  });
}
async function importExtensionCapture(payload) {
  const raw = atob(payload.pngBase64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  const blob = new Blob([bytes], { type: "image/png" });
  const fname = payload.filename || "web-capture.png";
  const file = new File([blob], fname, { type: "image/png" });
  await importFiles([file]);
  const title = (payload.title || "").trim();
  if (title && sources.length) {
    sources[sources.length - 1].name = title.slice(0, 120);
    renderSource();
  }
  const note = (payload.note || "").trim();
  if (note) addPick({ x: 0, y: 0, w: 1, h: 1 }, note);
}
document.addEventListener("cherrypick-extension-import", async (e) => {
  const host = location.hostname;
  const allowed =
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "cherrypick.tolgahanbora.com";
  if (!allowed) return;
  if (e.detail?.source !== "cherrypick-extension") return;
  const { requestId, payload } = e.detail;
  const respond = (result) => {
    document.dispatchEvent(
      new CustomEvent("cherrypick-extension-import-result", {
        detail: { requestId, ...result },
      }),
    );
  };
  try {
    const title = payload?.title || "Web capture";
    const ok = confirm(
      `Add capture from “${title}” to your board?\n\nYour existing sources and picks stay in place.`,
    );
    if (!ok) {
      respond({ ok: false, cancelled: true });
      return;
    }
    await waitBootReady();
    await importExtensionCapture(payload);
    respond({ ok: true });
  } catch (err) {
    respond({ ok: false, error: err?.message || "Import failed." });
  }
});
async function openAnnotateForPick(pick) {
  if (boardMode !== "personal") {
    status("Start a personal board before annotating picks.");
    return;
  }
  try {
    await whenLibReady();
    const mod = await import("/js/annotation-editor.mjs");
    const img = sources[pick.source]?.img;
    if (!img) return;
    mod.openAnnotationEditor({
      pick,
      layer: pick.annotations || { v: 1, items: [] },
      renderBase(ctx, w, h) {
        const sw = pick.w * img.naturalWidth;
        const sh = pick.h * img.naturalHeight;
        ctx.drawImage(
          img,
          pick.x * img.naturalWidth,
          pick.y * img.naturalHeight,
          sw,
          sh,
          0,
          0,
          w,
          h,
        );
      },
      onSave(saved) {
        pick.annotations = saved;
        renderPicks();
        schedulePersist({ quiet: false });
        status("Annotations saved on this pick.");
      },
      onCancel() {
        status("Annotation edits discarded.");
      },
    });
  } catch {
    status("Could not open the annotation editor.");
  }
}
async function openTokensForPick(pick) {
  if (boardMode !== "personal") {
    status("Start a personal board before extracting tokens.");
    return;
  }
  const lib = await whenLibReady();
  const img = sources[pick.source]?.img;
  if (!img) return;
  status("Extracting design tokens locally…");
  const sw = pick.w * img.naturalWidth;
  const sh = pick.h * img.naturalHeight;
  const max = 256;
  const cw = Math.max(1, Math.round(Math.min(max, sw)));
  const ch = Math.max(1, Math.round((sh / sw) * cw));
  const c = canvas(cw, ch);
  c.getContext("2d").drawImage(
    img,
    pick.x * img.naturalWidth,
    pick.y * img.naturalHeight,
    sw,
    sh,
    0,
    0,
    cw,
    ch,
  );
  pick.designTokens = lib.extractDesignTokensFromSource(c, pickCropPx(pick));
  const dlg = $("token-dialog");
  const out = $("token-dialog-body");
  if (dlg && out) {
    const palette = pick.designTokens.colors?.palette || [];
    out.replaceChildren();
    const swatches = document.createElement("div");
    swatches.className = "token-swatches";
    for (const c of palette.slice(0, 8)) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "token-swatch";
      chip.style.background = c.hex;
      chip.title = `Copy ${c.hex}`;
      chip.onclick = async () => {
        try {
          await navigator.clipboard.writeText(c.hex);
          status(c.hex + " copied.");
        } catch {
          status("Could not copy color.");
        }
      };
      swatches.append(chip);
    }
  out.append(swatches);
    const pre = document.createElement("pre");
    pre.className = "code-block";
    pre.textContent = lib.tokensToCssVars(pick.designTokens);
    out.append(pre);
    window.CherryModal?.open(dlg);
  }
  renderPicks();
  schedulePersist({ quiet: false });
  status("Design tokens extracted for this pick.");
}
function closeTokenDialog() {
  const dlg = $("token-dialog");
  if (dlg) window.CherryModal?.close(dlg);
}
$("token-dialog-close")?.addEventListener("click", closeTokenDialog);
let capturePreviewVideo = null;
async function runScreenCaptureFlow() {
  const dialog = $("capture-dialog");
  const preview = $("capture-preview");
  const msg = $("capture-message");
  const btnStart = $("capture-start");
  const btnGrab = $("capture-grab");
  const btnCancel = $("capture-cancel");
  if (!dialog || !preview || !msg || !btnStart || !btnGrab || !btnCancel) {
    status("Screen capture UI is not available. Reload the page.");
    return;
  }
  if (!window.CherryScreenCapture) {
    status("Screen capture module did not load. Reload the page.");
    return;
  }
  if (!window.CherryModal) {
    status("Dialog helper did not load. Reload the page.");
    return;
  }
  if (!CherryScreenCapture.isSupported()) {
    status(
      "Screen capture is not supported here. Use Upload image or Paste screenshot instead.",
    );
    return;
  }
  const cleanup = () => {
    CherryScreenCapture.stopStream();
    if (capturePreviewVideo) {
      capturePreviewVideo.srcObject = null;
      capturePreviewVideo.remove();
      capturePreviewVideo = null;
    }
    preview.replaceChildren();
    window.CherryModal?.close(dialog);
    btnGrab.hidden = true;
  };
  msg.textContent =
    "Choose a tab, window, or screen. Cherrypick captures one still frame — no recording is saved.";
  btnGrab.hidden = true;
  window.CherryModal?.open(dialog);
  btnCancel.onclick = () => {
    cleanup();
    status("Screen capture cancelled.");
  };
  btnStart.onclick = async () => {
    try {
      const { video } = await CherryScreenCapture.startPreview();
      capturePreviewVideo = video;
      video.className = "capture-video";
      preview.replaceChildren(video);
      btnGrab.hidden = false;
      msg.textContent = "Preview ready. Choose Capture image when the right frame is visible.";
    } catch (e) {
      cleanup();
      if (e?.name === "NotAllowedError")
        status("Screen capture permission denied.");
      else status("Screen capture cancelled or unavailable.");
    }
  };
  btnGrab.onclick = async () => {
    if (!capturePreviewVideo) return;
    try {
      const { blob, width, height } = await CherryScreenCapture.grabFrame(
        capturePreviewVideo,
      );
      cleanup();
      const file = new File(
        [blob],
        "screen-capture-" + Date.now() + ".png",
        { type: "image/png" },
      );
      await importFiles([file]);
      status(`Screen captured (${width}×${height}). Drag to pick a region.`);
    } catch {
      cleanup();
      status("Could not capture a frame. Try again or upload an image.");
    }
  };
}
$("capture-screen")?.addEventListener("click", () => void runScreenCaptureFlow());
$("empty-capture")?.addEventListener("click", () => void runScreenCaptureFlow());
document.querySelector("[data-empty-upload]")?.addEventListener("change", (e) => {
  const input = e.target;
  const files = input?.files;
  if (files?.length) void importFiles([...files]);
  if (input) input.value = "";
});
function bindEditorModals() {
  if (!window.CherryModal) return;
  for (const id of [
    "demo-video-dialog",
    "mcp-sync-dialog",
    "capture-dialog",
    "token-dialog",
    "annotation-editor",
    "shortcuts-dialog",
  ]) {
    const el = $(id);
    if (el) CherryModal.bind(el);
  }
}
bindEditorModals();
window.CherryBoard = Object.freeze({
  setStageMode,
  loadSampleBoard: () => initDemo({ withExamples: true, loadSamples: true }),
});
bootstrap();
