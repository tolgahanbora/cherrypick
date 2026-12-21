import { test, expect } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const origin = "https://cherrypick.tolgahanbora.com";
const endpoint = "https://gateway.umami.is/api/send";
const websiteId = "00000000-0000-4000-8000-000000000000";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("analytics opt-in, allowlist, opt-out and reload; no real network", async ({ page }) => {
  const received = [];
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.href === endpoint) {
      if (route.request().method() === "POST") received.push(route.request().postDataJSON());
      return route.fulfill({ status: 200, headers: {
        "access-control-allow-origin": origin,
        "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": "content-type",
      }, body: "{}" });
    }
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/") return route.fulfill({ contentType: "text/html",
      body: '<main><h1>Analytics test</h1></main><script type="module" src="/js/analytics.mjs"></script>' });
    if (url.pathname === "/config/analytics.json") return route.fulfill({
      json: { enabled: true, provider: "umami-cloud", websiteId },
    });
    if (["/lib/analytics.mjs", "/lib/distribution.mjs", "/js/analytics.mjs"].includes(url.pathname))
      return route.fulfill({ path: path.join(root, url.pathname.slice(1)), contentType: "text/javascript" });
    return route.abort();
  });
  await page.goto(origin + "/?source=PRIVATE#hidden");
  await page.getByText("Analytics preferences", { exact: true }).click();
  const checkbox = page.getByRole("checkbox", { name: "Share optional usage analytics" });
  await expect(checkbox).not.toBeChecked();
  await page.evaluate(() => window.CherryAnalytics.track("pick_created"));
  expect(received).toHaveLength(0);
  await checkbox.check();
  await expect.poll(() => received.length).toBe(1);
  await page.evaluate(() => window.CherryAnalytics.track("pick_created", { note: "PRIVATE" }));
  await expect.poll(() => received.length).toBe(2);
  expect(received[0].payload.url).toBe("/");
  expect(received[1].payload.name).toBe("pick_created");
  expect(JSON.stringify(received)).not.toContain("PRIVATE");
  await page.evaluate(() => window.CherryAnalytics.track("PRIVATE"));
  expect(received).toHaveLength(2);
  await checkbox.uncheck();
  await page.evaluate(() => window.CherryAnalytics.track("pick_created"));
  await page.reload();
  await page.getByText("Analytics preferences", { exact: true }).click();
  await expect(checkbox).not.toBeChecked();
  expect(received).toHaveLength(2);
});
