export const ANNOTATION_LAYER_VERSION = 1;

export const ANNOTATION_TYPES = [
  "arrow",
  "rect",
  "ellipse",
  "path",
  "highlight",
  "marker",
  "text",
];

/** @typedef {{ color: string, strokeWidth: number, opacity: number, fontSize?: number }} AnnotationStyle */

/**
 * @param {unknown} layer
 */
export function normalizeAnnotationLayer(layer) {
  if (!layer || layer.v !== ANNOTATION_LAYER_VERSION) return { v: 1, items: [] };
  if (!Array.isArray(layer.items)) return { v: 1, items: [] };
  const items = layer.items
    .filter((it) => it && ANNOTATION_TYPES.includes(it.type))
    .map((it) => ({
      id: String(it.id || cryptoRandomId()),
      type: it.type,
      style: {
        color: String(it.style?.color || "#A72E41"),
        strokeWidth: Number(it.style?.strokeWidth) || 2,
        opacity: Number(it.style?.opacity ?? 1),
        fontSize: Number(it.style?.fontSize) || 14,
      },
      data: sanitizeData(it.type, it.data),
    }));
  return { v: 1, items };
}

function cryptoRandomId() {
  if (typeof globalThis.crypto?.randomUUID === "function")
    return globalThis.crypto.randomUUID();
  return `ann-${Math.random().toString(36).slice(2, 11)}`;
}

function sanitizeData(type, data) {
  const d = data && typeof data === "object" ? { ...data } : {};
  if (type === "text") {
    return {
      x: clamp01(d.x),
      y: clamp01(d.y),
      text: String(d.text || "").slice(0, 240),
    };
  }
  if (type === "marker") {
    return { x: clamp01(d.x), y: clamp01(d.y), n: Number(d.n) || 1 };
  }
  if (type === "path") {
    const points = Array.isArray(d.points)
      ? d.points
          .map((p) => ({ x: clamp01(p.x), y: clamp01(p.y) }))
          .slice(0, 400)
      : [];
    return { points };
  }
  if (type === "arrow") {
    return {
      x1: clamp01(d.x1),
      y1: clamp01(d.y1),
      x2: clamp01(d.x2),
      y2: clamp01(d.y2),
    };
  }
  return {
    x: clamp01(d.x),
    y: clamp01(d.y),
    w: clamp01(d.w),
    h: clamp01(d.h),
    ...(type === "ellipse"
      ? {}
      : {}),
  };
}

function clamp01(n) {
  const x = Number(n);
  if (!Number.isFinite(x)) return 0;
  return Math.min(1, Math.max(0, x));
}

/**
 * Draw annotations onto ctx; box is destination pixel rect.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ v: number, items: any[] }} layer
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 */
export function drawAnnotations(ctx, layer, x, y, w, h) {
  const norm = normalizeAnnotationLayer(layer);
  for (const item of norm.items) {
    ctx.save();
    const style = item.style;
    ctx.globalAlpha = style.opacity;
    ctx.strokeStyle = style.color;
    ctx.fillStyle = style.color;
    ctx.lineWidth = Math.max(1, style.strokeWidth);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const px = (nx) => x + nx * w;
    const py = (ny) => y + ny * h;
    const d = item.data;
    switch (item.type) {
      case "arrow": {
        const x1 = px(d.x1),
          y1 = py(d.y1),
          x2 = px(d.x2),
          y2 = py(d.y2);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        const ang = Math.atan2(y2 - y1, x2 - x1);
        const len = 8 + style.strokeWidth * 2;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(
          x2 - len * Math.cos(ang - 0.4),
          y2 - len * Math.sin(ang - 0.4),
        );
        ctx.lineTo(
          x2 - len * Math.cos(ang + 0.4),
          y2 - len * Math.sin(ang + 0.4),
        );
        ctx.closePath();
        ctx.fill();
        break;
      }
      case "rect":
        ctx.strokeRect(px(d.x), py(d.y), d.w * w, d.h * h);
        break;
      case "ellipse": {
        const cx = px(d.x + d.w / 2);
        const cy = py(d.y + d.h / 2);
        ctx.beginPath();
        ctx.ellipse(cx, cy, (d.w * w) / 2, (d.h * h) / 2, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case "highlight":
        ctx.globalAlpha = Math.min(0.45, style.opacity);
        ctx.fillStyle = style.color;
        ctx.fillRect(px(d.x), py(d.y), d.w * w, d.h * h);
        break;
      case "path": {
        const pts = d.points || [];
        if (pts.length < 2) break;
        ctx.beginPath();
        ctx.moveTo(px(pts[0].x), py(pts[0].y));
        for (let i = 1; i < pts.length; i++)
          ctx.lineTo(px(pts[i].x), py(pts[i].y));
        ctx.stroke();
        break;
      }
      case "marker": {
        const mx = px(d.x),
          my = py(d.y);
        const r = 10 + style.strokeWidth;
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fffefb";
        ctx.font = `bold ${style.fontSize}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(d.n), mx, my + 1);
        break;
      }
      case "text": {
        ctx.font = `${style.fontSize}px sans-serif`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillStyle = style.color;
        ctx.fillText(d.text || "", px(d.x), py(d.y), w * 0.9);
        break;
      }
      default:
        break;
    }
    ctx.restore();
  }
}

export function annotationDescriptions(layer) {
  return normalizeAnnotationLayer(layer).items.map((item, i) => {
    const label =
      item.type === "text"
        ? `Text: ${item.data.text}`
        : item.type === "marker"
          ? `Marker ${item.data.n}`
          : `${item.type} annotation`;
    return { index: i + 1, type: item.type, label };
  });
}