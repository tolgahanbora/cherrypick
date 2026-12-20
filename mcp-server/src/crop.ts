import sharp from "sharp";
import { BackupError } from "./backup.js";
import type { CherrypickPick, CherrypickSource } from "./types.js";

export async function cropPickImage(
  source: CherrypickSource,
  pick: CherrypickPick,
): Promise<{ data: string; mimeType: string }> {
  let input: Buffer;
  try {
    input = Buffer.from(source.data, "base64");
  } catch {
    throw new BackupError("Source image data is not valid Base64.");
  }
  const image = sharp(input);
  const meta = await image.metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  if (!width || !height)
    throw new BackupError("Could not read source image dimensions.");

  const left = Math.max(0, Math.floor(pick.x * width));
  const top = Math.max(0, Math.floor(pick.y * height));
  const cropW = Math.max(1, Math.floor(pick.w * width));
  const cropH = Math.max(1, Math.floor(pick.h * height));
  if (left + cropW > width || top + cropH > height)
    throw new BackupError("Pick crop extends outside the source image.");

  const out = await image
    .extract({ left, top, width: cropW, height: cropH })
    .png()
    .toBuffer();

  return {
    mimeType: "image/png",
    data: out.toString("base64"),
  };
}