# Local development and testing

## Run the web app

```sh
git clone https://github.com/tolgahanbora/cherrypick.git
cd cherrypick
python3 -m http.server 4173 --bind 127.0.0.1
```

Open **http://localhost:4173**. Use HTTP, not `file://`, so absolute assets and nested routes resolve correctly.

## Test commands

```sh
node --test tests/*.test.mjs
cd mcp-server && npm ci && npm run build && npm test
cd local-bridge && npm test
cd extension && node --test test/*.test.js
node scripts/validate-routes.mjs
npx playwright test --project=chromium
```

See [CONTRIBUTING.md](../CONTRIBUTING.md).

## MCP server from source

```sh
cd mcp-server
npm ci && npm run build
export CHERRYPICK_BACKUP_DIR="$HOME/cherrypick-backups"
node dist/cli.js
```

## Extension (unpacked)

```sh
node extension/scripts/build-release-zip.mjs
# Chrome → Developer mode → Load unpacked → extension folder
```

See [extension/PACKAGING.md](../extension/PACKAGING.md).

## Optional local bridge

```sh
export CHERRYPICK_SNAPSHOT_DIR=~/cherrypick-backups
cd local-bridge && npm start
```

Pair from **Local MCP sync** in the web app. One-way, opt-in, experimental — manual export remains the reliable path.

## Regenerate README visuals

```sh
python3 -m http.server 4173 --bind 127.0.0.1 &
npx playwright screenshot http://127.0.0.1:4173/ docs/assets/readme/product-preview-source.png --viewport-size=1400,1000 --wait-for-timeout=4000
node scripts/generate-readme-assets.mjs
node scripts/render-readme-preview.mjs
```

## Site routes

Production URLs are listed in [sitemap.xml](../sitemap.xml). Post-deploy: smoke-test the editor, MCP guide links, and `robots.txt` / `sitemap.xml` on the live host.