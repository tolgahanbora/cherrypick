import {
  CONSENT_KEY, ORIGIN, validConfig, privacySignal, publicRoute, createPayload, sendPayload,
} from "/lib/analytics.mjs";

let config = null;
let viewed = false;
let blockedInTab = false;
let syncPreference = () => {};
function readConsent() {
  if (blockedInTab) return "denied";
  try { return localStorage.getItem(CONSENT_KEY); } catch { return null; }
}
function saveConsent(value) {
  try {
    localStorage.setItem(CONSENT_KEY, value);
    return localStorage.getItem(CONSENT_KEY) === value;
  }
  catch { return false; }
}
function track(name = null) {
  return sendPayload(createPayload({
    config, name, origin: location.origin, pathname: location.pathname,
    consent: readConsent(), navigator,
  }));
}
function recordPage() {
  if (viewed || readConsent() !== "granted" || privacySignal(navigator)) return;
  viewed = true;
  void track();
  if (publicRoute(location.pathname) === "/guides/mcp-setup/" ||
      publicRoute(location.pathname) === "/guides/connect-cherrypick-to-mcp/")
    void track("mcp_guide_viewed");
}
// Nothing is queued before opt-in. Only statically allowed names are accepted.
window.CherryAnalytics = Object.freeze({ track });
function addPreferences() {
  const footer = document.querySelector("footer.site-meta") || document.querySelector("main");
  if (!footer) return;
  const section = document.createElement("section");
  section.className = "analytics-preferences";
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = "Analytics preferences";
  const text = document.createElement("p");
  text.textContent = "Optional Umami Cloud analytics counts public page views and fixed feature events. Screenshots, notes, prompts, source URLs and file names are never included. Umami receives standard network metadata such as IP address and browser headers. You can turn this off at any time.";
  const label = document.createElement("label");
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  label.append(checkbox, " Share optional usage analytics");
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  syncPreference = () => {
    const available = validConfig(config) && location.origin === ORIGIN && !privacySignal(navigator);
    checkbox.disabled = !available;
    checkbox.checked = available && readConsent() === "granted";
    status.textContent = privacySignal(navigator) ? "Disabled by your browser privacy preference."
      : !available ? "Analytics is not enabled on this site."
      : checkbox.checked ? "Analytics enabled." : "Analytics disabled.";
  };
  checkbox.addEventListener("change", () => {
    const granted = checkbox.checked;
    blockedInTab = true; // Fail closed even if preference storage is unavailable.
    if (!saveConsent(granted ? "granted" : "denied")) {
      checkbox.checked = false;
      status.textContent = "Could not save your choice. Analytics is off in this tab; check browser storage before reloading.";
      return;
    }
    blockedInTab = !granted;
    syncPreference();
    if (granted) recordPage();
  });
  details.append(summary, text, label, status);
  section.append(details);
  footer.append(section);
  syncPreference();
}
async function init() {
  try {
    const res = await fetch("/config/analytics.json", { credentials: "same-origin" });
    if (res.ok) config = await res.json();
  } catch {}
  addPreferences();
  recordPage();
}
window.addEventListener("storage", event => {
  if (event.key === CONSENT_KEY || event.key === null) {
    syncPreference();
    recordPage();
  }
});
document.addEventListener("click", event => {
  const link = event.target.closest?.("a[href]");
  if (!link) return;
  let url;
  try { url = new URL(link.href); } catch { return; }
  if (url.origin === "https://github.com" &&
      (url.pathname === "/tolgahanbora/cherrypick" ||
       url.pathname.startsWith("/tolgahanbora/cherrypick/")))
    void track("github_clicked");
  if (url.origin === "https://chromewebstore.google.com" && url.pathname.startsWith("/detail/"))
    void track("extension_install_clicked");
});
void init();
