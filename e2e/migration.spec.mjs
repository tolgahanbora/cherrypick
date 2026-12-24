import { test, expect } from "@playwright/test";
import { skipOnboarding, waitBoot } from "./helpers.mjs";

test.describe("IndexedDB migration", () => {
  test("v1 legacy board migrates to project workspace", async ({ page }) => {
    await skipOnboarding(page);
    await page.goto("/e2e/migration-seed.html");
    await page.waitForURL("**/");
    await waitBoot(page);
    await expect(page.locator("#picks .pick")).toHaveCount(1);
    await expect(page.locator("#picks textarea.instruction-note")).toHaveValue(
      "migration e2e note",
    );
    await expect(page.locator("#workspace-bar")).toBeVisible({ timeout: 15_000 });
    await page.reload();
    await waitBoot(page);
    await expect(page.locator("#picks textarea.instruction-note")).toHaveValue(
      "migration e2e note",
    );
    const once = await page.evaluate(async () => {
      const db = await new Promise((res, rej) => {
        const r = indexedDB.open("cherrypick");
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      const ws = await new Promise((res) => {
        const t = db.transaction("meta", "readonly");
        const q = t.objectStore("meta").get("workspace");
        q.onsuccess = () => res(q.result);
      });
      db.close();
      return ws?.migrationDone;
    });
    expect(once).toBe(true);
  });
});