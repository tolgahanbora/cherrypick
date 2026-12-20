# Extension packaging (local / unpublished)

This folder is ready to load unpacked in Chrome or Edge. It is **not** configured for Chrome Web Store or Edge Add-ons submission in this repo.

## Zip for sharing

From the repository root:

```sh
cd extension
zip -r ../cherrypick-extension.zip . \
  -x "node_modules/*" -x "test/*" -x "scripts/*" -x "*.DS_Store"
```

Recipients load the unpacked folder or extract and use **Load unpacked**.

## Icons

If icons are missing, generate them:

```sh
cd extension
npm install pngjs
node scripts/write-icons.mjs
```