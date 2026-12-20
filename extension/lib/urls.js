/** @returns {boolean} */
export function isRestrictedPageUrl(url) {
  if (!url) return true;
  try {
    const u = new URL(url);
    const p = u.protocol;
    if (p === "chrome:" || p === "chrome-extension:" || p === "edge:" || p === "about:")
      return true;
    if (u.hostname === "chrome.google.com" && u.pathname.startsWith("/webstore"))
      return true;
    return false;
  } catch {
    return true;
  }
}

/** Strip query and fragment for privacy in source labels. */
export function stripUrlQueryHash(url) {
  try {
    const u = new URL(url);
    u.search = "";
    u.hash = "";
    return u.href;
  } catch {
    return "";
  }
}

export function defaultCherrypickBase() {
  return "https://cherrypick.tolgahanbora.com/";
}

/** @param {string} url */
export function isCherrypickAppUrl(url, baseUrl = defaultCherrypickBase()) {
  if (!url) return false;
  try {
    const page = new URL(url);
    const base = new URL(baseUrl);
    if (page.origin !== base.origin) return false;
    const path = page.pathname.replace(/\/$/, "") || "/";
    return path === "/" || path.endsWith("/index.html");
  } catch {
    return false;
  }
}

export function sanitizeSourceTitle(title, fallback = "Web capture") {
  const t = (title || fallback).replace(/\s+/g, " ").trim();
  return t.slice(0, 120) || fallback;
}

export function captureFilename(title) {
  const safe = sanitizeSourceTitle(title)
    .replace(/[^\w.\- ]+/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
  return (safe || "web-capture") + ".png";
}