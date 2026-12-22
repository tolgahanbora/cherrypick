# Distribution config

Single source for launch-facing URLs and versions. Update **`distribution.json`** when:

- MCP npm version changes
- Chrome Web Store listing URL or extension ID changes
- Product Hunt listing or badge image URL changes (`productHunt` block)
- Official demo video URL changes

**Chrome extension:** `chromeWebStore` and `extension` blocks. Keep **`lib/distribution.mjs`** in sync (validated by `tests/distribution-chrome.test.mjs`).

Consumed by the homepage demo modal (`/js/demo-video.js`) and analytics store-click detection (`/lib/distribution.mjs`). HTML guides and README duplicate store links for static/no-JS readers — keep them aligned when editing this file.