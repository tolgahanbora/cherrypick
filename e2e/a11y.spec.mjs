import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { skipOnboarding, waitBoot } from "./helpers.mjs";

const paths = ["/", "/projects/", "/compare/"];

for (const path of paths) {
  test(`axe smoke ${path}`, async ({ page }) => {
    await skipOnboarding(page);
    await page.goto(path);
    await waitBoot(page);
    const results = await new AxeBuilder({ page })
      .disableRules(["color-contrast"])
      .analyze();
    expect(results.violations.filter((v) => v.impact === "critical")).toEqual([]);
  });
}