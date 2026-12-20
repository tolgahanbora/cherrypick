# Distribution config

Single source for launch-facing URLs and versions. Update **`distribution.json`** when:

- MCP npm version changes
- Chrome Web Store listing is approved → set `chromeWebStore.listingUrl`
- Official demo video URL changes

Consumed by the homepage demo modal (`/js/demo-video.js`). HTML guides duplicate key links for static/no-JS readers; keep them in sync when editing this file.