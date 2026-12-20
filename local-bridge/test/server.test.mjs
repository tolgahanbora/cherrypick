import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createBridgeServer } from "../src/server.mjs";
import { isLoopbackHost } from "../src/security.mjs";

const ORIGIN = "http://127.0.0.1:4173";

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "cp-bridge-"));
}

async function startBridge(extra = {}) {
  const dir = tmpDir();
  const bridge = createBridgeServer({
    port: 0,
    snapshotDir: dir,
    pairingSecret: "test-secret-abc",
    allowedOrigins: [ORIGIN],
    ...extra,
  });
  await bridge.listen();
  const addr = bridge.server.address();
  const port = typeof addr === "object" && addr ? addr.port : 9473;
  const base = `http://127.0.0.1:${port}`;
  return { bridge, base, dir };
}

test("isLoopbackHost blocks non-loopback host header values", () => {
  assert.equal(isLoopbackHost("127.0.0.1:9473"), true);
  assert.equal(isLoopbackHost("evil.example.com"), false);
});

test("rejects unauthorized sync", async () => {
  const { bridge, base } = await startBridge();
  const res = await fetch(`${base}/v1/sync`, {
    method: "POST",
    headers: { Origin: ORIGIN, Authorization: "Bearer nope" },
    body: "{}",
  });
  assert.equal(res.status, 401);
  await bridge.close();
});

test("rejects invalid origin", async () => {
  const { bridge, base } = await startBridge();
  const res = await fetch(`${base}/v1/sync`, {
    method: "POST",
    headers: {
      Origin: "http://evil.local",
      Authorization: "Bearer test-secret-abc",
    },
    body: JSON.stringify({ cherrypickProject: 1, project: { id: "p1", revision: 1 } }),
  });
  assert.equal(res.status, 403);
  await bridge.close();
});

test("accepts valid snapshot", async () => {
  const { bridge, base, dir } = await startBridge();
  const body = {
    cherrypickProject: 1,
    project: { id: "proj1", revision: 2, name: "Test" },
    boards: [],
    comparisons: [],
    images: {},
  };
  const res = await fetch(`${base}/v1/sync`, {
    method: "POST",
    headers: {
      Origin: ORIGIN,
      Authorization: "Bearer test-secret-abc",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  assert.equal(res.status, 200);
  assert.ok(fs.existsSync(path.join(dir, "proj1.cherrypick-project")));
  await bridge.close();
});

test("rejects oversized payload", async () => {
  const { bridge, base } = await startBridge({ maxPayloadBytes: 200 });
  const body = JSON.stringify({
    cherrypickProject: 1,
    project: { id: "big", revision: 1, name: "x".repeat(4000) },
    boards: [],
    comparisons: [],
  });
  const res = await fetch(`${base}/v1/sync`, {
    method: "POST",
    headers: {
      Origin: ORIGIN,
      Authorization: "Bearer test-secret-abc",
      "Content-Type": "application/json",
    },
    body,
  });
  assert.ok(res.status >= 400);
  await bridge.close();
});

test("rejects after pairing revoked", async () => {
  const { bridge, base } = await startBridge();
  await fetch(`${base}/v1/revoke`, {
    method: "POST",
    headers: { Authorization: "Bearer test-secret-abc" },
  });
  const res = await fetch(`${base}/v1/sync`, {
    method: "POST",
    headers: {
      Origin: ORIGIN,
      Authorization: "Bearer test-secret-abc",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      cherrypickProject: 1,
      project: { id: "p3", revision: 1 },
      boards: [],
      comparisons: [],
    }),
  });
  assert.equal(res.status, 401);
  await bridge.close();
});

test("rejects stale revision", async () => {
  const { bridge, base } = await startBridge();
  const headers = {
    Origin: ORIGIN,
    Authorization: "Bearer test-secret-abc",
    "Content-Type": "application/json",
  };
  await fetch(`${base}/v1/sync`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      cherrypickProject: 1,
      project: { id: "p2", revision: 5 },
      boards: [],
      comparisons: [],
    }),
  });
  const res = await fetch(`${base}/v1/sync`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      cherrypickProject: 1,
      project: { id: "p2", revision: 3 },
      boards: [],
      comparisons: [],
    }),
  });
  assert.equal(res.status, 409);
  await bridge.close();
});