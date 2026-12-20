import { defaultCherrypickBase } from "./urls.js";

const KEYS = {
  baseUrl: "cherrypickBaseUrl",
  lastStatus: "lastCaptureStatus",
};

export async function getCherrypickBaseUrl() {
  const data = await chrome.storage.sync.get(KEYS.baseUrl);
  return (data[KEYS.baseUrl] || defaultCherrypickBase()).trim();
}

export async function setLastStatus(text) {
  await chrome.storage.session.set({ [KEYS.lastStatus]: text });
}

export async function getLastStatus() {
  const data = await chrome.storage.session.get(KEYS.lastStatus);
  return data[KEYS.lastStatus] || "Ready.";
}