export const MAX_EXCLUSIONS_PER_SOURCE = 8;
export const MAX_EXCLUSIONS_TOTAL = 24;

function clamp01(n) {
  const x = Number(n);
  if (!Number.isFinite(x)) return 0;
  return Math.min(1, Math.max(0, x));
}

/**
 * @param {unknown} board
 */
export function normalizeExclusions(board) {
  const raw = board?.exclusions;
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw) {
    if (!item || typeof item.source !== "number" || typeof item.id !== "number")
      continue;
    const x = clamp01(item.x);
    const y = clamp01(item.y);
    const w = clamp01(item.w);
    const h = clamp01(item.h);
    if (w <= 0 || h <= 0 || x + w > 1.000001 || y + h > 1.000001) continue;
    out.push({
      id: item.id,
      source: item.source,
      x,
      y,
      w,
      h,
      note: typeof item.note === "string" ? item.note.slice(0, 240) : "",
    });
  }
  return out;
}

/**
 * @param {{ exclusions?: unknown[] }} board
 * @param {number} sourceIndex
 */
export function exclusionsForSource(board, sourceIndex) {
  return normalizeExclusions(board).filter((e) => e.source === sourceIndex);
}

/**
 * Axis-aligned intersection in normalized source space.
 * @param {{ x: number, y: number, w: number, h: number }} a
 * @param {{ x: number, y: number, w: number, h: number }} b
 */
export function intersectRects(a, b) {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  const w = x2 - x1;
  const h = y2 - y1;
  if (w <= 0 || h <= 0) return null;
  return { x: x1, y: y1, w, h };
}

/**
 * Exclusion rect expressed in pick crop space (0–1 relative to pick).
 * @param {{ x: number, y: number, w: number, h: number }} pick
 * @param {{ x: number, y: number, w: number, h: number }} exclusion
 */
export function intersectExclusionWithPickCrop(pick, exclusion) {
  const hit = intersectRects(pick, exclusion);
  if (!hit) return null;
  if (pick.w <= 0 || pick.h <= 0) return null;
  return {
    x: (hit.x - pick.x) / pick.w,
    y: (hit.y - pick.y) / pick.h,
    w: hit.w / pick.w,
    h: hit.h / pick.h,
  };
}

/**
 * Regions in crop pixel space for overlay compositing.
 * @param {{ x: number, y: number, w: number, h: number }} pick
 * @param {Array<{ x: number, y: number, w: number, h: number }>} exclusions
 * @param {number} cropWidthPx
 * @param {number} cropHeightPx
 */
export function exclusionRegionsInCropPx(pick, exclusions, cropWidthPx, cropHeightPx) {
  const regions = [];
  for (const ex of exclusions) {
    const rel = intersectExclusionWithPickCrop(pick, ex);
    if (!rel) continue;
    const left = Math.max(0, Math.floor(rel.x * cropWidthPx));
    const top = Math.max(0, Math.floor(rel.y * cropHeightPx));
    const width = Math.max(1, Math.ceil(rel.w * cropWidthPx));
    const height = Math.max(1, Math.ceil(rel.h * cropHeightPx));
    regions.push({ left, top, width, height });
  }
  return regions;
}

/**
 * @param {Array<{ left: number, top: number, width: number, height: number }>} regionsPx
 */
export function buildExclusionOverlaySvg(cropWidthPx, cropHeightPx, regionsPx) {
  const w = Math.max(1, Math.round(cropWidthPx));
  const h = Math.max(1, Math.round(cropHeightPx));
  if (!regionsPx.length) return "";
  const rects = regionsPx
    .map((r) => {
      const x = r.left;
      const y = r.top;
      const rw = Math.min(r.width, w - x);
      const rh = Math.min(r.height, h - y);
      return `<g>
  <rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="#1a1a1a" fill-opacity="0.55"/>
  <rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="url(#cp-hatch)" fill-opacity="0.25"/>
  <rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="none" stroke="#8b8b8b" stroke-width="1" stroke-dasharray="4 3"/>
</g>`;
    })
    .join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <pattern id="cp-hatch" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="8" stroke="#ffffff" stroke-width="2"/>
    </pattern>
  </defs>
${rects}
</svg>`;
}

/**
 * @param {Array<{ id: number, source: number, x: number, y: number, w: number, h: number, note?: string }>} exclusions
 * @param {Array<{ name?: string }>} sources
 * @param {{ includeCoords?: boolean }} [opts]
 */
export function exclusionBriefLines(exclusions, sources, opts = {}) {
  const includeCoords = opts.includeCoords === true;
  if (!exclusions.length) return [];
  const bySource = new Map();
  for (const ex of exclusions) {
    if (!bySource.has(ex.source)) bySource.set(ex.source, []);
    bySource.get(ex.source).push(ex);
  }
  const lines = ["## Exclusions (do not implement)", ""];
  for (const [sourceIndex, list] of [...bySource.entries()].sort((a, b) => a[0] - b[0])) {
    const name = sources[sourceIndex]?.name ?? `Source ${sourceIndex + 1}`;
    lines.push(`Source: ${name}`, "");
    for (const ex of list) {
      const label =
        (ex.note || "").trim().split("\n")[0].trim() || "Ignored region";
      if (includeCoords) {
        lines.push(
          `- ${label} — crop: x=${ex.x.toFixed(4)}, y=${ex.y.toFixed(4)}, w=${ex.w.toFixed(4)}, h=${ex.h.toFixed(4)}`,
        );
      } else {
        lines.push(`- ${label}`);
      }
    }
    lines.push("");
  }
  return lines;
}

/**
 * @param {number} sourceIndex
 * @param {Array<{ source: number }>} exclusions
 */
export function sourceHasExclusions(sourceIndex, exclusions) {
  return exclusions.some((e) => e.source === sourceIndex);
}