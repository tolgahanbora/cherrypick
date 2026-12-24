import {
  GITHUB_REPOSITORY_URL,
} from "/lib/distribution.mjs";
import {
  STAR_CACHE_KEY,
  shouldShowStarCount,
  readCachedStars,
  parseStarCache,
  parseGithubStarsResponse,
} from "/lib/github-stars.mjs";

const REPO_PATH = new URL(GITHUB_REPOSITORY_URL).pathname.replace(/^\//, "");

async function loadDistribution() {
  try {
    const res = await fetch("/config/distribution.json", { credentials: "same-origin" });
    if (res.ok) return await res.json();
  } catch {}
  return null;
}

function readCache() {
  try {
    return parseStarCache(localStorage.getItem(STAR_CACHE_KEY));
  } catch {
    return null;
  }
}

function writeCache(count) {
  try {
    localStorage.setItem(
      STAR_CACHE_KEY,
      JSON.stringify({ count, fetchedAt: Date.now() }),
    );
  } catch {}
}

function applyStarCount(count) {
  const show = shouldShowStarCount(count);
  document.querySelectorAll("[data-github-star-count]").forEach((el) => {
    if (show) {
      el.textContent = formatCount(count);
      el.hidden = false;
      el.removeAttribute("aria-hidden");
    } else {
      el.hidden = true;
      el.setAttribute("aria-hidden", "true");
      el.textContent = "";
    }
  });
}

function formatCount(n) {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

async function refreshStarCount() {
  const cached = readCache();
  const fresh = readCachedStars(cached);
  if (fresh != null) {
    applyStarCount(fresh);
    return;
  }
  if (cached?.count != null && shouldShowStarCount(cached.count)) {
    applyStarCount(cached.count);
  }
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO_PATH}`, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      headers: { Accept: "application/vnd.github+json" },
    });
    const count = await parseGithubStarsResponse(res);
    if (count != null) {
      writeCache(count);
      applyStarCount(count);
    }
  } catch {}
}

function trackGrowthClick(name) {
  void window.CherryAnalytics?.track(name);
}

function bindGrowthLinks(dist) {
  const phUrl = dist?.productHunt?.listingUrl;
  const chromeUrl = dist?.chromeWebStore?.listingUrl;
  document.querySelectorAll("[data-growth-link]").forEach((link) => {
    const kind = link.getAttribute("data-growth-link");
    if (kind === "product-hunt" && phUrl) link.setAttribute("href", phUrl);
    if (kind === "chrome-extension" && chromeUrl) link.setAttribute("href", chromeUrl);
    link.addEventListener("click", () => {
      if (kind === "github-star") trackGrowthClick("github_star_click");
      if (kind === "product-hunt") trackGrowthClick("product_hunt_upvote_click");
    });
  });
}

async function initGrowthChrome() {
  bindGrowthLinks(await loadDistribution());
  void refreshStarCount();
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => void initGrowthChrome());
  } else {
    void initGrowthChrome();
  }
}

export { refreshStarCount };