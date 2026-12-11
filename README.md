# 🍒 Cherrypick

**The header from A. The pricing from B. The colors from C.**

A free, local-first visual reference board for designers, developers, and AI coding tools. Pick regions from screenshots, add instructions, and export one annotated PNG.

![Cherrypick demo — select details from three designs and combine them into one annotated reference board](docs/cherrypick-demo.gif)

## Show exactly what you want to build

You have three designs you like. One has the right typography. Another has a great pricing section. The third gets the colors right.

Cherrypick brings those references together. Select the parts you want, explain what to keep, and share a board that puts your instructions beside the relevant visuals.

Send it to your designer, discuss it with your team, or paste it into ChatGPT, Claude, Cursor, or Codex.

## From screenshots to a design brief

1. **Add your references.** Choose **Start my board** and import PNG, JPEG, or WebP images. You can also drag files into the app or paste images from your clipboard.
2. **Pick the useful parts.** Drag a rectangle around a headline, card, navigation bar, color palette, or any other detail.
3. **Add a clear instruction.** Try “Keep this spacing,” “Use this card layout,” or “Match these colors.”
4. **Share the board.** Choose **Copy board** to paste it into another tool, or **Download PNG** to save it.

Your first import creates a personal workspace. Add more images as your ideas develop.

## Built for visual decisions

- **Combine multiple references.** Bring selected regions from different designs into one board.
- **Keep notes beside the details.** Each pick includes its source name, number, and instruction.
- **Export a single image.** Share a PNG containing both the visual references and your brief.
- **Continue after a refresh.** Your images, picks, notes, and active source are saved in your browser.
- **Make precise selections.** Use pointer selection or enter crop coordinates with the keyboard.
- **Start with a working example.** Explore three original sample layouts and a ready-made board.
- **Start fresh when needed.** Choose **New board** to clear your personal workspace.

## Use it in your workflow

| When you are… | Use Cherrypick to… |
| --- | --- |
| Building with an AI coding tool | Show the exact components and styling you want |
| Briefing a designer | Combine visual references with specific instructions |
| Reviewing design options | Pick the strongest details from each direction |
| Working with a client | Turn scattered screenshots into a focused revision brief |

## Run locally

Clone the repository and start a local server:

```sh
git clone https://github.com/tolgahanbora/cherrypick.git
cd cherrypick
python3 -m http.server 4173 --bind 127.0.0.1
```

Open **http://localhost:4173**.

Cherrypick uses HTML, CSS, and JavaScript. You can also open `index.html` directly, though clipboard access depends on your browser. The app can be hosted on a static hosting service.

## Your workspace stays in your browser

Image processing and PNG export happen locally. Your personal board is stored in IndexedDB and belongs to the browser profile and site address you use.

Clearing browser data can remove the saved workspace. If storage is unavailable or full, Cherrypick shows a status message. You can continue working in the current tab and download your board.

PNG export works offline once the app is loaded. If your browser blocks clipboard access, use **Download PNG**.

## Open source

Cherrypick is free and open source under the MIT License. The code lives on GitHub:

**[github.com/tolgahanbora/cherrypick](https://github.com/tolgahanbora/cherrypick)**

If the app helps your workflow, **[star the repository](https://github.com/tolgahanbora/cherrypick)**. It is the easiest way to bookmark the project and see updates in your GitHub feed when something ships.

## Contributing

Contributions are welcome. For larger changes, open an issue first so we can discuss the approach.

Useful contributions include bug reports with reproduction steps, browser compatibility fixes, accessibility improvements, and clearer board exports.

## License

Cherrypick is available under the [MIT License](LICENSE).

Built by [Tolgahan Bora](https://tolgahanbora.com) · [LinkedIn](https://www.linkedin.com/in/tolgahan-bora) · [tolgahanbora@outlook.com](mailto:tolgahanbora@outlook.com)
