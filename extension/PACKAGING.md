# Extension packaging (local / unpublished)

Cherrypick Capture is **published on the Chrome Web Store** (see `config/distribution.json`). This folder supports developer unpack installs and release zips.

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