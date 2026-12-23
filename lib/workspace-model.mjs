export const WORKSPACE_VERSION = 3;
export const PROJECT_VERSION = 1;
export const BOARD_RECORD_VERSION = 1;
export const PROJECT_EXPORT_FORMAT = 1;

export const WORKSPACE_KEY = "workspace";
export const BOARD_KEY_LEGACY = "board";
export const COMPARISON_INDEX_KEY = "comparison-index";

export function newId() {
  return crypto.randomUUID();
}

export function createBoardRecord(projectId, name = "Untitled board", partial = {}) {
  const now = Date.now();
  return {
    v: BOARD_RECORD_VERSION,
    id: partial.id || newId(),
    projectId,
    name,
    objective: partial.objective || "",
    createdAt: partial.createdAt || now,
    updatedAt: now,
    archivedAt: null,
    active: 0,
    nextPick: 1,
    nextExclusion: 1,
    sources: [],
    picks: [],
    exclusions: [],
    ...partial,
  };
}

export function createProjectRecord(name = "Untitled project", partial = {}) {
  const now = Date.now();
  return {
    v: PROJECT_VERSION,
    id: partial.id || newId(),
    name,
    description: partial.description || "",
    tags: Array.isArray(partial.tags) ? partial.tags : [],
    objective: partial.objective || "",
    createdAt: partial.createdAt || now,
    updatedAt: now,
    archivedAt: null,
    boardIds: [],
    comparisonIds: [],
    revision: 1,
    syncMeta: {
      lastSyncedAt: null,
      lastSyncedRevision: null,
    },
    ...partial,
  };
}

export function boardToLegacyMeta(board) {
  if (!board) return null;
  return {
    v: 1,
    savedAt: board.updatedAt,
    active: board.active ?? 0,
    nextPick: board.nextPick ?? 1,
    nextExclusion: board.nextExclusion ?? 1,
    sources: board.sources ?? [],
    picks: board.picks ?? [],
    exclusions: board.exclusions ?? [],
  };
}

export function legacyMetaToBoardFields(meta) {
  return {
    active: meta.active ?? 0,
    nextPick: meta.nextPick ?? 1,
    nextExclusion: meta.nextExclusion ?? 1,
    sources: meta.sources ?? [],
    picks: meta.picks ?? [],
    exclusions: meta.exclusions ?? [],
    updatedAt: meta.savedAt || Date.now(),
  };
}

/** @param {typeof PROJECT_TEMPLATES[number]['id']} templateId */
export function projectFromTemplate(templateId) {
  const t = PROJECT_TEMPLATES.find((x) => x.id === templateId);
  if (!t) return null;
  const project = createProjectRecord(t.name, {
    description: t.description,
    tags: [...t.tags],
    objective: t.objective,
  });
  const boards = t.boards.map((b) =>
    createBoardRecord(project.id, b.name, { objective: b.objective || "" }),
  );
  project.boardIds = boards.map((b) => b.id);
  return { project, boards };
}

export const PROJECT_TEMPLATES = [
  {
    id: "landing",
    name: "Landing page",
    description: "Hero, navigation and footer references.",
    tags: ["landing", "marketing"],
    objective: "Align the landing page with reference sections and spacing.",
    boards: [
      { name: "Navigation", objective: "Header and menu layout" },
      { name: "Hero", objective: "Above-the-fold composition" },
      { name: "Footer", objective: "Links and visual weight" },
    ],
  },
  {
    id: "saas-dashboard",
    name: "SaaS dashboard",
    description: "Analytics, navigation and settings patterns.",
    tags: ["saas", "dashboard"],
    objective: "Dashboard UI consistent with reference modules.",
    boards: [
      { name: "Navigation", objective: "Sidebar / top nav" },
      { name: "Analytics", objective: "Charts and cards" },
      { name: "Settings", objective: "Forms and density" },
    ],
  },
  {
    id: "mobile-app",
    name: "Mobile application",
    description: "Mobile-first flows and touch targets.",
    tags: ["mobile"],
    objective: "Mobile screens match reference captures at real viewport sizes.",
    boards: [
      { name: "Home", objective: "Primary mobile screen" },
      { name: "Detail", objective: "Secondary flows" },
    ],
  },
  {
    id: "ecommerce",
    name: "E-commerce website",
    description: "Product grids, cart and checkout references.",
    tags: ["ecommerce"],
    objective: "Storefront visuals and product presentation.",
    boards: [
      { name: "Catalog", objective: "Grid and filters" },
      { name: "Product detail", objective: "Gallery and CTA" },
      { name: "Checkout", objective: "Forms and trust signals" },
    ],
  },
  {
    id: "design-review",
    name: "Design review",
    description: "Structured review boards and comparisons.",
    tags: ["review"],
    objective: "Track implementation vs reference with review notes.",
    boards: [
      { name: "References", objective: "Intended visuals" },
      { name: "Open issues", objective: "Items to fix" },
    ],
  },
];