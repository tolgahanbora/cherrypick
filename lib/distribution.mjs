// Keep in sync with config/distribution.json (chromeWebStore + extension).
export const CHROME_EXTENSION_ID = "ngjfjfeeigljikffpkfglpfndknmhfni";
export const CHROME_WEB_STORE_LISTING_URL =
  "https://chromewebstore.google.com/detail/ngjfjfeeigljikffpkfglpfndknmhfni";
export const EXTENSION_DISPLAY_NAME = "Cherrypick — Visual Reference Capture";
export const GITHUB_RELEASES_URL =
  "https://github.com/tolgahanbora/cherrypick/releases";
export const GITHUB_REPOSITORY_URL =
  "https://github.com/tolgahanbora/cherrypick";

/** @param {string} href */
export function isChromeWebStoreListingUrl(href) {
  try {
    const url = new URL(href);
    return (
      url.origin === "https://chromewebstore.google.com" &&
      url.pathname.includes(CHROME_EXTENSION_ID)
    );
  } catch {
    return false;
  }
}