import { test, expect } from "@playwright/test";
import {
  ensureTinyPng,
  skipOnboarding,
  waitBoot,
  uploadCompareSide,
} from "./helpers.mjs";

test.describe("Compare workspace", () => {
  test.beforeAll(() => ensureTinyPng());

  test("load images, slider, diff, review prompt", async ({ page }) => {
    await skipOnboarding(page);
    await page.goto("/compare/");
    await waitBoot(page);
    await uploadCompareSide(page, "ref");
    await uploadCompareSide(page, "impl");
    await expect(page.locator("#effective-res")).toContainText("Reference", {
      timeout: 15_000,
    });
    await expect(page.locator("#effective-res")).toContainText("Implementation");
    await page.getByRole("button", { name: "Slider" }).click();
    await page.locator("#slider-position").fill("0.3");
    await page.locator("details.compare-advanced summary").click();
    await page.getByRole("button", { name: "Compute pixel diff" }).click();
    await expect(page.locator("#diff-stats")).toContainText("Changed pixels", {
      timeout: 15_000,
    });
    await page.getByRole("button", { name: "Add review region" }).click();
    await page.locator("#copy-review-prompt").click();
    const clip = await page.evaluate(async () => navigator.clipboard.readText());
    expect(clip).toContain("Visual Implementation Review");
    await page.getByRole("tab", { name: "Tablet" }).click();
  });
});