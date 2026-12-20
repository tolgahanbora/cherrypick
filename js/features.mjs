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
};

window.dispatchEvent(new Event("cherry-lib-ready"));