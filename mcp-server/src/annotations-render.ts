import type { AnnotationLayer, CherrypickPick, ExclusionRegion } from "./types.js";
import {
  buildExclusionOverlaySvg,
  exclusionRegionsInCropPx,
} from "./exclusions.js";
import { normalizePickAnnotations } from "./pick-fields.js";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function annotationsToSvg(
  layer: AnnotationLayer | undefined,
  width: number,
  height: number,
): string {
  const norm = normalizePickAnnotations(layer);
  const parts: string[] = [];
  for (const item of norm.items) {
    const s = item.style;
    const stroke = esc(s.color);
    const sw = Math.max(1, s.strokeWidth);
    const opacity = s.opacity;
    const d = item.data as Record<string, number | string | { x: number; y: number }[]>;
    const px = (nx: number) => nx * width;
    const py = (ny: number) => ny * height;
    switch (item.type) {
      case "arrow": {
        const x1 = px(Number(d.x1)),
          y1 = py(Number(d.y1)),
          x2 = px(Number(d.x2)),
          y2 = py(Number(d.y2));
        parts.push(
          `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}" marker-end="url(#arrowhead)"/>`,
        );
        break;
      }
      case "rect":
        parts.push(
          `<rect x="${px(Number(d.x))}" y="${py(Number(d.y))}" width="${Number(d.w) * width}" height="${Number(d.h) * height}" fill="none" stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}"/>`,
        );
        break;
      case "ellipse": {
        const cx = px(Number(d.x) + Number(d.w) / 2);
        const cy = py(Number(d.y) + Number(d.h) / 2);
        parts.push(
          `<ellipse cx="${cx}" cy="${cy}" rx="${(Number(d.w) * width) / 2}" ry="${(Number(d.h) * height) / 2}" fill="none" stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}"/>`,
        );
        break;
      }
      case "highlight":
        parts.push(
          `<rect x="${px(Number(d.x))}" y="${py(Number(d.y))}" width="${Number(d.w) * width}" height="${Number(d.h) * height}" fill="${stroke}" opacity="${Math.min(0.45, opacity)}"/>`,
        );
        break;
      case "path": {
        const pts = (d.points as { x: number; y: number }[]) || [];
        if (pts.length < 2) break;
        const dAttr = pts
          .map((p, i) => `${i ? "L" : "M"}${px(p.x)},${py(p.y)}`)
          .join(" ");
        parts.push(
          `<path d="${dAttr}" fill="none" stroke="${stroke}" stroke-width="${sw}" opacity="${opacity}" stroke-linecap="round"/>`,
        );
        break;
      }
      case "marker": {
        const mx = px(Number(d.x)),
          my = py(Number(d.y));
        const r = 10 + sw;
        parts.push(
          `<circle cx="${mx}" cy="${my}" r="${r}" fill="${stroke}" opacity="${opacity}"/>`,
          `<text x="${mx}" y="${my + 4}" text-anchor="middle" fill="#fffefb" font-size="${s.fontSize || 14}" font-weight="bold">${esc(String(d.n ?? ""))}</text>`,
        );
        break;
      }
      case "text":
        parts.push(
          `<text x="${px(Number(d.x))}" y="${py(Number(d.y))}" fill="${stroke}" font-size="${s.fontSize || 14}" opacity="${opacity}">${esc(String(d.text ?? ""))}</text>`,
        );
        break;
      default:
        break;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<defs><marker id="arrowhead" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><polygon points="0 0, 8 3, 0 6" fill="${parts.length ? "#000" : "#000"}"/></marker></defs>
${parts.join("\n")}
</svg>`;
}

export async function cropPickWithAnnotations(
  sharpModule: typeof import("sharp"),
  sourceData: Buffer,
  pick: CherrypickPick,
  exclusions: ExclusionRegion[] = [],
): Promise<{ data: string; mimeType: string }> {
  const image = sharpModule(sourceData);
  const meta = await image.metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const left = Math.max(0, Math.floor(pick.x * width));
  const top = Math.max(0, Math.floor(pick.y * height));
  const cropW = Math.max(1, Math.floor(pick.w * width));
  const cropH = Math.max(1, Math.floor(pick.h * height));
  const cropped = await image
    .extract({ left, top, width: cropW, height: cropH })
    .png()
    .toBuffer();
  const composites: { input: Buffer; top: number; left: number }[] = [];
  const regionsPx = exclusionRegionsInCropPx(
    pick,
    exclusions,
    cropW,
    cropH,
  );
  const excludeSvg = buildExclusionOverlaySvg(cropW, cropH, regionsPx);
  if (excludeSvg) {
    composites.push({ input: Buffer.from(excludeSvg), top: 0, left: 0 });
  }
  const svg = annotationsToSvg(pick.annotations, cropW, cropH);
  composites.push({ input: Buffer.from(svg), top: 0, left: 0 });
  const out =
    composites.length > 0
      ? await sharpModule(cropped)
          .composite(composites)
          .png()
          .toBuffer()
      : cropped;
  return { mimeType: "image/png", data: out.toString("base64") };
}