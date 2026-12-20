export const MIN_CSS_SIZE = 5;

/**
 * Map a viewport selection (CSS px) to device-pixel crop on a captured tab image.
 * @param {{ left:number, top:number, width:number, height:number }} rect
 * @param {number} dpr
 * @param {{ width:number, height:number }} imageSize device pixels
 */
export function selectionToDeviceRect(rect, cssViewport, imageSize) {
  const scaleX = imageSize.width / cssViewport.width;
  const scaleY = imageSize.height / cssViewport.height;
  const scale = (scaleX + scaleY) / 2;
  const left = Math.round(rect.left * scale);
  const top = Math.round(rect.top * scale);
  const width = Math.round(rect.width * scale);
  const height = Math.round(rect.height * scale);
  const clamped = {
    left: Math.max(0, Math.min(left, imageSize.width - 1)),
    top: Math.max(0, Math.min(top, imageSize.height - 1)),
    width: Math.max(1, width),
    height: Math.max(1, height),
  };
  if (clamped.left + clamped.width > imageSize.width)
    clamped.width = imageSize.width - clamped.left;
  if (clamped.top + clamped.height > imageSize.height)
    clamped.height = imageSize.height - clamped.top;
  return clamped;
}

export function isValidCssSelection(rect) {
  return (
    rect &&
    Number.isFinite(rect.width) &&
    Number.isFinite(rect.height) &&
    rect.width >= MIN_CSS_SIZE &&
    rect.height >= MIN_CSS_SIZE
  );
}

/** @param {ImageBitmap} bitmap */
export async function cropBitmap(bitmap, deviceRect) {
  const { left, top, width, height } = deviceRect;
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not crop image.");
  ctx.drawImage(bitmap, left, top, width, height, 0, 0, width, height);
  const blob = await canvas.convertToBlob({ type: "image/png" });
  const buffer = await blob.arrayBuffer();
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return {
    mimeType: "image/png",
    pngBase64: btoa(binary),
  };
}