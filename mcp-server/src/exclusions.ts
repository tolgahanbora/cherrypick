import type { CherrypickBoard, ExclusionRegion } from "./types.js";

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

export function normalizeExclusions(board: CherrypickBoard): ExclusionRegion[] {
  const raw = board.exclusions;
  if (!Array.isArray(raw)) return [];
  const out: ExclusionRegion[] = [];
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

export function exclusionsForSource(
  board: CherrypickBoard,
  sourceIndex: number,
): ExclusionRegion[] {
  return normalizeExclusions(board).filter((e) => e.source === sourceIndex);
}

export function intersectRects(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
): { x: number; y: number; w: number; h: number } | null {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w);
  const y2 = Math.min(a.y + a.h, b.y + b.h);
  const w = x2 - x1;
  const h = y2 - y1;
  if (w <= 0 || h <= 0) return null;
  return { x: x1, y: y1, w, h };
}

export function intersectExclusionWithPickCrop(
  pick: { x: number; y: number; w: number; h: number },
  exclusion: { x: number; y: number; w: number; h: number },
): { x: number; y: number; w: number; h: number } | null {
  const hit = intersectRects(pick, exclusion);
  if (!hit || pick.w <= 0 || pick.h <= 0) return null;
  return {
    x: (hit.x - pick.x) / pick.w,
    y: (hit.y - pick.y) / pick.h,
    w: hit.w / pick.w,
    h: hit.h / pick.h,
  };
}

export function exclusionRegionsInCropPx(
  pick: { x: number; y: number; w: number; h: number },
  exclusions: ExclusionRegion[],
  cropWidthPx: number,
  cropHeightPx: number,
): { left: number; top: number; width: number; height: number }[] {
  const regions: { left: number; top: number; width: number; height: number }[] =
    [];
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

export function buildExclusionOverlaySvg(
  cropWidthPx: number,
  cropHeightPx: number,
  regionsPx: { left: number; top: number; width: number; height: number }[],
): string {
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

export function exclusionBriefSection(
  board: CherrypickBoard,
  includeCoords: boolean,
): string[] {
  const exclusions = normalizeExclusions(board);
  if (!exclusions.length) return [];
  const sources = board.sources;
  const bySource = new Map<number, ExclusionRegion[]>();
  for (const ex of exclusions) {
    if (!bySource.has(ex.source)) bySource.set(ex.source, []);
    bySource.get(ex.source)!.push(ex);
  }
  const lines: string[] = ["## Exclusions (do not implement)", ""];
  for (const sourceIndex of [...bySource.keys()].sort((a, b) => a - b)) {
    const list = bySource.get(sourceIndex)!;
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

export function sourceHasExclusions(
  board: CherrypickBoard,
  sourceIndex: number,
): boolean {
  return normalizeExclusions(board).some((e) => e.source === sourceIndex);
}