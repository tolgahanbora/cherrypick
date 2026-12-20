import test from "node:test";
import assert from "node:assert/strict";
import {
  isCherrypickAppUrl,
  isRestrictedPageUrl,
  stripUrlQueryHash,
} from "../lib/urls.js";

test("stripUrlQueryHash removes query and hash", () => {
  assert.equal(
    stripUrlQueryHash("https://example.com/path?q=1#frag"),
    "https://example.com/path",
  );
});

test("isRestrictedPageUrl blocks browser internals", () => {
  assert.equal(isRestrictedPageUrl("chrome://settings"), true);
  assert.equal(isRestrictedPageUrl("https://example.com"), false);
});

test("isCherrypickAppUrl allows configured localhost app", () => {
  const base = "http://127.0.0.1:4173/";
  assert.equal(isCherrypickAppUrl("http://127.0.0.1:4173/", base), true);
  assert.equal(isCherrypickAppUrl("http://127.0.0.1:4173/index.html", base), true);
  assert.equal(isCherrypickAppUrl("http://evil.com/", base), false);
  assert.equal(isCherrypickAppUrl("http://127.0.0.1:9999/", base), false);
});

test("isCherrypickAppUrl allows production Cherrypick host", () => {
  const base = "https://cherrypick.tolgahanbora.com/";
  assert.equal(isCherrypickAppUrl("https://cherrypick.tolgahanbora.com/", base), true);
  assert.equal(isCherrypickAppUrl("https://cherrypick.tolgahanbora.com/index.html", base), true);
  assert.equal(isCherrypickAppUrl("https://evil.example.com/", base), false);
});