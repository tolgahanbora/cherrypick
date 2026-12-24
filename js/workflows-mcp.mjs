/**
 * Homepage #workflows MCP card — client tabs + distribution.json npx snippets.
 */
async function loadDistribution() {
  const res = await fetch("/config/distribution.json", { credentials: "same-origin" });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

function selectTab(root, id) {
  for (const btn of root.querySelectorAll('[role="tab"]')) {
    const on = btn.dataset.mcpTab === id;
    btn.setAttribute("aria-selected", on ? "true" : "false");
    btn.classList.toggle("is-active", on);
  }
  for (const panel of root.querySelectorAll('[role="tabpanel"]')) {
    panel.hidden = panel.dataset.mcpPanel !== id;
  }
}

function fillPanels(root, npx, ver) {
  const pkgArg = ver ? `cherrypick-mcp@${ver}` : "cherrypick-mcp";
  const cursor = root.querySelector('[data-mcp-panel="cursor"] pre');
  if (cursor) {
    cursor.textContent = `{
  "mcpServers": {
    "cherrypick": {
      "command": "npx",
      "args": ["-y", "${pkgArg}"],
      "env": {
        "CHERRYPICK_BACKUP_DIR": "/absolute/path/to/cherrypick-backups"
      }
    }
  }
}`;
  }
  const claude = root.querySelector('[data-mcp-panel="claude"] pre');
  if (claude) {
    claude.textContent = `export CHERRYPICK_BACKUP_DIR="$HOME/cherrypick-backups"
claude mcp add cherrypick -- ${npx}`;
  }
  const codex = root.querySelector('[data-mcp-panel="codex"] pre');
  if (codex) {
    codex.textContent = `[mcp_servers.cherrypick]
command = "npx"
args = ["-y", "${pkgArg}"]

[mcp_servers.cherrypick.env]
CHERRYPICK_BACKUP_DIR = "/absolute/path/to/cherrypick-backups"`;
  }
}

async function init() {
  const root = document.querySelector("[data-workflow-mcp-tabs]");
  if (!root) return;
  let npx = "npx -y cherrypick-mcp";
  let ver = "";
  try {
    const dist = await loadDistribution();
    npx = dist?.mcp?.npxCommand || npx;
    ver = dist?.mcp?.npmVersion || "";
    const npxEl = document.querySelector("[data-mcp-npx]");
    if (npxEl) npxEl.textContent = npx;
  } catch {}
  fillPanels(root, npx, ver);
  root.addEventListener("click", (e) => {
    const btn = e.target.closest('[role="tab"][data-mcp-tab]');
    if (!btn || !root.contains(btn)) return;
    selectTab(root, btn.dataset.mcpTab);
  });
  selectTab(root, "cursor");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => void init());
} else void init();