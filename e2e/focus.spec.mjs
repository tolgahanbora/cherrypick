import { test, expect } from "@playwright/test";
import { skipOnboarding, waitBoot } from "./helpers.mjs";

test("home skip link reaches editor", async ({ page }) => {
  await skipOnboarding(page);
  await page.goto("/");
  await waitBoot(page);
  await page.keyboard.press("Tab");
  const skip = page.locator("a.skip-link");
  await expect(skip).toBeFocused();
  await skip.press("Enter");
  await expect(page.locator("#editor")).toBeInViewport();
});

test("compare skip link reaches main", async ({ page }) => {
  await skipOnboarding(page);
  await page.goto("/compare/");
  await waitBoot(page);
  await page.keyboard.press("Tab");
  const skip = page.locator("a.skip-link");
  await expect(skip).toBeFocused();
  await skip.press("Enter");
  await expect(page.locator("#compare-main")).toBeInViewport();
});

test("shortcuts dialog opens with ? and closes with Escape", async ({ page }) => {
  await skipOnboarding(page);
  await page.goto("/");
  await waitBoot(page);
  await page.keyboard.press("?");
  const dialog = page.locator("#shortcuts-dialog");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});