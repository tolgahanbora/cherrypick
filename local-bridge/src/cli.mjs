#!/usr/bin/env node
import { createBridgeServer } from "./server.mjs";
import { bridgePort } from "./config.mjs";

const bridge = createBridgeServer();
await bridge.listen();
console.error(
  `[cherrypick-bridge] Listening on http://127.0.0.1:${bridge.port} (loopback only)`,
);
console.error(`[cherrypick-bridge] Snapshot dir: ${bridge.snapshotDir}`);
console.error(`[cherrypick-bridge] Pairing secret (paste in Cherrypick): ${bridge.pairingSecret}`);