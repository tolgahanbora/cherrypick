const $ = (id) => document.getElementById(id);

async function refreshStatus() {
  const res = await chrome.runtime.sendMessage({ type: "GET_STATUS" });
  $("status").textContent = res?.status || "Ready.";
  const data = await chrome.storage.session.get("pendingDownload");
  const payload = data.pendingDownload;
  if (payload?.pngBase64) {
    $("download").href = `data:image/png;base64,${payload.pngBase64}`;
    $("download").download = payload.filename || "cherrypick-capture.png";
    $("download").hidden = false;
    $("error").textContent =
      "Last transfer did not reach Cherrypick. Download the PNG or try again.";
    $("error").hidden = false;
  }
}

$("capture").addEventListener("click", async () => {
  $("error").hidden = true;
  $("download").hidden = true;
  const res = await chrome.runtime.sendMessage({ type: "START_REGION_CAPTURE" });
  if (!res?.ok) {
    $("error").textContent = res?.error || "Could not start capture.";
    $("error").hidden = false;
    return;
  }
  window.close();
});

$("open-app").addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "OPEN_CHERRYPICK" });
  window.close();
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "CAPTURE_OFFER_DOWNLOAD" && msg.payload) {
    $("download").href = `data:image/png;base64,${msg.payload.pngBase64}`;
    $("download").download = msg.payload.filename || "cherrypick-capture.png";
    $("download").hidden = false;
    $("error").textContent =
      msg.transferError || "Could not reach Cherrypick. Download the PNG instead.";
    $("error").hidden = false;
  }
});

refreshStatus();