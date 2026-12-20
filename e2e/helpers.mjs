import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const TINY_PNG = path.join(__dirname, "fixtures", "tiny.png");

export function ensureTinyPng() {
  const b64Path = path.join(
    __dirname,
    "../mcp-server/test/fixtures/tiny.png.b64",
  );
  const b64 = fs.readFileSync(b64Path, "utf8").trim();
  const buf = Buffer.from(b64, "base64");
  fs.mkdirSync(path.dirname(TINY_PNG), { recursive: true });
  fs.writeFileSync(TINY_PNG, buf);
}

export async function skipOnboarding(page) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("cherrypick-onboarding-v1", "skipped");
    } catch {}
  });
}

export async function waitBoot(page) {
  await page.waitForFunction(
    () => !document.body.classList.contains("booting"),
    null,
    { timeout: 30_000 },
  );
}

export async function startPersonalBoard(page) {
  ensureTinyPng();
  await skipOnboarding(page);
  await page.goto("/");
  await waitBoot(page);
  const hasImage = await page
    .locator("#source")
    .evaluate((img) => Boolean(img.getAttribute("src")));
  if (!hasImage) {
    await page.locator("#files").setInputFiles(TINY_PNG);
    await page.waitForSelector("#source[src^='blob:'], #source[src^='data:']", {
      timeout: 15_000,
    });
  }
}

export async function uploadCompareSide(page, side) {
  const input = side === "ref" ? "#ref-file" : "#impl-file";
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.locator(`label:has(${input})`).click(),
  ]);
  await chooser.setFiles(TINY_PNG);
}