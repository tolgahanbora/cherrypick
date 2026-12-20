import { test, expect } from "@playwright/test";
import { startPersonalBoard, waitBoot, TINY_PNG } from "./helpers.mjs";

test.describe("Reference editor", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("import, manual pick, note, undo, persist", async ({ page }) => {
    await startPersonalBoard(page);
    await page.locator("#manual").click();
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
    await page.locator("#manual").click();
    await page.getByRole("button", { name: "Add pick" }).click();
    await page.locator("#picks textarea").first().fill("Match spacing");
    await page.locator("#copy-ai-prompt").click();
    await expect(page.locator("#status")).toContainText(/AI prompt copied/i, {
      timeout: 10_000,
    });
    await page.locator("#save").click();
    await expect(page.locator("#status")).toContainText(/PNG/i, { timeout: 10_000 });
  });

  test("pick reorder control exists", async ({ page }) => {
    await startPersonalBoard(page);
    await page.locator("#manual").click();
    await page.getByRole("button", { name: "Add pick" }).click();
    await page.locator("#manual").click();
    await page.getByRole("button", { name: "Add pick" }).click();
    await expect(page.locator("#picks .pick")).toHaveCount(2);
    await page.locator("#picks .pick").nth(1).getByRole("button", { name: "Up" }).click();
  });
});