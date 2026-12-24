// Only fixed public routes and event names may leave the browser.
export const ORIGIN = "https://cherrypick.tolgahanbora.com";
export const ENDPOINT = "https://gateway.umami.is/api/send";
export const CONSENT_KEY = "cherrypick-analytics-consent-v1";
export const ROUTES = Object.freeze([
  "/", "/projects/", "/compare/", "/features/project-workspace/",
  "/tools/screenshot-annotator/", "/tools/visual-design-brief/",
  "/tools/ai-design-prompt/", "/tools/color-palette-extractor/",
  "/tools/design-token-extractor/", "/tools/visual-diff/",
  "/tools/screenshot-comparison/", "/tools/responsive-design-comparison/",
  "/guides/visual-references-for-cursor/", "/guides/mcp-setup/",
  "/guides/browser-extension/", "/guides/extension-privacy/",
  "/guides/connect-cherrypick-to-mcp/", "/guides/ai-design-review-with-cursor/",
]);
export const EXTENSION_CLICK_SOURCES = Object.freeze([
  "homepage", "extension_guide", "feature_page", "navigation", "footer",
]);
export const EVENTS = Object.freeze([
  "board_created", "pick_created", "exclusion_created", "exclusion_removed",
  "ignore_mode_enabled", "png_exported", "ai_prompt_copied",
  "backup_exported", "mcp_guide_viewed", "chrome_extension_install_click",
  "extension_guide_view", "extension_manual_install_click",
  "github_clicked", "github_star_click", "product_hunt_upvote_click",
  "demo_video_play_clicked",
]);

export function publicRoute(pathname) {
  if (typeof pathname !== "string") return null;
  const path = pathname.replace(/\/index\.html$/, "/");
  const normalized = path.endsWith("/") ? path : path + "/";
  return ROUTES.includes(normalized) ? normalized : null;
}

export function validConfig(config) {
  return config?.enabled === true &&
    config.provider === "umami-cloud" &&
    typeof config.websiteId === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(config.websiteId);
}

export function privacySignal(nav) {
  return nav?.globalPrivacyControl === true ||
    ["1", "yes"].includes(nav?.doNotTrack);
}

export function createPayload({
  config, origin, pathname, consent, navigator, name = null, installSource = null,
}) {
  const route = publicRoute(pathname);
  if (!validConfig(config) || origin !== ORIGIN || !route ||
      consent !== "granted" || privacySignal(navigator) ||
      (name !== null && !EVENTS.includes(name))) return null;
  if (
    (name === "chrome_extension_install_click" ||
      name === "extension_manual_install_click") &&
    !EXTENSION_CLICK_SOURCES.includes(installSource)
  ) {
    return null;
  }
  const payload = {
    website: config.websiteId,
    hostname: "cherrypick.tolgahanbora.com",
    url: route,
    referrer: "",
    ...(name === null ? {} : { name }),
  };
  if (name === "chrome_extension_install_click" ||
      name === "extension_manual_install_click") {
    payload.data = { source: installSource };
  }
  return { type: "event", payload };
}

export function sendPayload(payload, fetcher = globalThis.fetch) {
  if (!payload) return Promise.resolve(false);
  return Promise.resolve().then(() => fetcher(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
    keepalive: true,
  })).then(res => res.ok).catch(() => false);
}
