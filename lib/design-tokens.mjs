import {
  extractColorsFromImageData,
  rgbToHex,
  sampleImageDataToCanvas,
} from "./color-quantize.mjs";

export const DESIGN_TOKENS_VERSION = 1;

/**
 * @param {CanvasImageSource} croppedSource — already cropped pixels
 * @param {{ cropWidthPx: number, cropHeightPx: number }} dims
 */
export function extractDesignTokensFromSource(croppedSource, dims) {
  const imageData = sampleImageDataToCanvas(croppedSource, 128);
  const colors = extractColorsFromImageData(
    imageData.data,
    imageData.width,
    imageData.height,
  );
  const measured = {
    cropWidthPx: dims.cropWidthPx,
    cropHeightPx: dims.cropHeightPx,
    aspectRatio:
      dims.cropHeightPx > 0
        ? Number((dims.cropWidthPx / dims.cropHeightPx).toFixed(4))
        : null,
  };
  const geometry = estimateGeometry(imageData, measured);
  const typography = estimateTypographyHints(imageData);
  return {
    v: DESIGN_TOKENS_VERSION,
    extractedAt: Date.now(),
    colors,
    measured,
    geometry,
    typography,
  };
}

function estimateGeometry(imageData, measured) {
  const { width, height, data } = imageData;
  const borderRadiusPx = estimateBorderRadius(data, width, height);
  return {
    measured: {
      widthPx: measured.cropWidthPx,
      heightPx: measured.cropHeightPx,
      aspectRatio: measured.aspectRatio,
    },
    estimates: {
      borderRadiusPx:
        borderRadiusPx != null
          ? {
              value: borderRadiusPx,
              note: "Heuristic estimate from corner sampling — not exact CSS.",
            }
          : null,
      alignment: {
        note: "Alignment cannot be inferred reliably from an isolated crop; compare against full-page context.",
      },
    },
  };
}

function estimateBorderRadius(data, width, height) {
  const sample = 6;
  const corners = [
    [0, 0],
    [width - sample, 0],
    [0, height - sample],
    [width - sample, height - sample],
  ];
  let variance = 0;
  let n = 0;
  for (const [cx, cy] of corners) {
    const i = (cy * width + cx) * 4;
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2];
    variance += (r + g + b) / 3;
    n++;
  }
  if (!n) return null;
  const avg = variance / n;
  return avg > 200 ? 0 : Math.round(Math.min(width, height) * 0.04);
}

function estimateTypographyHints(imageData) {
  const { width, height, data } = imageData;
  let darkTransitions = 0;
  for (let y = 1; y < height; y += 2) {
    for (let x = 0; x < width - 1; x += 2) {
      const i = (y * width + x) * 4;
      const j = (y * width + x + 1) * 4;
      const l = luminance(data, i);
      const l2 = luminance(data, j);
      if (Math.abs(l - l2) > 0.15) darkTransitions++;
    }
  }
  const density = darkTransitions / ((width * height) / 4);
  if (density < 0.02) {
    return {
      available: false,
      note: "No reliable text-like edge pattern detected in this crop.",
    };
  }
  return {
    available: true,
    estimates: {
      textEdgeDensity: Number(density.toFixed(4)),
      hierarchy: density > 0.08 ? "likely multiple text sizes (heuristic)" : "single-scale text-like regions (heuristic)",
      weight: density > 0.12 ? "possibly bold headings (heuristic)" : "regular weight possible (heuristic)",
      classification: "sans-serif vs serif cannot be determined from screenshots",
    },
    note: "Typography values are visual heuristics only — not font-family identification.",
  };
}

function luminance(data, o) {
  return (0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]) / 255;
}

/** Markdown lines for AI briefs; omits sections when data is missing. */
export function designTokensBriefMarkdown(tokens) {
  if (!tokens || tokens.v !== 1) return [];
  const lines = [];
  const palette = tokens.colors?.palette;
  if (palette?.length) {
    lines.push(
      "Extracted colors (estimated from this crop, not original design-system tokens):",
    );
    for (const c of palette.slice(0, 6)) lines.push(`- ${c.hex}`);
    lines.push("");
    lines.push("Suggested CSS variables:");
    for (const line of tokensToCssVars(tokens).split("\n")) {
      const t = line.trim();
      if (t && t !== ":root {" && t !== "}") lines.push(t);
    }
    lines.push("");
  }
  const radius = tokens.geometry?.estimates?.borderRadiusPx;
  if (radius?.value != null && radius.note) {
    lines.push(`Geometry hint: ~${radius.value}px corner radius — ${radius.note}`);
    lines.push("");
  }
  const typo = tokens.typography;
  if (typo?.available && typo.estimates?.hierarchy) {
    lines.push(`Typography hint: ${typo.estimates.hierarchy}.`);
    if (typo.note) lines.push(typo.note);
    lines.push("");
  }
  return lines;
}

export function tokensToCssVars(tokens) {
  const lines = [":root {"];
  const palette = tokens?.colors?.palette || [];
  palette.slice(0, 8).forEach((c, i) => {
    lines.push(`  --reference-color-${i + 1}: ${c.hex};`);
  });
  lines.push("}");
  return lines.join("\n");
}

export function tokensToTailwind(tokens) {
  const palette = tokens?.colors?.palette || [];
  const lines = [
    "// Tailwind v3 theme.extend.colors (paste into tailwind.config.js)",
    "theme: { extend: { colors: {",
  ];
  palette.slice(0, 8).forEach((c, i) => {
    lines.push(`  'reference-${i + 1}': '${c.hex}',`);
  });
  lines.push("} } }",
  );
  return lines.join("\n");
}

export function tokensToJson(pickId, tokens) {
  const palette = (tokens?.colors?.palette || []).map((c) => ({
    hex: c.hex,
    coverage: Number(c.coverage?.toFixed(4) ?? 0),
    rgb: c.rgb,
  }));
  return JSON.stringify(
    {
      pickId,
      colors: palette,
      measured: tokens?.measured,
      geometry: tokens?.geometry,
      typography: tokens?.typography,
    },
    null,
    2,
  );
}