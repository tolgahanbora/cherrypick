import type {
  AnnotationItem,
  AnnotationLayer,
  CherrypickPick,
  DesignTokens,
} from "./types.js";

const TYPES = new Set([
  "arrow",
  "rect",
  "ellipse",
  "path",
  "highlight",
  "marker",
  "text",
]);

export function normalizePickAnnotations(
  layer: AnnotationLayer | undefined,
): AnnotationLayer {
  if (!layer || layer.v !== 1 || !Array.isArray(layer.items))
    return { v: 1, items: [] };
  const items: AnnotationItem[] = layer.items
    .filter((it) => it && TYPES.has(it.type))
    .map((it) => ({
      id: String(it.id),
      type: it.type,
      style: {
        color: String(it.style?.color ?? "#A72E41"),
        strokeWidth: Number(it.style?.strokeWidth) || 2,
        opacity: Number(it.style?.opacity ?? 1),
        fontSize: Number(it.style?.fontSize) || 14,
      },
      data: it.data ?? {},
    }));
  return { v: 1, items };
}

export function pickDesignTokens(
  pick: CherrypickPick,
): DesignTokens | null {
  if (!pick.designTokens || pick.designTokens.v !== 1) return null;
  return pick.designTokens;
}

export function annotationSummary(layer: AnnotationLayer | undefined): {
  index: number;
  type: string;
  label: string;
}[] {
  return normalizePickAnnotations(layer).items.map((item, i) => ({
    index: i + 1,
    type: item.type,
    label:
      item.type === "text"
        ? `Text: ${String((item.data as { text?: string }).text ?? "")}`
        : item.type === "marker"
          ? `Marker ${String((item.data as { n?: number }).n ?? "")}`
          : `${item.type} annotation`,
  }));
}