import { test, expect } from "@playwright/test";
import { skipOnboarding, waitBoot } from "./helpers.mjs";
import { analyzeAxe, filterViolations, formatViolations } from "./helpers-a11y.mjs";

const smokePaths = [
  "/",
  "/projects/",
  "/compare/",
  "/guides/mcp-setup/",
  "/tools/screenshot-annotator/",
];

for (const path of smokePaths) {
  test(`axe smoke ${path}`, async ({ page }) => {
    await skipOnboarding(page);
    await page.goto(path);
    await waitBoot(page);
    const results = await analyzeAxe(page);
    const bad = filterViolations(results, ["critical", "serious"]);
    expect(bad, formatViolations(results)).toEqual([]);
  });
}

test("axe wcag2aa color contrast budget (mcp guide)", async ({ page }) => {
  await skipOnboarding(page);
  await page.goto("/guides/mcp-setup/");
  await waitBoot(page);
  const AxeBuilder = (await import("@axe-core/playwright")).default;
  const results = await new AxeBuilder({ page }).withTags(["wcag2aa"]).analyze();
  const contrast = results.violations.filter((v) => v.id === "color-contrast");
  expect(
    contrast.length,
    contrast
      .flatMap((v) => v.nodes.map((n) => n.html?.slice(0, 80) || v.help))
      .join("\n"),
  ).toBeLessThanOrEqual(8);
});