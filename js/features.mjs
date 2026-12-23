import {
  normalizeAnnotationLayer,
  drawAnnotations,
  annotationDescriptions,
  ANNOTATION_LAYER_VERSION,
} from "/lib/annotations.mjs";
import {
  extractDesignTokensFromSource,
  tokensToCssVars,
  tokensToTailwind,
  tokensToJson,
  designTokensBriefMarkdown,
  DESIGN_TOKENS_VERSION,
} from "/lib/design-tokens.mjs";
import {
  pickInstructionBriefLines,
  pickBriefTitle,
} from "/lib/pick-brief.mjs";
import {
  extractColorsFromImageData,
  sampleImageDataToCanvas,
} from "/lib/color-quantize.mjs";
import {
  normalizeExclusions,
  exclusionsForSource,
  exclusionBriefLines,
  sourceHasExclusions,
  MAX_EXCLUSIONS_PER_SOURCE,
  MAX_EXCLUSIONS_TOTAL,
} from "/lib/exclusions.mjs";

window.CherryLib = {
  ANNOTATION_LAYER_VERSION,
  DESIGN_TOKENS_VERSION,
  normalizeAnnotationLayer,
  drawAnnotations,
  annotationDescriptions,
  extractDesignTokensFromSource,
  tokensToCssVars,
  tokensToTailwind,
  tokensToJson,
  designTokensBriefMarkdown,
  pickInstructionBriefLines,
  pickBriefTitle,
  extractColorsFromImageData,
  sampleImageDataToCanvas,
  normalizeExclusions,
  exclusionsForSource,
  exclusionBriefLines,
  sourceHasExclusions,
  MAX_EXCLUSIONS_PER_SOURCE,
  MAX_EXCLUSIONS_TOTAL,
};

window.dispatchEvent(new Event("cherry-lib-ready"));