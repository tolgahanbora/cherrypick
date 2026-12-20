import puppeteer from "puppeteer-core";
import { writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "node:url";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { PNG } = require("pngjs");
const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO = join(__dirname, "../..");
const CHROME =
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const buf = new PNG({ width: 8, height: 8 });
for (let i = 0; i < buf.data.length; i += 4) {
  buf.data[i] = 120;
  buf.data[i + 1] = 80;
  buf.data[i + 2] = 40;
  buf.data[i + 3] = 255;
}
const tiny = join(__dirname, "tiny.png");
writeFileSync(tiny, PNG.sync.write(buf));

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle0" });
await page.evaluate(async () => {
  localStorage.setItem("cherrypick-onboarding-v1", "complete");
  await new Promise((r) => {
    const q = indexedDB.deleteDatabase("cherrypick");
    q.onsuccess = () => r();
    q.onerror = () => r();
  });
});
await page.reload({ waitUntil: "networkidle0" });
await page.waitForFunction(() => !document.body.classList.contains("booting"));
await (await page.$("#files")).uploadFile(tiny);
await page.waitForSelector(".pick", { timeout: 8000 }).catch(() => {});
await page.click("#manual");
await page.evaluate(() => {
  const form = document.getElementById("coords");
  form.hidden = false;
  form.requestSubmit = HTMLFormElement.prototype.requestSubmit;
  form.querySelector('[name="X"]').value = 5;
  form.querySelector('[name="Y"]').value = 5;
  form.querySelector('[name="Width"]').value = 40;
  form.querySelector('[name="Height"]').value = 35;
  form.requestSubmit();
});
await page.waitForSelector(".pick textarea");
await page.$eval("#ai-objective", (el) => {
  el.value = "Build a responsive SaaS landing page.";
  el.dispatchEvent(new Event("input", { bubbles: true }));
});
await page.$eval(".pick textarea", (el) => {
  el.value = "Keep the navigation spacing.";
  el.dispatchEvent(new InputEvent("input", { bubbles: true }));
});
await page.evaluate(() => {
  window.__aiPrompt = null;
  const orig = navigator.clipboard.writeText.bind(navigator.clipboard);
  navigator.clipboard.writeText = async (t) => {
    window.__aiPrompt = t;
    return orig(t);
  };
});
await page.click("#copy-ai-prompt");
await page.waitForFunction(() => window.__aiPrompt);
const text = await page.evaluate(() => window.__aiPrompt);
const ok =
  text.includes("# Design brief") &&
  text.includes("Build a responsive SaaS landing page.") &&
  text.includes("Pick 01") &&
  text.includes("does not include image");
console.log(ok ? "PASS copy-ai-prompt" : "FAIL copy-ai-prompt");
await browser.close();
process.exit(ok ? 0 : 1);