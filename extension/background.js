import {
  cropBitmap,
  isValidCssSelection,
  selectionToDeviceRect,
} from "./lib/crop.js";
import { getCherrypickBaseUrl, getLastStatus, setLastStatus } from "./lib/storage.js";
import {
  captureFilename,
  isCherrypickAppUrl,
  isRestrictedPageUrl,
  sanitizeSourceTitle,
  stripUrlQueryHash,
} from "./lib/urls.js";

async function captureTabPng(tabId, windowId) {
  const dataUrl = await chrome.tabs.captureVisibleTab(windowId, {
    format: "png",
  });
  return dataUrl;
}

async function dataUrlToBitmap(dataUrl) {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return createImageBitmap(blob);
}

export async function cropCapture(dataUrl, selection) {
  const bitmap = await dataUrlToBitmap(dataUrl);
  const imageSize = { width: bitmap.width, height: bitmap.height };
  const deviceRect = selectionToDeviceRect(
    selection.rect,
    selection.viewport,
    imageSize,
  );
  return cropBitmap(bitmap, deviceRect);
}

async function injectSelector(tabId) {
  await chrome.scripting.insertCSS({
    target: { tabId },
    files: ["capture/selector.css"],
  });
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ["capture/selector.js"],
  });
}

function waitTabComplete(tabId, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(onUpdate);
      reject(new Error("Cherrypick did not finish loading."));
    }, timeoutMs);
    function onUpdate(id, info) {
      if (id !== tabId || info.status !== "complete") return;
      clearTimeout(timer);
      chrome.tabs.onUpdated.removeListener(onUpdate);
      resolve();
    }
    chrome.tabs.onUpdated.addListener(onUpdate);
  });
}

async function waitCherrypickReady(tabId) {
  for (let i = 0; i < 40; i++) {
    try {
      const pong = await chrome.tabs.sendMessage(tabId, { type: "CHERRYPICK_PING" });
      if (pong?.ready) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Cherrypick app is not ready on that tab.");
}

async function sendImport(tabId, payload) {
  return chrome.tabs.sendMessage(tabId, {
    type: "CHERRYPICK_IMPORT_REQUEST",
    payload,
  });
}

export async function transferCapture(payload, baseUrl) {
  const tabs = await chrome.tabs.query({});
  const matches = tabs.filter(
    (t) => t.id != null && t.url && isCherrypickAppUrl(t.url, baseUrl),
  );
  let target = matches.find((t) => t.active) || matches[0];
  if (!target?.id) {
    const created = await chrome.tabs.create({ url: baseUrl, active: true });
    await waitTabComplete(created.id);
    await waitCherrypickReady(created.id);
    return sendImport(created.id, payload);
  }
  await waitCherrypickReady(target.id);
  return sendImport(target.id, payload);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const run = async () => {
    if (message.type === "START_REGION_CAPTURE") {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (!tab?.id) throw new Error("No active tab.");
      if (isRestrictedPageUrl(tab.url)) {
        throw new Error(
          "This page cannot be captured (browser or store page). Open a normal website and try again.",
        );
      }
      await injectSelector(tab.id);
      await setLastStatus("Select a region on the page…");
      return { ok: true };
    }

    if (message.type === "REGION_CAPTURE_CONFIRM") {
      const tabId = sender.tab?.id;
      const windowId = sender.tab?.windowId;
      if (tabId == null || windowId == null) throw new Error("Missing tab.");
      if (!isValidCssSelection(message.selection?.rect))
        throw new Error("Selection is too small. Drag a larger rectangle.");
      const dataUrl = await captureTabPng(tabId, windowId);
      const cropped = await cropCapture(dataUrl, message.selection);
      const title = sanitizeSourceTitle(message.pageTitle);
      const payload = {
        pngBase64: cropped.pngBase64,
        filename: captureFilename(title),
        title,
        note: (message.note || "").slice(0, 1000),
        pageUrl: stripUrlQueryHash(message.pageUrl || ""),
      };
      const baseUrl = await getCherrypickBaseUrl();
      try {
        const result = await transferCapture(payload, baseUrl);
        if (result?.ok) {
          await setLastStatus(`Added to Cherrypick — ${title}`);
          return { ok: true, transferred: true };
        }
        if (result?.cancelled) {
          await setLastStatus("Import cancelled in Cherrypick.");
          return { ok: false, cancelled: true, payload };
        }
        throw new Error(result?.error || "Cherrypick could not import the capture.");
      } catch (err) {
        await chrome.storage.session.set({ pendingDownload: payload });
        await setLastStatus(
          (err?.message || "Transfer failed.") +
            " Re-open the extension to download the PNG.",
        );
        return {
          ok: false,
          transferError: err?.message || "Transfer failed.",
          payload,
        };
      }
    }

    if (message.type === "REGION_CAPTURE_CANCELLED") {
      await setLastStatus("Capture cancelled.");
      return { ok: true };
    }

    if (message.type === "GET_STATUS") {
      return { status: await getLastStatus() };
    }

    if (message.type === "OPEN_CHERRYPICK") {
      const baseUrl = await getCherrypickBaseUrl();
      await chrome.tabs.create({ url: baseUrl, active: true });
      return { ok: true };
    }

    if (message.type === "DOWNLOAD_PAYLOAD") {
      const { pngBase64, filename } = message;
      const url = `data:image/png;base64,${pngBase64}`;
      return { ok: true, dataUrl: url, filename: filename || "cherrypick-capture.png" };
    }

    throw new Error("Unknown message.");
  };

  run()
    .then(sendResponse)
    .catch((err) => sendResponse({ ok: false, error: err?.message || String(err) }));
  return true;
});