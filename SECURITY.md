# Security policy

## Supported versions

| Version | Supported |
| --- | --- |
| 1.0.x (main) | Yes |

## Reporting a vulnerability

Email **tolgahanbora@outlook.com** with:

- Description and impact
- Steps to reproduce
- Affected area (web app, extension, MCP, local bridge)

Please do not open public issues for undisclosed security problems.

## Scope

- **Web app:** local-first; no server-side storage in the open-source deployment.
- **MCP server:** read-only filesystem access within `CHERRYPICK_BACKUP_DIR`.
- **Local bridge:** loopback HTTP only; pairing secret required for sync.
- **Extension:** user-initiated capture; localhost bridge to the app.

We appreciate responsible disclosure.