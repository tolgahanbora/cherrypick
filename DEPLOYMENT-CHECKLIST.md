# Cherrypick production checklist

Use after deploying static files to `https://cherrypick.tolgahanbora.com/`.

## URLs

- [ ] `/` — editor loads, onboarding optional
- [ ] `/tools/screenshot-annotator/`
- [ ] `/tools/visual-design-brief/`
- [ ] `/tools/ai-design-prompt/`
- [ ] `/guides/visual-references-for-cursor/`
- [ ] `/guides/mcp-setup/`
- [ ] `/robots.txt`
- [ ] `/sitemap.xml`
- [ ] Unknown path returns `404.html` (host-dependent)

## SEO

- [ ] Each page has a unique title and meta description
- [ ] Canonical URLs use trailing slash on nested routes; homepage `https://cherrypick.tolgahanbora.com/`
- [ ] Tool/guide pages render main text with JavaScript disabled
- [ ] Submit sitemap in Google Search Console

## Product regression

- [ ] Image import, clipboard paste, region selection, undo, reorder
- [ ] Backup import/export, PNG export, Copy AI prompt
- [ ] IndexedDB persistence, onboarding tour
- [ ] MCP server tests (`cd mcp-server && npm test`)
- [ ] Extension bridge unchanged (optional manual check)