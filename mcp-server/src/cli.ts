#!/usr/bin/env node
import { runMain } from "./index.js";
import { log } from "./log.js";

runMain().catch((err) => {
  log("Fatal", err instanceof Error ? err.message : String(err));
  process.exit(1);
});