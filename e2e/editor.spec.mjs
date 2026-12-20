import { test, expect } from "@playwright/test";
import {
  ensureTinyPng,
  startPersonalBoard,
  skipOnboarding,
  waitBoot,
  TINY_PNG,
} from "./helpers.mjs";

test.describe("Reference editor", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("import, manual pick, note, undo, persist", async ({ page }) => {
    await startPersonalBoard(page);
    await page.getByRole("button", { name: /pick by coordinates/i }).click();
    await expect(page.locator("#coords")).toBeVisible();
    await page.locator('input[name="Width"]').fill("40");
    await page.locator('input[name="Height"]').fill("40");
    await page.getByRole("button", { name: "Add pick" }).click();
    await expect(page.locator("#picks .pick")).toHaveCount(1);
    const note = page.locator("#picks textarea").first();
    await note.fill("E2E acceptance note");
    await page.locator("#picks .pick button", { hasText: "Remove" }).click();
    await expect(page.locator("#undo-toast")).toBeVisible();
    await page.locator("#undo-remove").click();
    await expect(page.locator("#picks .pick")).toHaveCount(1);
    await page.reload();
    await waitBoot(page);
    await expect(page.locator("#picks .pick")).toHaveCount(1);
    await expect(page.locator("#picks textarea").first()).toHaveValue(
      "E2E acceptance note",
    );
  });

  test("AI prompt and PNG export", async ({ page }) => {
    await startPersonalBoard(page);
    await page.getByRole("button", { name: /pick by coordinates/i }).click();
    await page.getByRole("button", { name: "Add pick" }).click();
    await page.locator("#picks textarea").first().fill("Match spacing");
    await page.locator("#copy-ai-prompt").click();
    await expect(page.locator("#status")).toContainText(/AI prompt copied/i, {
      timeout: 10_000,
    });
    await page.locator("#save").click();
    await expect(page.locator("#status")).toContainText(/PNG/i, { timeout: 10_000 });
  });

  for (const width of [390, 768, 1440]) {
    test(`product demo at ${width}px viewport`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      await waitBoot(page);
      await expect(page.locator("#watch-demo")).toBeVisible();
      await page.locator("#watch-demo").click();
      const dialog = page.locator("#demo-video-dialog");
      await expect(dialog).toBeVisible();
      await expect(page.locator(".demo-video-thumb")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    });
  }

  test("personal board empty state", async ({ page }) => {
    ensureTinyPng();
    await skipOnboarding(page);
    await page.goto("/");
    await waitBoot(page);
    await expect(page.locator("#stage-empty")).toBeVisible();
    await page.locator("#files").setInputFiles(TINY_PNG);
    await page.waitForSelector("#source[src^='blob:'], #source[src^='data:']", {
      timeout: 15_000,
    });
    await expect(page.locator("#stage-empty")).toBeHidden();
  });

  test("pick reorder control exists", async ({ page }) => {
    await startPersonalBoard(page);
    await page.getByRole("button", { name: /pick by coordinates/i }).click();
    await page.getByRole("button", { name: "Add pick" }).click();
    await page.getByRole("button", { name: /pick by coordinates/i }).click();
    await page.getByRole("button", { name: "Add pick" }).click();
    await expect(page.locator("#picks .pick")).toHaveCount(2);
    await page.locator("#picks .pick").nth(1).getByRole("button", { name: "Up" }).click();
  });
});