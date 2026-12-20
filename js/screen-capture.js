"use strict";

window.CherryScreenCapture = (() => {
  let activeStream = null;

  function stopStream() {
    if (!activeStream) return;
    for (const track of activeStream.getTracks()) track.stop();
    activeStream = null;
  }

  function isSupported() {
    return !!(
      typeof navigator !== "undefined" &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getDisplayMedia === "function"
    );
  }

  /**
   * @returns {Promise<{ stream: MediaStream, video: HTMLVideoElement }>}
   */
  async function startPreview() {
    stopStream();
    if (!isSupported()) throw new Error("unsupported");
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: { displaySurface: "browser" },
      audio: false,
    });
    activeStream = stream;
    const video = document.createElement("video");
    video.setAttribute("playsinline", "");
    video.muted = true;
    video.srcObject = stream;
    await video.play();
    return { stream, video };
  }

  async function grabFrame(video) {
    const w = video.videoWidth;
    const h = video.videoHeight;
    if (!w || !h) throw new Error("no-frame");
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, w, h);
    const blob = await new Promise((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("encode-failed"))),
        "image/png",
      ),
    );
    return { blob, width: w, height: h };
  }

  return {
    isSupported,
    startPreview,
    grabFrame,
    stopStream,
  };
})();