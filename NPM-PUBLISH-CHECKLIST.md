# npm publish checklist — cherrypick-mcp@1.0.0-beta.2

**Status (2026-12-21):** `cherrypick-mcp@1.0.0-beta.2` is **live on npm** and listed in the Official MCP Registry as `io.github.tolgahanbora/cherrypick`. Do not republish this version; bump semver before any new publish.

## Package identity

| Field | Value |
| --- | --- |
| Name | `cherrypick-mcp` |
| Version | `1.0.0-beta.1` |
| Bin | `cherrypick-mcp` → `dist/index.js` |
| Directory | `mcp-server/` |

## Registry availability

| Candidate | npm registry (2026-12-21) |
| --- | --- |
| `cherrypick-mcp` | **Published** @ `1.0.0-beta.1` |
| `cherrypick-mcp-server` | **404** |
| `@cherrypick/mcp-server` | **404** |

**Chosen:** `cherrypick-mcp` (unscoped, `npx -y cherrypick-mcp`).

## Pre-publish verification

```sh
cd mcp-server
npm ci
npm test          # 15 vitest tests
npm pack          # runs prepack → tsc
ls -la cherrypick-mcp-1.0.0-beta.1.tgz

# Isolated install
rm -rf /tmp/cp-mcp-publish-test && mkdir -p /tmp/cp-mcp-publish-test && cd /tmp/cp-mcp-publish-test
npm init -y
npm install /path/to/cherrypick/mcp-server/cherrypick-mcp-1.0.0-beta.1.tgz
export CHERRYPICK_BACKUP_DIR=/path/to/cherrypick/mcp-server/test/fixtures
npx cherrypick-mcp   # should start; stderr: Backup folder + stdio connected
# Ctrl+C

# Missing dir must fail fast:
env -u CHERRYPICK_BACKUP_DIR npx cherrypick-mcp   # exit 1, setup message on stderr
```

## Publish commands (when authorized)

```sh
cd mcp-server
npm login                    # npmjs.com account with publish rights to cherrypick-mcp
npm publish --access public  # unscoped; --access public is default for unscoped
```

For **beta** tag on npm:

```sh
npm publish --tag beta
```

Consumers: `npx -y cherrypick-mcp@beta` or pin `@1.0.0-beta.2`.

## Post-publish

- [ ] Verify `npm view cherrypick-mcp version`
- [x] Smoke `npx -y cherrypick-mcp@1.0.0-beta.2` with real `CHERRYPICK_BACKUP_DIR` (maintainer)
- [ ] Update website copy: remove “pending publish” where appropriate
- [ ] GitHub Release assets: attach `.tgz` (optional)

## sharp / native deps

- Published package includes `sharp` dependency; `npm install` runs sharp’s install script.
- Document [sharp install troubleshooting](https://sharp.pixelplumbing.com/install) in issues if users on Alpine ARM etc.

## Unresolved

- [ ] Confirm no trademark conflict with existing `cherrypick` npm package (unrelated utility, v2.0.0)
- [ ] npm 2FA / provenance (optional): `npm publish --provenance`