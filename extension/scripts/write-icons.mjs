import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(__dirname, "..", "icons");

function writeIcon(size) {
  const png = new PNG({ width: size, height: size });
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (size * y + x) << 2;
      const edge = x < 1 || y < 1 || x >= size - 1 || y >= size - 1;
      png.data[i] = edge ? 167 : 248;
      png.data[i + 1] = edge ? 46 : 247;
      png.data[i + 2] = edge ? 65 : 243;
      png.data[i + 3] = 255;
    }
  }
  fs.writeFileSync(
    path.join(out, `icon${size}.png`),
    PNG.sync.write(png),
  );
}

fs.mkdirSync(out, { recursive: true });
for (const s of [16, 48, 128]) writeIcon(s);
console.log("icons written");