import { test, expect } from "@playwright/test";
import { skipOnboarding, waitBoot, startPersonalBoard } from "./helpers.mjs";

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

test("R and I toggle stage drawing mode", async ({ page }) => {
  await startPersonalBoard(page);
  await page.locator("body").click({ position: { x: 8, y: 8 } });
  await expect(page.locator("#stage-mode-reference")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.keyboard.press("i");
  await expect(page.locator("#stage-mode-ignore")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.keyboard.press("r");
  await expect(page.locator("#stage-mode-reference")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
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