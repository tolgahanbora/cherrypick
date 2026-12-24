"use strict";

const CherryMcpSync = (() => {
  const BRIDGE_URL_KEY = "cherrypick-bridge-url";
  const SECRET_SESSION_KEY = "cherrypick-bridge-secret";
  const AUTO_PREFIX = "cherrypick-autosync-";
  let autoTimer = null;

  function $(id) {
    return document.getElementById(id);
  }

  const BADGE_LABELS = {
    disconnected: "Not connected",
    connected: "Connected",
    syncing: "Syncing…",
    synced: "Synced",
    error: "Error",
  };

  function setPanelState(state) {
    $("mcp-sync-panel")?.setAttribute("data-state", state);
    const badge = $("mcp-sync-badge");
    if (badge) {
      badge.textContent = BADGE_LABELS[state] || BADGE_LABELS.disconnected;
      badge.dataset.variant = state;
    }
  }

  function status(text) {
    const el = $("mcp-sync-status");
    if (el) el.textContent = text;
  }

  function formatSyncTime(iso) {
    if (!iso || iso === "—") return "—";
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return iso;
      return d.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      });
    } catch {
      return iso;
    }
  }

  function bridgeUrl() {
    return (
      $("mcp-bridge-url")?.value?.trim() ||
      localStorage.getItem(BRIDGE_URL_KEY) ||
      "http://127.0.0.1:9473"
    );
  }

  function getSecret() {
    return sessionStorage.getItem(SECRET_SESSION_KEY) || "";
  }

  function isLocalAppOrigin() {
    const h = location.hostname;
    return h === "localhost" || h === "127.0.0.1" || h === "[::1]";
  }

  /** HTTPS prod cannot reliably fetch http://127.0.0.1 (browser private-network rules). */
  function httpsToLoopbackLikelyBlocked() {
    return location.protocol === "https:" && !isLocalAppOrigin();
  }

  function bridgeUnreachableMessage() {
    if (httpsToLoopbackLikelyBlocked()) {
      return (
        "Cannot reach 127.0.0.1:9473 from this HTTPS page — use manual export on production, " +
        "or open http://127.0.0.1:4173 with local-bridge running."
      );
    }
    return (
      "Bridge unreachable. Start cherrypick-bridge (local-bridge npm start) or use manual export."
    );
  }

  function updateContextUI() {
    const blocked = httpsToLoopbackLikelyBlocked();
    const warn = $("mcp-sync-https-warning");
    const panel = $("mcp-sync-panel");
    if (warn) warn.hidden = !blocked;
    if (panel) {
      if (blocked) panel.setAttribute("data-https-prod", "");
      else panel.removeAttribute("data-https-prod");
    }
    if (blocked) {
      status(bridgeUnreachableMessage());
      setPanelState("disconnected");
    }
  }

  async function checkStatus() {
    updateContextUI();
    if (httpsToLoopbackLikelyBlocked()) return false;
    try {
      const res = await fetch(`${bridgeUrl()}/v1/status`, { method: "GET" });
      if (!res.ok) throw new Error("Bridge offline");
      status("Disconnected — enter pairing secret and connect.");
      return true;
    } catch {
      status(bridgeUnreachableMessage());
      return false;
    }
  }

  async function connect() {
    if (httpsToLoopbackLikelyBlocked()) {
      status(bridgeUnreachableMessage());
      return;
    }
    const secret = $("mcp-pairing-secret")?.value?.trim();
    if (!secret) {
      status("Paste the pairing secret from the terminal running cherrypick-bridge.");
      return;
    }
    sessionStorage.setItem(SECRET_SESSION_KEY, secret);
    try {
      localStorage.setItem(BRIDGE_URL_KEY, bridgeUrl());
    } catch {}
    const res = await fetch(`${bridgeUrl()}/v1/pair`, {
      method: "POST",
      headers: {
        Origin: window.location.origin,
        Authorization: `Bearer ${secret}`,
      },
    });
    if (!res.ok) {
      status("Pairing failed — check secret and that the page origin is allowed.");
      return;
    }
    status("Connected. Enable project sync and use Sync now when ready.");
    setPanelState("connected");
  }

  async function syncNow() {
    if (httpsToLoopbackLikelyBlocked()) {
      status(bridgeUnreachableMessage());
      setPanelState("error");
      return;
    }
    const secret = getSecret();
    if (!secret) {
      status("Connect first.");
      return;
    }
    const ws = await CherryStorage.getWorkspace();
    const allowed = $("mcp-sync-project-allow")?.checked;
    if (!allowed) {
      status("Enable sync for the selected project first.");
      return;
    }
    setPanelState("syncing");
    try {
      const snapshot = await CherryStorage.buildProjectSnapshot(ws.activeProjectId);
      const res = await fetch(`${bridgeUrl()}/v1/sync`, {
        method: "POST",
        headers: {
          Origin: window.location.origin,
          Authorization: `Bearer ${secret}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(snapshot),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        status(data.error || "Sync failed.");
        setPanelState("error");
        return;
      }
      const project = await CherryStorage.getProject(ws.activeProjectId);
      if (project) {
        project.syncMeta = {
          lastSyncedAt: Date.now(),
          lastSyncedRevision: project.revision,
        };
        await CherryStorage.saveProject(project);
      }
      status(`Synced at ${data.syncedAt || "now"} (revision ${data.revision}).`);
      const last = $("mcp-sync-last");
      if (last) {
        last.textContent = formatSyncTime(
          data.syncedAt || new Date().toISOString(),
        );
      }
      setPanelState("synced");
    } catch {
      status(bridgeUnreachableMessage());
      setPanelState("error");
    }
  }

  function disconnect() {
    sessionStorage.removeItem(SECRET_SESSION_KEY);
    setPanelState("disconnected");
    status("Disconnected. Pairing secret cleared from this tab.");
  }

  function wireAutoSync() {
    const wsPromise = CherryStorage.getWorkspace();
    void wsPromise.then((ws) => {
      const key = AUTO_PREFIX + ws.activeProjectId;
      const enabled = localStorage.getItem(key) === "1";
      const box = $("mcp-autosync");
      if (box) box.checked = enabled;
    });
    $("mcp-autosync")?.addEventListener("change", async (e) => {
      const ws = await CherryStorage.getWorkspace();
      const key = AUTO_PREFIX + ws.activeProjectId;
      if (e.target.checked) localStorage.setItem(key, "1");
      else localStorage.removeItem(key);
    });
  }

  function scheduleAutoSync() {
    clearTimeout(autoTimer);
    autoTimer = setTimeout(async () => {
      try {
        const ws = await CherryStorage.getWorkspace();
        if (localStorage.getItem(AUTO_PREFIX + ws.activeProjectId) !== "1") return;
        if (!$("mcp-sync-project-allow")?.checked) return;
        if (!getSecret()) return;
        await syncNow();
      } catch {}
    }, 4000);
  }

  function init() {
    const dialog = $("mcp-sync-dialog");
    const openDialog = () => {
      if (window.CherryModal?.open) window.CherryModal.open(dialog);
      else if (dialog?.showModal) dialog.showModal();
      void checkStatus();
    };
    const closeDialog = () => {
      if (window.CherryModal?.close) window.CherryModal.close(dialog);
      else if (dialog?.close) dialog.close();
    };
    $("mcp-sync-open")?.addEventListener("click", openDialog);
    $("mcp-sync-close")?.addEventListener("click", closeDialog);
    if (dialog && !window.CherryModal?.bind) {
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog) closeDialog();
      });
    } else if (dialog) window.CherryModal.bind(dialog);
    $("mcp-sync-connect")?.addEventListener("click", () => void connect());
    $("mcp-sync-disconnect")?.addEventListener("click", disconnect);
    $("mcp-sync-now")?.addEventListener("click", () => void syncNow());
    wireAutoSync();
    window.CherryMcpSync = {
      scheduleAutoSync,
      syncNow,
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else init();

  return { scheduleAutoSync, syncNow };
})();