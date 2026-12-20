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
      expect(names).toEqual([
        "get_annotated_pick_image",
        "get_board",
        "get_board_design_tokens",
        "get_design_brief",
        "get_pick",
        "get_pick_annotations",
        "get_pick_design_tokens",
        "get_pick_image",
        "list_boards",
        "search_picks",
      ]);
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