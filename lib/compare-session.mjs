export const COMPARISON_SESSION_VERSION = 1;
export const COMPARISON_EXPORT_FORMAT = 1;

const VIEWPORT_PRESETS = [
  { id: "mobile", label: "Mobile", category: "mobile", viewportWidth: 390, viewportHeight: 844 },
  { id: "tablet", label: "Tablet", category: "tablet", viewportWidth: 768, viewportHeight: 1024 },
  { id: "desktop", label: "Desktop", category: "desktop", viewportWidth: 1440, viewportHeight: 900 },
];

export function newImageKey() {
  return `cmp-${crypto.randomUUID()}`;
}

export function createViewportPair(preset) {
  return {
    id: crypto.randomUUID(),
    label: preset.label,
    category: preset.category,
    viewportWidth: preset.viewportWidth,
    viewportHeight: preset.viewportHeight,
    referenceImageKey: null,
    implementationImageKey: null,
    alignment: {
      reference: { x: 0, y: 0, w: 1, h: 1, offsetX: 0, offsetY: 0, scale: 1 },
      implementation: { x: 0, y: 0, w: 1, h: 1, offsetX: 0, offsetY: 0, scale: 1 },
    },
    diffStats: null,
    referenceTokens: null,
    implementationTokens: null,
    tokenCompare: null,
  };
}

export function createSession() {
  const now = Date.now();
  const viewportPairs = VIEWPORT_PRESETS.map(createViewportPair);
  return {
    v: COMPARISON_SESSION_VERSION,
    id: crypto.randomUUID(),
    name: "Design review",
    createdAt: now,
    updatedAt: now,
    activeViewportId: viewportPairs[0].id,
    comparisonSettings: {
      mode: "side",
      overlayOpacity: 0.5,
      sliderPosition: 0.5,
      diffThreshold: 24,
      diffOverlayOpacity: 0.65,
      blinkEnabled: false,
      blinkIntervalMs: 1200,
      syncPanZoom: true,
      zoom: 1,
      panX: 0,
      panY: 0,
    },
    viewportPairs,
    reviewRegions: [],
  };
}

export function newReviewRegion(viewportPairId) {
  return {
    id: crypto.randomUUID(),
    viewportPairId,
    title: "Review region",
    priority: "Medium",
    status: "Open",
    referenceCrop: { x: 0, y: 0, w: 1, h: 1 },
    implementationCrop: { x: 0, y: 0, w: 1, h: 1 },
    notes: "",
    annotations: { v: 1, items: [] },
  };
}