import { test, expect } from "@playwright/test";
import { skipOnboarding, waitBoot } from "./helpers.mjs";

const paths = ["/", "/projects/", "/compare/", "/guides/mcp-setup/"];

const widths = [360, 768, 1280, 1440];

for (const path of paths) {
  for (const width of widths) {
    test(`no horizontal overflow ${path} @ ${width}px`, async ({ page }) => {
      await skipOnboarding(page);
      await page.setViewportSize({ width, height: 820 });
      await page.goto(path);
      await waitBoot(page);
      const overflow = await page.evaluate(() => {
        const doc = document.documentElement;
        return doc.scrollWidth - doc.clientWidth;
      });
      expect(overflow).toBeLessThanOrEqual(2);
    });
  }
}