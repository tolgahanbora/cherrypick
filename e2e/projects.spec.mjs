import { test, expect } from "@playwright/test";
import { skipOnboarding, waitBoot } from "./helpers.mjs";

test("create project and open board", async ({ page }) => {
  await skipOnboarding(page);
  await page.goto("/projects/");
  await page.waitForFunction(() => globalThis.CherryStorage?.ensureMigrated);
  page.on("dialog", (d) => d.accept("E2E Project"));
  await page.locator("#new-project").click();
  await expect(page.getByRole("heading", { name: "E2E Project" })).toBeVisible({
    timeout: 10_000,
  });
  await page
    .locator("article.project-card")
    .filter({ has: page.getByRole("heading", { name: "E2E Project" }) })
    .getByRole("button", { name: "Open board" })
    .click();
  await page.waitForURL("**/");
  await waitBoot(page);
});