export type CherrypickSource = {
  key: string;
  name: string;
  type: string;
  data: string;
};

export type CherrypickPick = {
  source: number;
  x: number;
  y: number;
  w: number;
  h: number;
  id: number;
  note?: string;
};

export type CherrypickBoard = {
  v: number;
  active?: number;
  nextPick?: number;
  sources: CherrypickSource[];
  picks: CherrypickPick[];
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