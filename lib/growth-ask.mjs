export const EXPORT_FLAG_KEY = "cherrypick-growth-export-v1";
export const ASK_DISMISS_KEY = "cherrypick-growth-ask-dismiss-v1";
export const ASK_LAST_SHOWN_KEY = "cherrypick-growth-ask-last-shown-v1";
export const ASK_COMPLETED_KEY = "cherrypick-growth-ask-completed-v1";
export const ASK_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;
export const ASK_MAX_DISMISS = 2;

/**
 * @param {{
 *   now?: number;
 *   completed?: boolean;
 *   dismissCount?: number;
 *   lastShownAt?: number | null;
 *   exportJustSucceeded?: boolean;
 * }} input
 */
export function shouldShowGrowthAsk(input = {}) {
  const now = input.now ?? Date.now();
  if (!input.exportJustSucceeded) return false;
  if (input.completed) return false;
  const dismiss = input.dismissCount ?? 0;
  if (dismiss >= ASK_MAX_DISMISS) return false;
  const last = input.lastShownAt;
  if (typeof last === "number" && now - last < ASK_COOLDOWN_MS) return false;
  return true;
}