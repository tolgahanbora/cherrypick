/** Ordered guide chain for prev/next pager (paths trailing slash). */
export const GUIDE_CHAIN = [
  {
    slug: "visual-references-for-cursor",
    href: "/guides/visual-references-for-cursor/",
    title: "Visual references for Cursor",
  },
  {
    slug: "ai-design-review-with-cursor",
    href: "/guides/ai-design-review-with-cursor/",
    title: "AI design review with Cursor",
  },
  {
    slug: "browser-extension",
    href: "/guides/browser-extension/",
    title: "Browser extension",
  },
  {
    slug: "extension-privacy",
    href: "/guides/extension-privacy/",
    title: "Extension privacy",
  },
  {
    slug: "mcp-setup",
    href: "/guides/mcp-setup/",
    title: "MCP setup",
  },
  {
    slug: "connect-cherrypick-to-mcp",
    href: "/guides/connect-cherrypick-to-mcp/",
    title: "Connect to MCP",
  },
];

/** @param {string} slug */
export function guideNeighbors(slug) {
  const i = GUIDE_CHAIN.findIndex((g) => g.slug === slug);
  if (i < 0) return { prev: null, next: null };
  return {
    prev: i > 0 ? GUIDE_CHAIN[i - 1] : null,
    next: i < GUIDE_CHAIN.length - 1 ? GUIDE_CHAIN[i + 1] : null,
  };
}