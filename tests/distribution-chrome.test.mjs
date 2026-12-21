import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CHROME_EXTENSION_ID,
  CHROME_WEB_STORE_LISTING_URL,
  GITHUB_RELEASES_URL,
  isChromeWebStoreListingUrl,
} from "../lib/distribution.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = JSON.parse(
  fs.readFileSync(path.join(root, "config/distribution.json"), "utf8")
);

test("distribution.json chrome extension fields match lib/distribution.mjs", () => {
  assert.equal(dist.chromeWebStore.status, "published");
  assert.equal(dist.chromeWebStore.extensionId, CHROME_EXTENSION_ID);
  assert.equal(dist.chromeWebStore.listingUrl, CHROME_WEB_STORE_LISTING_URL);
  assert.equal(dist.extension.githubReleasesUrl, GITHUB_RELEASES_URL);
});

test("store URL matcher accepts official listing only", () => {
  assert.equal(isChromeWebStoreListingUrl(CHROME_WEB_STORE_LISTING_URL), true);
  assert.equal(
    isChromeWebStoreListingUrl(
      "https://chromewebstore.google.com/detail/ngjfjfeeigljikffpkfglpfndknmhfni?utm_source=item-share-cb"
    ),
    true
  );
  assert.equal(isChromeWebStoreListingUrl("https://chromewebstore.google.com/detail/other"), false);
});

test("public pages link to verified store listing", () => {
  const files = [
    "index.html",
    "guides/browser-extension/index.html",
    "README.md",
    "partials/site-header.html",
    "partials/site-footer.html",
  ];
  for (const file of files) {
    const text = fs.readFileSync(path.join(root, file), "utf8");
    assert.match(text, new RegExp(CHROME_EXTENSION_ID), `${file} should include extension id`);
    assert.doesNotMatch(
      text,
      /submitted for review/i,
      `${file} should not claim store review pending`
    );
  }
});