import { test } from "node:test";
import assert from "node:assert/strict";
import { createPayload, sendPayload, ENDPOINT, ORIGIN, publicRoute } from "../lib/analytics.mjs";
const base = {
  config: { enabled: true, provider: "umami-cloud", websiteId: "00000000-0000-4000-8000-000000000000" },
  origin: ORIGIN, pathname: "/", consent: "granted", navigator: {},
};
test("no telemetry by default, without consent, on unsupported origin or privacy preference", () => {
  for (const overrides of [
    { config: { ...base.config, enabled: false } }, { config: { ...base.config, websiteId: null } },
    { consent: null }, { consent: "denied" }, { origin: "http://localhost:4173" },
    { navigator: { globalPrivacyControl: true } }, { navigator: { doNotTrack: "1" } },
  ]) assert.equal(createPayload({ ...base, ...overrides }), null);
});
test("only fixed event names and routes; never includes caller data", () => {
  assert.equal(createPayload({ ...base, pathname: "/private/customer-name" }), null);
  assert.equal(createPayload({ ...base, name: "private-note" }), null);
  assert.equal(publicRoute("/guides/mcp-setup/index.html"), "/guides/mcp-setup/");
  assert.equal(publicRoute("/?token=secret"), null);
  const p = createPayload({ ...base, name: "pick_created", data: { note: "SECRET", sourceURL: "secret" } });
  assert.deepEqual(p, { type: "event", payload: { website: base.config.websiteId,
    hostname: "cherrypick.tolgahanbora.com", url: "/", referrer: "", name: "pick_created" } });
  assert.equal("name" in createPayload(base).payload, false);
});
test("extension install events allow only whitelisted sources", () => {
  const install = {
    ...base,
    pathname: "/guides/browser-extension/",
    name: "chrome_extension_install_click",
  };
  assert.deepEqual(createPayload({ ...install, installSource: "homepage" }).payload.data, {
    source: "homepage",
  });
  assert.equal(createPayload({ ...install, installSource: "bad" }), null);
  assert.equal(
    createPayload({ ...install, name: "extension_manual_install_click", installSource: "footer" })
      .payload.name,
    "extension_manual_install_click"
  );
  assert.equal(createPayload({ ...install, name: "extension_guide_view" }).payload.name,
    "extension_guide_view");
});
test("POST uses fixed cloud endpoint with no credentials or referrer", async () => {
  let called = 0;
  const fake = async (url, options) => {
    called++;
    assert.equal(url, ENDPOINT);
    assert.equal(options.credentials, "omit");
    assert.equal(options.referrerPolicy, "no-referrer");
    assert.equal(options.redirect, "error");
    assert.equal(JSON.parse(options.body).payload.name, "png_exported");
    return { ok: true };
  };
  assert.equal(await sendPayload(null, fake), false);
  assert.equal(called, 0);
  assert.equal(await sendPayload(createPayload({ ...base, name: "png_exported" }), fake), true);
  assert.equal(called, 1);
  assert.equal(await sendPayload(createPayload(base), () => { throw new Error("offline"); }), false);
});
