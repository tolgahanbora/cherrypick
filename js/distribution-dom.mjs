/**
 * Hydrate DOM placeholders from /config/distribution.json (MCP version, npx, npm links).
 */
async function loadDistribution() {
  const res = await fetch("/config/distribution.json", { credentials: "same-origin" });
  if (!res.ok) throw new Error(`distribution.json ${res.status}`);
  return res.json();
}

function applyMcp(dist) {
  const mcp = dist?.mcp;
  if (!mcp) return;
  const pkg = mcp.npmPackage || "cherrypick-mcp";
  const ver = mcp.npmVersion || "";
  const npx =
    mcp.npxCommand || (ver ? `npx -y ${pkg}@${ver}` : `npx -y ${pkg}`);
  const npmHref =
    ver && mcp.npmUrl
      ? `${mcp.npmUrl.replace(/\/$/, "")}/v/${ver}`
      : mcp.npmUrl;
  const label = ver ? `${pkg}@${ver}` : pkg;

  for (const el of document.querySelectorAll("[data-mcp-npx]")) {
    el.textContent = npx;
  }
  for (const el of document.querySelectorAll("[data-mcp-version-label]")) {
    el.textContent = label;
  }
  for (const el of document.querySelectorAll("[data-mcp-npm-href]")) {
    if (npmHref) el.setAttribute("href", npmHref);
    const code = el.querySelector("code");
    if (code) code.textContent = label;
  }
  for (const el of document.querySelectorAll("[data-mcp-npx-template]")) {
    const tpl = el.getAttribute("data-mcp-npx-template") || "";
    el.textContent = tpl.replaceAll("{{NPX}}", npx).replaceAll("{{VERSION}}", ver);
  }
}

function init() {
  loadDistribution()
    .then(applyMcp)
    .catch(() => {});
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else init();