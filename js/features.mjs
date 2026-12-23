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
  DESIGN_TOKENS_VERSION,
} from "/lib/design-tokens.mjs";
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