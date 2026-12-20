import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const b64 = fs.readFileSync(path.join(__dirname, "tiny.png.b64"), "utf8").trim();
const payload = {
  cherrypick: 1,
  exportedAt: Date.parse("2025-01-01T12:00:00.000Z"),
  board: {
    v: 1,
    active: 0,
    nextPick: 3,
    sources: [
      {
        key: "src-a",
        name: "Design A",
        type: "image/png",
        data: b64,
      },
      {
        key: "src-b",
        name: "Design B",
        type: "image/png",
        data: b64,
      },
    ],
    picks: [
      {
        source: 0,
        x: 0,
        y: 0,
        w: 1,
        h: 1,
        id: 1,
        note: "Keep the navigation spacing.",
      },
      {
        source: 1,
        x: 0,
        y: 0,
        w: 0.5,
        h: 0.5,
        id: 2,
        note: "Use the three-column pricing layout.",
      },
    ],
  },
};
fs.writeFileSync(
  path.join(__dirname, "landing.cherrypick"),
  JSON.stringify(payload),
);