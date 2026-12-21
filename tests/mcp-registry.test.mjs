import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const read = name => JSON.parse(fs.readFileSync(new URL("../mcp-server/" + name, import.meta.url)));
test("registry metadata agrees with npm package, transport, version and lockfile", () => {
  const pkg = read("package.json"), server = read("server.json"), lock = read("package-lock.json");
  assert.equal(server.name, pkg.mcpName);
  assert.equal(server.version, pkg.version);
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.packages[""].version, pkg.version);
  assert.ok(server.description.length <= 100);
  const entry = server.packages[0];
  assert.equal(entry.identifier, pkg.name);
  assert.equal(entry.version, pkg.version);
  assert.equal(entry.transport.type, "stdio");
  assert.equal(entry.environmentVariables[0].name, "CHERRYPICK_BACKUP_DIR");
  assert.equal(entry.environmentVariables[0].isRequired, true);
  assert.equal(entry.environmentVariables[0].isSecret, false);
});
