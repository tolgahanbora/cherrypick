import AxeBuilder from "@axe-core/playwright";

const DEFAULT_DISABLED = ["color-contrast"];

/**
 * @param {import('@playwright/test').Page} page
 * @param {{ disableRules?: string[], tags?: string[] }} [opts]
 */
export async function analyzeAxe(page, opts = {}) {
  const disableRules = opts.disableRules ?? DEFAULT_DISABLED;
  let builder = new AxeBuilder({ page }).disableRules(disableRules);
  if (opts.tags?.length) builder = builder.withTags(opts.tags);
  return builder.analyze();
}

/**
 * @param {import('axe-core').AxeResults} results
 * @param {('critical'|'serious'|'moderate'|'minor')[]} impacts
 */
export function filterViolations(results, impacts = ["critical", "serious"]) {
  const set = new Set(impacts);
  return results.violations.filter((v) => set.has(v.impact));
}

/** @param {import('axe-core').AxeResults} results */
export function formatViolations(results) {
  return filterViolations(results)
    .map(
      (v) =>
        `${v.id} (${v.impact}, ${v.nodes.length} nodes): ${v.help}\n  ${v.helpUrl}`,
    )
    .join("\n\n");
}