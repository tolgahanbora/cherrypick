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
export const EVENTS = Object.freeze([
  "board_created", "pick_created", "png_exported", "ai_prompt_copied",
  "backup_exported", "mcp_guide_viewed", "extension_install_clicked",
  "github_clicked", "demo_video_play_clicked",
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

export function createPayload({ config, origin, pathname, consent, navigator, name = null }) {
  const route = publicRoute(pathname);
  if (!validConfig(config) || origin !== ORIGIN || !route ||
      consent !== "granted" || privacySignal(navigator) ||
      (name !== null && !EVENTS.includes(name))) return null;
  return {
    type: "event",
    payload: {
      website: config.websiteId,
      hostname: "cherrypick.tolgahanbora.com",
      url: route,
      referrer: "",
      ...(name === null ? {} : { name }),
    },
  };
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
