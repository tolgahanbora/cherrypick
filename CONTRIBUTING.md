# Contributing to Cherrypick

Thank you for helping improve Cherrypick.

## Development setup

```sh
git clone https://github.com/tolgahanbora/cherrypick.git
cd cherrypick
python3 -m http.server 4173
```

Open `http://127.0.0.1:4173/`.

### Tests

```sh
node --test tests/*.test.mjs
node --test extension/test/*.test.js
cd local-bridge && npm test
cd mcp-server && npm ci && npm run build && npm test
node scripts/validate-routes.mjs
```

## Pull requests

- Keep changes focused; avoid drive-by refactors.
- Update tests when fixing bugs.
- Do not commit user data, `.cherrypick` backups with private screenshots, or secrets.
- Match existing vanilla JS / CSS style unless discussed.

## Reporting issues

Use the bug report template. Include browser, steps, and whether data loss occurred.

## Security

See [SECURITY.md](SECURITY.md) for vulnerability reports.