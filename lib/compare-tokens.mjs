export function compareColorPalettes(refPalette = [], implPalette = []) {
  const refSet = new Map(refPalette.map((c) => [c.hex, c]));
  const implSet = new Map(implPalette.map((c) => [c.hex, c]));
  const shared = [];
  const missing = [];
  const added = [];
  for (const [hex, c] of refSet) {
    if (implSet.has(hex)) shared.push({ hex, ref: c, impl: implSet.get(hex) });
    else missing.push({ hex, ref: c });
  }
  for (const [hex, c] of implSet) {
    if (!refSet.has(hex)) added.push({ hex, impl: c });
  }
  const dominantRef = refPalette[0]?.hex ?? null;
  const dominantImpl = implPalette[0]?.hex ?? null;
  return {
    dominantRef,
    dominantImpl,
    shared,
    missing,
    added,
    note: "Palette overlap is measured from extracted swatches — not exact CSS theme equality.",
  };
}

export function euclideanPaletteDistance(refPalette = [], implPalette = []) {
  if (!refPalette.length || !implPalette.length) return null;
  const a = refPalette[0]?.rgb || hexToRgb(refPalette[0]?.hex);
  const b = implPalette[0]?.rgb || hexToRgb(implPalette[0]?.hex);
  if (!a || !b) return null;
  const d = Math.sqrt(
    (a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2,
  );
  return { dominantRgbDistance: Number(d.toFixed(2)), unit: "0-441", inferred: true };
}

function hexToRgb(hex) {
  if (!hex || hex.length < 7) return null;
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16),
  };
}