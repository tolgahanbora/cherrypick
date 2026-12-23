export type CherrypickSource = {
  key: string;
  name: string;
  type: string;
  data: string;
};

export type AnnotationStyle = {
  color: string;
  strokeWidth: number;
  opacity: number;
  fontSize?: number;
};

export type AnnotationItem = {
  id: string;
  type:
    | "arrow"
    | "rect"
    | "ellipse"
    | "path"
    | "highlight"
    | "marker"
    | "text";
  style: AnnotationStyle;
  data: Record<string, unknown>;
};

export type AnnotationLayer = {
  v: number;
  items: AnnotationItem[];
};

export type DesignTokens = {
  v: number;
  extractedAt?: number;
  colors?: {
    dominant?: { hex: string; role?: string; coverage?: number } | null;
    backgroundCandidate?: { hex: string; role?: string; inferred?: boolean } | null;
    accentCandidates?: { hex: string; role?: string }[];
    palette?: {
      hex: string;
      coverage?: number;
      rgb?: { r: number; g: number; b: number };
    }[];
  };
  measured?: {
    cropWidthPx?: number;
    cropHeightPx?: number;
    aspectRatio?: number | null;
  };
  geometry?: unknown;
  typography?: unknown;
};

export type CherrypickPick = {
  source: number;
  x: number;
  y: number;
  w: number;
  h: number;
  id: number;
  note?: string;
  use?: string;
  avoid?: string;
  annotations?: AnnotationLayer;
  designTokens?: DesignTokens;
};

export type ExclusionRegion = {
  id: number;
  source: number;
  x: number;
  y: number;
  w: number;
  h: number;
  note?: string;
};

export type CherrypickBoard = {
  v: number;
  active?: number;
  nextPick?: number;
  nextExclusion?: number;
  sources: CherrypickSource[];
  picks: CherrypickPick[];
  exclusions?: ExclusionRegion[];
};

export type CherrypickFile = {
  cherrypick: number;
  exportedAt?: number;
  board: CherrypickBoard;
};

export type LoadedBoard = {
  id: string;
  filePath: string;
  payload: CherrypickFile;
};

export type PickView = {
  listIndex: number;
  displayNumber: string;
  id: number;
  sourceIndex: number;
  sourceName: string;
  note: string;
  crop: { x: number; y: number; w: number; h: number };
};

export type DesignBriefOptions = {
  objective?: string;
  includeAnnotations?: boolean;
  includeDesignTokens?: boolean;
  includeDimensions?: boolean;
  includeExclusions?: boolean;
};