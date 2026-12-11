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

1. Explore the three demo layouts and example picks, or choose **Start my board** and add PNG, JPEG and WebP images with the picker, drag and drop or paste. Your first import starts a personal board and replaces the demo.
2. Choose a source and drag a rectangle over the region you want. Keyboard users can select **Pick by coordinates** and enter percentages.
3. Edit each note, remove any unwanted picks, then choose **Copy board** or **Download PNG**. Use **Add images** anytime to bring in more references without losing your picks.

After you start a personal board, Cherrypick saves it automatically in your browser (IndexedDB). Refreshing keeps your images, picks and notes on the same site origin and in the same browser profile. Choose **New board** to clear the saved workspace and start fresh. Clipboard permission depends on the browser. PNG download also works offline. If storage is unavailable or full, you can still work in the tab and download a PNG; saving may fail with a short status message.

MIT licensed.
