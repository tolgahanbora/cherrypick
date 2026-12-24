import { test, expect } from "@playwright/test";

const routes = [
  "/",
  "/projects/",
  "/compare/",
  "/guides/mcp-setup/",
  "/guides/browser-extension/",
  "/tools/visual-diff/",
  "/features/project-workspace/",
  "/changelog/",
];

for (const route of routes) {
  test(`SEO route ${route} returns 200 and title`, async ({ page }) => {
    const res = await page.goto(route);
    expect(res?.status()).toBeLessThan(400);
    await expect(page.locator("title")).not.toBeEmpty();
    const h1 = page.locator("h1").first();
    await expect(h1).toBeVisible();
  });
}