export const STAR_COUNT_MIN = 50;
export const STAR_CACHE_KEY = "cherrypick-github-star-count-v1";
export const STAR_CACHE_MS = 6 * 60 * 60 * 1000;

/**
 * @param {number | null | undefined} count
 * @returns {boolean}
 */
export function shouldShowStarCount(count) {
  return typeof count === "number" && Number.isFinite(count) && count >= STAR_COUNT_MIN;
}

/**
 * @param {{ count: number, fetchedAt: number } | null} cached
 * @param {number} now
 */
export function readCachedStars(cached, now = Date.now()) {
  if (!cached || typeof cached.count !== "number" || typeof cached.fetchedAt !== "number") {
    return null;
  }
  if (now - cached.fetchedAt > STAR_CACHE_MS) return null;
  return cached.count;
}

/**
 * @param {unknown} raw
 * @returns {{ count: number, fetchedAt: number } | null}
 */
export function parseStarCache(raw) {
  try {
    const data = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (typeof data?.count !== "number" || typeof data?.fetchedAt !== "number") return null;
    return { count: data.count, fetchedAt: data.fetchedAt };
  } catch {
    return null;
  }
}

/**
 * @param {Response} res
 * @returns {Promise<number | null>}
 */
export async function parseGithubStarsResponse(res) {
  if (!res.ok) return null;
  const data = await res.json();
  const count = data?.stargazers_count;
  return typeof count === "number" ? count : null;
}