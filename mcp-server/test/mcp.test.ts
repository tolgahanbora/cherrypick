import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { describe, expect, it } from "vitest";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixtureDir = path.join(__dirname, "fixtures");
const serverEntry = path.join(__dirname, "..", "dist", "index.js");

async function withClient(run: (client: Client) => Promise<void>) {
  process.env.CHERRYPICK_BACKUP_DIR = fixtureDir;
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [serverEntry],
    env: { ...process.env },
  });
  const client = new Client({ name: "vitest", version: "1.0.0" });
  await client.connect(transport);
  try {
    await run(client);
  } finally {
    await client.close();
  }
}

describe("mcp stdio", () => {
  it("discovers cherrypick tools", async () => {
    await withClient(async (client) => {
      const tools = await client.listTools();
      const names = tools.tools.map((t) => t.name).sort();
      expect(names).toContain("list_boards");
      expect(names).toContain("get_pick_image");
      expect(names).toContain("list_comparisons");
      expect(names).toContain("get_design_review_brief");
      expect(names).toContain("list_projects");
      expect(names).toContain("get_project_sync_status");
    });
  });

  it("lists project snapshots", async () => {
    await withClient(async (client) => {
      const list = await client.callTool({ name: "list_projects", arguments: {} });
      const text = list.content?.find((c) => c.type === "text");
      expect(text && "text" in text && text.text).toContain("workspace-demo.cherrypick-project");
    });
  });

  it("lists comparisons and reads review brief", async () => {
    await withClient(async (client) => {
      const list = await client.callTool({ name: "list_comparisons", arguments: {} });
      const text = list.content?.find((c) => c.type === "text");
      expect(text && "text" in text && text.text).toContain("demo.cherrypick-compare");

      const brief = await client.callTool({
        name: "get_design_review_brief",
        arguments: { comparison: "demo.cherrypick-compare" },
      });
      const bt = brief.content?.find((c) => c.type === "text");
      expect(bt && "text" in bt && bt.text).toContain("Visual Implementation Review");
    });
  });

  it("lists boards and reads pick image", async () => {
    await withClient(async (client) => {
      const list = await client.callTool({ name: "list_boards", arguments: {} });
      const text = list.content?.find((c) => c.type === "text");
      expect(text && "text" in text && text.text).toContain("landing.cherrypick");

      const image = await client.callTool({
        name: "get_pick_image",
        arguments: { board: "landing.cherrypick", pickId: 1 },
      });
      expect(image.content?.some((c) => c.type === "image")).toBe(true);
    });
  });
});