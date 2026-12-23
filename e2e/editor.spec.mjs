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
    const note = page.locator("#picks textarea.instruction-note");
    await note.fill("E2E acceptance note");
    await page.locator("#picks textarea.instruction-use").fill("Use spacing");
    await page.locator("#picks textarea.instruction-avoid").fill("Avoid nav");
    await page.locator("#picks .pick button", { hasText: "Remove" }).click();
    await expect(page.locator("#undo-toast")).toBeVisible();
    await page.locator("#undo-remove").click();
    await expect(page.locator("#picks .pick")).toHaveCount(1);
    await page.reload();
    await waitBoot(page);
    await expect(page.locator("#picks .pick")).toHaveCount(1);
    await expect(page.locator("#picks textarea.instruction-note")).toHaveValue(
      "E2E acceptance note",
    );
    await expect(page.locator("#picks textarea.instruction-use")).toHaveValue(
      "Use spacing",
    );
  });

  test("ignore drawing mode is available on the stage", async ({ page }) => {
    await startPersonalBoard(page);
    await page.locator("#stage-mode-ignore").click();
    await expect(page.locator("#stage-mode-ignore")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.locator("#stage-hint")).toContainText(/should not copy/i);
    await expect(page.locator("#exclusions-block")).toBeVisible();
    await expect(page.locator("#manual")).toBeHidden();
  });

  test("AI prompt and PNG export", async ({ page }) => {
    await startPersonalBoard(page);
    await page.locator("#manual").click();
    await page.getByRole("button", { name: "Add pick" }).click();
    await page.locator("#picks textarea.instruction-use").fill("Match spacing");
    await page.locator("#copy-ai-prompt").click();
    await expect(page.locator("#status")).toContainText(/AI prompt copied/i, {
      timeout: 10_000,
    });
    await page.locator("#save").click();
    await expect(page.locator("#status")).toContainText(/PNG/i, { timeout: 10_000 });
  });

  test("board PNG is hi-res with readable tall crop", async ({ page }) => {
    await startPersonalBoard(page);
    await page.locator("#manual").click();
    await page.locator('input[name="X"]').fill("46");
    await page.locator('input[name="Y"]').fill("2");
    await page.locator('input[name="Width"]').fill("8");
    await page.locator('input[name="Height"]').fill("92");
    await page.getByRole("button", { name: "Add pick" }).click();
    await page.locator("#picks textarea").first().fill("Nav sidebar density");
    const metrics = await page.evaluate(() =>
      window.CherryEditor.measureBoardExportForTest(),
    );
    expect(metrics.pickCount).toBe(1);
    expect(metrics.minPickThumbH).toBeGreaterThanOrEqual(160);
    expect(metrics.exportScale).toBeGreaterThanOrEqual(1);
    expect(metrics.pngW).toBe(
      Math.round(metrics.logicalWidth * metrics.exportScale),
    );
    expect(metrics.pngH).toBeGreaterThan(400);
  });

  test("copy board puts PNG on clipboard", async ({ page, browserName }) => {
    test.skip(
      browserName !== "chromium",
      "Clipboard image read is reliable in Chromium only",
    );
    await startPersonalBoard(page);
    await page.locator("#manual").click();
    await page.getByRole("button", { name: "Add pick" }).click();
    await page.locator("#copy").click();
    await expect(page.locator("#status")).toContainText(/Board copied/i, {
      timeout: 10_000,
    });
    const clip = await page.evaluate(async () => {
      const items = await navigator.clipboard.read();
      const png = items.find((i) => i.types.includes("image/png"));
      if (!png) return null;
      const blob = await png.getType("image/png");
      const buf = new Uint8Array(await blob.arrayBuffer());
      const w =
        (buf[16] << 24) | (buf[17] << 16) | (buf[18] << 8) | buf[19];
      const h =
        (buf[20] << 24) | (buf[21] << 16) | (buf[22] << 8) | buf[23];
      return { w, h, size: buf.length };
    });
    expect(clip).not.toBeNull();
    expect(clip.w).toBeGreaterThanOrEqual(1200);
    expect(clip.h).toBeGreaterThan(200);
    expect(clip.size).toBeGreaterThan(8_000);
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