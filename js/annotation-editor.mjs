import {
  normalizeAnnotationLayer,
  drawAnnotations,
} from "/lib/annotations.mjs";

const TOOLS = [
  "select",
  "arrow",
  "rect",
  "ellipse",
  "path",
  "highlight",
  "marker",
  "text",
];

function uid() {
  return crypto.randomUUID();
}

function cloneLayer(layer) {
  return JSON.parse(JSON.stringify(normalizeAnnotationLayer(layer)));
}

/**
 * @param {{
 *   pick: object,
 *   renderBase: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
 *   layer: object,
 *   onSave: (layer: object) => void,
 *   onCancel: () => void,
 * }} opts
 */
export function openAnnotationEditor(opts) {
  const root = document.getElementById("annotation-editor");
  const canvas = /** @type {HTMLCanvasElement} */ (
    document.getElementById("annotation-canvas")
  );
  if (!root || !canvas) return;
  const ctx = canvas.getContext("2d");
  let tool = "arrow";
  let color = "#A72E41";
  let strokeWidth = 3;
  let opacity = 1;
  let fontSize = 14;
  let layer = cloneLayer(opts.layer);
  let undoStack = [];
  let redoStack = [];
  let draft = null;
  let selectedId = null;
  let pointerId = null;
  let markerSeq = 1;

  function pushUndo() {
    undoStack.push(cloneLayer(layer));
    redoStack = [];
    if (undoStack.length > 40) undoStack.shift();
  }

  function repaint() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    opts.renderBase(ctx, w, h);
    drawAnnotations(ctx, layer, 0, 0, w, h);
    if (draft?.preview) {
      ctx.save();
      ctx.globalAlpha = 0.6;
      drawAnnotations(
        ctx,
        { v: 1, items: [draft.preview] },
        0,
        0,
        w,
        h,
      );
      ctx.restore();
    }
  }

  function norm(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    };
  }

  function style() {
    return { color, strokeWidth, opacity, fontSize };
  }

  function fitCanvas() {
    const maxW = Math.min(920, window.innerWidth - 48);
    const maxH = Math.min(520, window.innerHeight - 220);
    canvas.width = Math.round(maxW);
    canvas.height = Math.round(maxH);
    repaint();
  }

  function bindToolButtons() {
    root.querySelectorAll("[data-ann-tool]").forEach((btn) => {
      btn.onclick = () => {
        tool = btn.getAttribute("data-ann-tool");
        root.querySelectorAll("[data-ann-tool]").forEach((b) =>
          b.setAttribute("aria-pressed", String(b === btn)),
        );
      };
    });
  }

  function commitDraft() {
    if (!draft?.preview) return;
    pushUndo();
    layer.items.push(draft.preview);
    draft = null;
    repaint();
  }

  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    pointerId = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    const p = norm(e);
    if (tool === "select") {
      selectedId = null;
      return;
    }
    if (tool === "text") {
      const text = prompt("Label text (optional):", "") ?? "";
      pushUndo();
      layer.items.push({
        id: uid(),
        type: "text",
        style: style(),
        data: { x: p.x, y: p.y, text: text.slice(0, 240) },
      });
      repaint();
      return;
    }
    if (tool === "marker") {
      pushUndo();
      layer.items.push({
        id: uid(),
        type: "marker",
        style: style(),
        data: { x: p.x, y: p.y, n: markerSeq++ },
      });
      repaint();
      return;
    }
    if (tool === "path") {
      draft = {
        type: "path",
        points: [p],
        preview: {
          id: "draft",
          type: "path",
          style: style(),
          data: { points: [p] },
        },
      };
      return;
    }
    draft = { type: tool, start: p, current: p };
  };

  canvas.onpointermove = (e) => {
    if (pointerId !== e.pointerId || !draft) return;
    const p = norm(e);
    if (draft.type === "path") {
      const last = draft.points[draft.points.length - 1];
      if (Math.hypot(last.x - p.x, last.y - p.y) > 0.004)
        draft.points.push(p);
      draft.preview = {
        id: "draft",
        type: "path",
        style: style(),
        data: { points: [...draft.points] },
      };
    } else if (draft.type === "arrow") {
      draft.preview = {
        id: "draft",
        type: "arrow",
        style: style(),
        data: {
          x1: draft.start.x,
          y1: draft.start.y,
          x2: p.x,
          y2: p.y,
        },
      };
    } else {
      const x = Math.min(draft.start.x, p.x);
      const y = Math.min(draft.start.y, p.y);
      const w = Math.abs(p.x - draft.start.x);
      const h = Math.abs(p.y - draft.start.y);
      const t =
        draft.type === "ellipse" ? "ellipse" : draft.type === "highlight" ? "highlight" : "rect";
      draft.preview = {
        id: "draft",
        type: t,
        style: style(),
        data: { x, y, w, h },
      };
    }
    repaint();
  };

  const endPointer = (e) => {
    if (pointerId !== e.pointerId) return;
    if (draft?.preview && draft.type !== "path") {
      pushUndo();
      layer.items.push({ ...draft.preview, id: uid() });
    } else if (draft?.type === "path" && draft.points?.length > 1) {
      pushUndo();
      layer.items.push({
        id: uid(),
        type: "path",
        style: style(),
        data: { points: draft.points },
      });
    }
    draft = null;
    pointerId = null;
    repaint();
  };
  canvas.onpointerup = endPointer;
  canvas.onlostpointercapture = endPointer;

  root.querySelector("#annotation-undo").onclick = () => {
    if (!undoStack.length) return;
    redoStack.push(cloneLayer(layer));
    layer = undoStack.pop();
    repaint();
  };
  root.querySelector("#annotation-redo").onclick = () => {
    if (!redoStack.length) return;
    undoStack.push(cloneLayer(layer));
    layer = redoStack.pop();
    repaint();
  };
  root.querySelector("#annotation-delete").onclick = () => {
    if (!selectedId) return;
    pushUndo();
    layer.items = layer.items.filter((it) => it.id !== selectedId);
    selectedId = null;
    repaint();
  };
  root.querySelector("#annotation-save").onclick = () => {
    opts.onSave(normalizeAnnotationLayer(layer));
    close();
  };
  root.querySelector("#annotation-cancel").onclick = () => {
    opts.onCancel();
    close();
  };

  function close() {
    root.hidden = true;
    document.body.classList.remove("annotation-open");
    canvas.onpointerdown = null;
    canvas.onpointermove = null;
    canvas.onpointerup = null;
    canvas.onlostpointercapture = null;
  }

  const colorInput = root.querySelector("#annotation-color");
  const strokeInput = root.querySelector("#annotation-stroke");
  const opacityInput = root.querySelector("#annotation-opacity");
  const fontInput = root.querySelector("#annotation-font-size");
  if (colorInput) colorInput.oninput = () => (color = colorInput.value);
  if (strokeInput)
    strokeInput.oninput = () =>
      (strokeWidth = Number(strokeInput.value) || 2);
  if (opacityInput)
    opacityInput.oninput = () => (opacity = Number(opacityInput.value) || 1);
  if (fontInput)
    fontInput.oninput = () => (fontSize = Number(fontInput.value) || 14);

  bindToolButtons();
  fitCanvas();
  window.addEventListener("resize", fitCanvas, { once: false });
  root.hidden = false;
  document.body.classList.add("annotation-open");
  repaint();
}