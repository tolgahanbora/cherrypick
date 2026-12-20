/**
 * Aligned pixel difference (not a design quality score).
 * @param {ImageData} refA
 * @param {ImageData} refB same width/height
 * @param {{ threshold?: number }} opts RGB channel max delta 0-255
 */
export function computePixelDiff(refA, refB, opts = {}) {
  const threshold = opts.threshold ?? 24;
  if (refA.width !== refB.width || refA.height !== refB.height) {
    return {
      error: "dimension_mismatch",
      width: refA.width,
      height: refA.height,
      otherWidth: refB.width,
      otherHeight: refB.height,
    };
  }
  const w = refA.width;
  const h = refA.height;
  const total = w * h;
  let changed = 0;
  const heat = new Uint8ClampedArray(total * 4);
  for (let i = 0; i < total; i++) {
    const o = i * 4;
    const a0 = refA.data[o + 3];
    const b0 = refB.data[o + 3];
    if (a0 < 16 && b0 < 16) {
      heat[o + 3] = 0;
      continue;
    }
    const dr = Math.abs(refA.data[o] - refB.data[o]);
    const dg = Math.abs(refA.data[o + 1] - refB.data[o + 1]);
    const db = Math.abs(refA.data[o + 2] - refB.data[o + 2]);
    const da = Math.abs(a0 - b0);
    if (Math.max(dr, dg, db, da) > threshold) {
      changed++;
      heat[o] = 255;
      heat[o + 1] = 60;
      heat[o + 2] = 80;
      heat[o + 3] = 200;
    }
  }
  return {
    width: w,
    height: h,
    changedPixels: changed,
    totalPixels: total,
    changedRatio: total ? changed / total : 0,
    heatmapData: heat,
  };
}

export function drawAlignedImageData(ctx, data, x, y, w, h) {
  const c =
    typeof OffscreenCanvas !== "undefined"
      ? new OffscreenCanvas(data.width, data.height)
      : (() => {
          const el = document.createElement("canvas");
          el.width = data.width;
          el.height = data.height;
          return el;
        })();
  c.getContext("2d").putImageData(data, 0, 0);
  ctx.drawImage(c, x, y, w, h);
}

/** Downsample large images before diff (max edge). */
export function imageDataDownsample(data, maxEdge = 1200) {
  const w = data.width;
  const h = data.height;
  const scale = Math.min(1, maxEdge / Math.max(w, h));
  if (scale >= 1) return data;
  const nw = Math.max(1, Math.round(w * scale));
  const nh = Math.max(1, Math.round(h * scale));
  const c = document.createElement("canvas");
  c.width = nw;
  c.height = nh;
  const x = document.createElement("canvas");
  x.width = w;
  x.height = h;
  x.getContext("2d").putImageData(data, 0, 0);
  c.getContext("2d").drawImage(x, 0, 0, nw, nh);
  return c.getContext("2d").getImageData(0, 0, nw, nh);
}

export function imageToImageData(img, maxEdge = 1200) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const scale = Math.min(1, maxEdge / Math.max(w, h));
  const cw = Math.max(1, Math.round(w * scale));
  const ch = Math.max(1, Math.round(h * scale));
  const c = document.createElement("canvas");
  c.width = cw;
  c.height = ch;
  c.getContext("2d").drawImage(img, 0, 0, cw, ch);
  return c.getContext("2d").getImageData(0, 0, cw, ch);
}

export function applyAlignmentDraw(
  ctx,
  img,
  destW,
  destH,
  crop,
  offsetX,
  offsetY,
  scale,
) {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const sx = (crop?.x ?? 0) * iw;
  const sy = (crop?.y ?? 0) * ih;
  const sw = (crop?.w ?? 1) * iw;
  const sh = (crop?.h ?? 1) * ih;
  const s = scale ?? 1;
  const dw = sw * s;
  const dh = sh * s;
  const fit = Math.min(destW / dw, destH / dh);
  const drawW = dw * fit;
  const drawH = dh * fit;
  const ox = (destW - drawW) / 2 + (offsetX ?? 0);
  const oy = (destH - drawH) / 2 + (offsetY ?? 0);
  ctx.drawImage(img, sx, sy, sw, sh, ox, oy, drawW, drawH);
  return { drawW, drawH, ox, oy, fitScale: fit * s };
}