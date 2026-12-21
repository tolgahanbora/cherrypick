# MCP Registry and optional Umami Cloud analytics
## MCP package beta.2
Registry name: `io.github.tolgahanbora/cherrypick`.
The npm package and registry metadata live in `mcp-server/`. The existing web
app release and extension are unchanged. The live installation commands continue
to pin beta.1 until beta.2 is confirmed published.

From the repo root, after review:
```sh
cd mcp-server
npm ci
npm run build
npm test
npm pack --dry-run
npm view cherrypick-mcp versions --json
npm whoami
npm publish --access public --tag beta
npm view cherrypick-mcp@1.0.0-beta.2 mcpName version
brew install mcp-publisher
mcp-publisher validate
mcp-publisher login github
mcp-publisher publish
curl 'https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.tolgahanbora/cherrypick'
```
If the version already exists, do not overwrite it; choose a new version and update
the manifest, lockfile, runtime version and tests. Complete GitHub device login
and npm verification yourself. After publication is verified, update
`config/distribution.json` (MCP fields only), the homepage, MCP setup guide and root
README version pins; deploy only then. Do not claim listing success before it is visible.
Official instructions: https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/quickstart.mdx

## Umami Cloud — no server required
1. Sign in to Umami Cloud, open Websites → Add website.
2. Name: Cherrypick; Domain: cherrypick.tolgahanbora.com.
3. Copy the public Website ID from the tracking code. Do NOT supply an API key.
4. In `config/analytics.json`, set websiteId and enabled=true.
5. Deploy with the preferences UI. Test with a consenting reviewer: check Network,
   verify event counts in Umami, and turn analytics off to verify no further requests.
   Check Cloud provider retention/privacy configuration before enabling.

Uses the documented Cloud send endpoint (https://docs.umami.is/docs/api/sending-stats)
directly, not an external tracker script. No analytics cookies, stored visitor ID,
automatic click/session tracking, referrer, full URLs, query strings, hash, screenshot,
note, prompt, filenames, backup data, or source URL is sent by this integration.
The transport exposes standard network metadata (e.g. IP and browser headers)
to Umami; do not describe this as guaranteed anonymous traffic.
Only an opt-in preference is stored in localStorage, not an analytics ID.
A recognized GPC/DNT signal overrides the preference; disabling it stops future
requests, not deletion of previous events. No telemetry on extension, MCP, bridge,
local dev or unrecognized pages. No events are queued pre-consent.

Metrics: page views of allowlisted routes; personal board creation, pick creation,
PNG export, AI prompt copy, backup export, MCP guide views, GitHub clicks,
Chrome store link clicks if available, and demo play clicks (not playback completion).
These represent opt-in observations, not all users or actual extension installs.
Failed network requests are ignored to keep the editor functional.

The default checked-in config remains disabled; production enablement and real
Umami ingestion require a Website ID and live verification.
