/** @param {Uint8ClampedArray} data RGBA */
function rgbDist(a, b) {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return dr * dr + dg * dg + db * db;
}

function medianCut(buckets, maxColors) {
  while (buckets.length < maxColors) {
    let bestIdx = -1;
    let bestRange = -1;
    for (let i = 0; i < buckets.length; i++) {
      const pts = buckets[i];
      if (pts.length < 2) continue;
      let minR = 255,
        maxR = 0,
        minG = 255,
        maxG = 0,
        minB = 255,
        maxB = 0;
      for (const p of pts) {
        minR = Math.min(minR, p[0]);
        maxR = Math.max(maxR, p[0]);
        minG = Math.min(minG, p[1]);
        maxG = Math.max(maxG, p[1]);
        minB = Math.min(minB, p[2]);
        maxB = Math.max(maxB, p[2]);
      }
      const range =
        Math.max(maxR - minR, maxG - minG, maxB - minB) + pts.length * 0.001;
      if (range > bestRange) {
        bestRange = range;
        bestIdx = i;
      }
    }
    if (bestIdx < 0) break;
    const bucket = buckets[bestIdx];
    let minR = 255,
      maxR = 0,
      minG = 255,
      maxG = 0,
      minB = 255,
      maxB = 0;
    for (const p of bucket) {
      minR = Math.min(minR, p[0]);
      maxR = Math.max(maxR, p[0]);
      minG = Math.min(minG, p[1]);
      maxG = Math.max(maxG, p[1]);
      minB = Math.min(minB, p[2]);
      maxB = Math.max(maxB, p[2]);
    }
    const spreadR = maxR - minR;
    const spreadG = maxG - minG;
    const spreadB = maxB - minB;
    const axis =
      spreadR >= spreadG && spreadR >= spreadB
        ? 0
        : spreadG >= spreadB
          ? 1
          : 2;
    bucket.sort((a, b) => a[axis] - b[axis]);
    const mid = Math.floor(bucket.length / 2);
    const right = bucket.splice(mid);
    buckets.push(right);
  }
  return buckets;
}

function bucketAverage(bucket) {
  let r = 0,
    g = 0,
    b = 0,
    n = 0;
  for (const p of bucket) {
    r += p[0];
    g += p[1];
    b += p[2];
    n++;
  }
  if (!n) return [0, 0, 0];
  return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
}

export function rgbToHex(r, g, b) {
  const h = (n) => n.toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`.toUpperCase();
}

export function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h /= 6;
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function mergeSimilar(colors, threshold = 1800) {
  const out = [];
  for (const c of colors) {
    const dup = out.find(
      (o) => rgbDist([o.r, o.g, o.b], [c.r, c.g, c.b]) < threshold,
    );
    if (dup) {
      dup.count += c.count;
    } else {
      out.push({ ...c });
    }
  }
  return out.sort((a, b) => b.count - a.count);
}

/**
 * Extract palette from RGBA ImageData (already downsampled).
 * @param {Uint8ClampedArray} data
 * @param {number} width
 * @param {number} height
 * @param {{ maxColors?: number }} opts
 */
export function extractColorsFromImageData(data, width, height, opts = {}) {
  const maxColors = opts.maxColors ?? 8;
  const pixels = [];
  let totalOpaque = 0;
  for (let i = 0; i < width * height; i++) {
    const o = i * 4;
    const a = data[o + 3];
    if (a < 128) continue;
    pixels.push([data[o], data[o + 1], data[o + 2]]);
    totalOpaque++;
  }
  if (!totalOpaque) {
    return {
      dominant: null,
      backgroundCandidate: null,
      accentCandidates: [],
      palette: [],
      totalOpaque: 0,
    };
  }
  const buckets = medianCut([pixels], Math.min(maxColors, 8));
  const raw = buckets.map((bucket) => {
    const [r, g, bl] = bucketAverage(bucket);
    return {
      r,
      g,
      b: bl,
      hex: rgbToHex(r, g, bl),
      hsl: rgbToHsl(r, g, bl),
      rgb: { r, g, bl },
      count: bucket.length,
      coverage: bucket.length / totalOpaque,
    };
  });
  const palette = mergeSimilar(raw).slice(0, 8);
  const dominant = palette[0] ?? null;
  const edgeBuckets = [];
  const edge = Math.max(1, Math.floor(Math.min(width, height) * 0.08));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x >= edge && x < width - edge && y >= edge && y < height - edge)
        continue;
      const o = (y * width + x) * 4;
      if (data[o + 3] < 128) continue;
      edgeBuckets.push([data[o], data[o + 1], data[o + 2]]);
    }
  }
  let backgroundCandidate = dominant;
  if (edgeBuckets.length > 8) {
    const edgeBucketsCut = medianCut([edgeBuckets], 2);
    const [r, g, b] = bucketAverage(edgeBucketsCut[0]);
    backgroundCandidate = {
      r,
      g,
      b,
      hex: rgbToHex(r, g, b),
      coverage: edgeBucketsCut[0].length / edgeBuckets.length,
      inferred: true,
      role: "background (inferred from edges)",
    };
  }
  const accentCandidates = palette
    .slice(1, 4)
    .map((c) => ({ ...c, role: "accent candidate (inferred)" }));
  return {
    dominant: dominant
      ? { ...dominant, role: "dominant" }
      : null,
    backgroundCandidate,
    accentCandidates,
    palette,
    totalOpaque,
  };
}

export function sampleImageDataToCanvas(
  /** @type {CanvasImageSource} */ source,
  maxDim = 128,
) {
  const w = source.width ?? source.naturalWidth;
  const h = source.height ?? source.naturalHeight;
  const scale = Math.min(1, maxDim / Math.max(w, h));
  const cw = Math.max(1, Math.round(w * scale));
  const ch = Math.max(1, Math.round(h * scale));
  const canvas =
    typeof OffscreenCanvas !== "undefined"
      ? new OffscreenCanvas(cw, ch)
      : (() => {
          const c = document.createElement("canvas");
          c.width = cw;
          c.height = ch;
          return c;
        })();
  const ctx = canvas.getContext("2d");
  ctx.drawImage(source, 0, 0, cw, ch);
  return ctx.getImageData(0, 0, cw, ch);
}