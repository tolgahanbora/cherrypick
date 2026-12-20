"use strict";

/** Static example matching Copy AI prompt output from app.js */
const SAMPLE_AI_PROMPT = `# Design brief

## Objective
Build a responsive SaaS marketing page with a calm, editorial tone.

## Pick 01 — Keep this header navigation density
Source: Competitor A — landing.png
Instruction: Keep this header navigation density and subtle border; use our brand wordmark on the left.
Crop (normalized): x=0.0000, y=0.0000, w=1.0000, h=0.1200

## Pick 02 — Use this three-column pricing layout
Source: Competitor B — pricing.png
Instruction: Use this three-column pricing layout; middle tier emphasized with outline, not heavy shadow.
Crop (normalized): x=0.0500, y=0.4200, w=0.9000, h=0.3800

## Pick 03 — Match these warm neutrals and accent
Source: Internal moodboard — palette.png
Instruction: Match these warm neutrals and cherry accent for CTAs only.
Crop (normalized): x=0.2000, y=0.3000, w=0.6000, h=0.2500

## Implementation
Follow the existing project's stack and responsive conventions.

## Images
This clipboard text does not include image bytes. Use Copy board / Download PNG for a combined image, Export backup for agent tools, or the Cherrypick MCP server to fetch cropped pick images.
`;

function initSampleCopy() {
  const area = document.getElementById("sample-prompt");
  const btn = document.getElementById("copy-sample-prompt");
  if (area) area.value = SAMPLE_AI_PROMPT;
  if (!btn || !area) return;
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(area.value);
      btn.textContent = "Copied";
      setTimeout(() => {
        btn.textContent = "Copy sample prompt";
      }, 2000);
    } catch {
      area.select();
      btn.textContent = "Select text and copy manually";
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initSampleCopy);
} else {
  initSampleCopy();
}