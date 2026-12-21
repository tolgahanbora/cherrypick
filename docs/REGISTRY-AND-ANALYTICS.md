# MCP Registry and optional Umami Cloud analytics
## MCP package beta.2 (published)

Registry name: **`io.github.tolgahanbora/cherrypick`**.

- npm: [`cherrypick-mcp@1.0.0-beta.2`](https://www.npmjs.com/package/cherrypick-mcp/v/1.0.0-beta.2)
- Registry entry (latest): https://registry.modelcontextprotocol.io/v0.1/servers/io.github.tolgahanbora%2Fcherrypick/versions/latest
- Registry portal: https://registry.modelcontextprotocol.io/

The npm package and registry metadata live in `mcp-server/`. The web app and
Chrome extension stay at **1.0.0-beta.1**. Active install commands in the repo pin
`cherrypick-mcp@1.0.0-beta.2` (see `config/distribution.json`).

Do not republish this version without a new semver bump. Official publishing
instructions: https://modelcontextprotocol.io/registry/quickstart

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

Checked-in `config/analytics.json` has `enabled: true` and a Website ID for
production; events still require **explicit user consent** (and respect GPC/DNT)
before any network request is sent.
