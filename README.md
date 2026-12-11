# 🍒 Cherrypick

Pick the header from A, the pricing from B, and the colours from C. Draw a box around each reference, tell your teammate or coding agent what to keep, and copy a single annotated PNG.

![Example reference board](docs/example-board.png)

## Open the app

Double-click **index.html** in the project folder. For clipboard support in browsers that restrict local files, start a local server from this directory:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open http://localhost:4173. The site uses plain HTML, CSS and JavaScript, with no build step, accounts or API keys. It can also be served from any static host.

## Create a board

1. Start with the three original demo layouts or add PNG, JPEG and WebP images using the picker, drag and drop or paste.
2. Choose a source and drag a rectangle over the region you want. Keyboard users can select **Pick by coordinates** and enter percentages.
3. Edit each note, remove any unwanted picks, then choose **Copy board** or **Download PNG**. Use **Clear example picks** to export only your own references.

Images stay in the current browser tab. Refreshing resets the workspace. Clipboard permission depends on the browser. PNG download also works offline.

MIT licensed.
