import http from "node:http";
import crypto from "node:crypto";
import fs from "node:fs";
import fsPromises from "node:fs/promises";
import path from "node:path";
import {
  bridgePort,
  maxPayloadBytes,
  parseAllowedOrigins,
  resolveSnapshotDir,
} from "./config.mjs";
import {
  assertInsideRoot,
  isLoopbackHost,
  resolveSnapshotPath,
  validateOrigin,
} from "./security.mjs";

const PROJECT_FORMAT = 1;

export function createBridgeServer(options = {}) {
  const port = options.port ?? bridgePort();
  const allowedOrigins = options.allowedOrigins ?? parseAllowedOrigins();
  const pairingSecret =
    options.pairingSecret ?? crypto.randomBytes(32).toString("hex");
  const snapshotDir = options.snapshotDir ?? resolveSnapshotDir();
  const payloadLimit = options.maxPayloadBytes ?? maxPayloadBytes();
  const rootReal = fs.realpathSync.native(snapshotDir);
  fs.mkdirSync(rootReal, { recursive: true });

  const state = {
    pairingSecret,
    revoked: false,
    lastSync: new Map(),
    uploadInFlight: new Set(),
    rate: new Map(),
  };

  function rateLimit(ip) {
    const now = Date.now();
    const window = state.rate.get(ip) || [];
    const recent = window.filter((t) => now - t < 60_000);
    recent.push(now);
    state.rate.set(ip, recent);
    return recent.length <= 30;
  }

  function readBody(req, limit, res) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let size = 0;
      let rejected = false;
      req.on("data", (c) => {
        size += c.length;
        if (size > limit && !rejected) {
          rejected = true;
          if (res && !res.writableEnded) {
            json(res, 413, { error: "payload_too_large" });
          }
          reject(new Error("Payload too large."));
          req.destroy();
          return;
        }
        chunks.push(c);
      });
      req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      req.on("error", reject);
    });
  }

  function json(res, status, body) {
    const text = JSON.stringify(body);
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Content-Length": Buffer.byteLength(text),
    });
    res.end(text);
  }

  async function writeSnapshotAtomic(projectId, payloadText) {
    const finalPath = resolveSnapshotPath(rootReal, projectId);
    const dir = path.dirname(finalPath);
    const tmp = path.join(dir, `.tmp-${crypto.randomUUID()}.part`);
    await fsPromises.writeFile(tmp, payloadText, "utf8");
    const tmpReal = fs.realpathSync.native(tmp);
    assertInsideRoot(tmpReal, rootReal);
    await fsPromises.rename(tmp, finalPath);
    const finalReal = fs.realpathSync.native(finalPath);
    assertInsideRoot(finalReal, rootReal);
  }

  const server = http.createServer(async (req, res) => {
    const host = req.headers.host || "";
    if (!isLoopbackHost(host)) {
      res.writeHead(403).end();
      return;
    }
    const origin = req.headers.origin;
    const ip = req.socket.remoteAddress || "local";
    if (!rateLimit(ip)) {
      json(res, 429, { error: "rate_limited" });
      return;
    }

    if (req.method === "OPTIONS") {
      if (!validateOrigin(origin, allowedOrigins)) {
        res.writeHead(403).end();
        return;
      }
      res.writeHead(204, {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, POST, DELETE",
        "Access-Control-Allow-Headers": "Authorization, Content-Type",
        "Access-Control-Max-Age": "600",
      });
      res.end();
      return;
    }

    const cors = {};
    if (origin && validateOrigin(origin, allowedOrigins))
      cors["Access-Control-Allow-Origin"] = origin;

    try {
      if (req.url === "/v1/status" && req.method === "GET") {
        json(res, 200, {
          ok: true,
          paired: !state.revoked,
          snapshotDir: rootReal,
          requiresAuth: true,
        });
        return;
      }

      if (req.url === "/v1/pair" && req.method === "POST") {
        if (!validateOrigin(origin, allowedOrigins)) {
          json(res, 403, { error: "origin_not_allowed" });
          return;
        }
        const auth = req.headers.authorization || "";
        if (auth !== `Bearer ${pairingSecret}`) {
          json(res, 401, { error: "invalid_pairing" });
          return;
        }
        const session = crypto.randomBytes(24).toString("hex");
        json(res, 200, { ...cors, sessionToken: session, expiresIn: 3600 });
        return;
      }

      if (req.url === "/v1/sync" && req.method === "POST") {
        if (!validateOrigin(origin, allowedOrigins)) {
          json(res, 403, { error: "origin_not_allowed" });
          return;
        }
        const auth = req.headers.authorization || "";
        if (state.revoked || auth !== `Bearer ${pairingSecret}`) {
          json(res, 401, { error: "unauthorized" });
          return;
        }
        const declaredLen = Number(req.headers["content-length"] || 0);
        if (declaredLen > payloadLimit) {
          json(res, 413, { error: "payload_too_large" });
          req.resume();
          return;
        }
        const raw = await readBody(req, payloadLimit, res);
        let payload;
        try {
          payload = JSON.parse(raw);
        } catch {
          json(res, 400, { error: "invalid_json" });
          return;
        }
        if (payload?.cherrypickProject !== PROJECT_FORMAT || !payload.project?.id) {
          json(res, 400, { error: "invalid_snapshot" });
          return;
        }
        const projectId = payload.project.id;
        const revision = payload.project.revision ?? 0;
        const prev = state.lastSync.get(projectId);
        if (prev && revision < prev.revision) {
          json(res, 409, { error: "stale_revision", current: prev.revision });
          return;
        }
        if (state.uploadInFlight.has(projectId)) {
          json(res, 409, { error: "sync_in_progress" });
          return;
        }
        state.uploadInFlight.add(projectId);
        try {
          const meta = {
            ...payload,
            bridgeReceivedAt: Date.now(),
          };
          await writeSnapshotAtomic(projectId, JSON.stringify(meta));
          state.lastSync.set(projectId, {
            revision,
            at: Date.now(),
          });
          json(res, 200, {
            ...cors,
            ok: true,
            projectId,
            revision,
            syncedAt: new Date().toISOString(),
          });
        } finally {
          state.uploadInFlight.delete(projectId);
        }
        return;
      }

      if (req.url === "/v1/revoke" && req.method === "POST") {
        const auth = req.headers.authorization || "";
        if (auth !== `Bearer ${pairingSecret}`) {
          json(res, 401, { error: "unauthorized" });
          return;
        }
        state.revoked = true;
        json(res, 200, { ...cors, revoked: true });
        return;
      }

      json(res, 404, { error: "not_found" });
    } catch (err) {
      if (res.writableEnded) return;
      if (err?.message === "Payload too large.") {
        json(res, 413, { error: "payload_too_large" });
        return;
      }
      json(res, 500, { error: err.message || "server_error" });
    }
  });

  return {
    server,
    port,
    pairingSecret,
    snapshotDir: rootReal,
    async listen() {
      await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));
    },
    async close() {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    },
  };
}