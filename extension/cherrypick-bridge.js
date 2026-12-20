(() => {
  const EXTENSION_SOURCE = "cherrypick-extension";

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (sender.id !== chrome.runtime.id) return;

    if (message.type === "CHERRYPICK_PING") {
      const ready =
        document.body &&
        !document.body.classList.contains("booting") &&
        typeof document.querySelector === "function";
      sendResponse({ ready: !!ready });
      return;
    }

    if (message.type !== "CHERRYPICK_IMPORT_REQUEST") return;

    const requestId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : String(Date.now());

    const onResult = (event) => {
      if (event.detail?.requestId !== requestId) return;
      document.removeEventListener(
        "cherrypick-extension-import-result",
        onResult,
      );
      sendResponse(event.detail);
    };

    document.addEventListener("cherrypick-extension-import-result", onResult);

    document.dispatchEvent(
      new CustomEvent("cherrypick-extension-import", {
        detail: {
          requestId,
          payload: message.payload,
          source: EXTENSION_SOURCE,
        },
      }),
    );

    return true;
  });
})();