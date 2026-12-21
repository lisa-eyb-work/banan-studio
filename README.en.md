<p align="center">
  <img src="docs/screens/banan-logo.webp" alt="Banan Studio" width="200">
</p>

<h1 align="center">Banan Studio</h1>
<p align="center">An Arabic-first bead-pattern designer that runs in the browser, on phone and desktop.</p>

<p align="center">
  <a href="https://banan-studio.pages.dev/"><b>Open the app</b></a> ·
  <a href="https://lisa-eyb-work.github.io/banan-studio/">Fallback mirror</a> ·
  <a href="docs/samples/banan-demo.pdf">Sample PDF</a> ·
  <a href="README.md">العربية</a>
</p>

---

Type a word or draw a motif, and get a complete beadwork pattern: width and rows, knot by knot, DMC
colour codes, thread cost, and a printable product card. No account and no server: the work stays on
your device, and the app runs offline.

## Who it is for

- Makers working knotted beadwork on a Moroccan loom, and needle stitches (peyote and brick).
- Small sellers who need a product card and a thread cost per piece.
- Teaching workshops that need a pattern readable row by row instead of a picture to copy by eye.

## How to use it

1. **Pick the stitch and the size** — knots, peyote or brick, then the width and the rows.
2. **Type text or draw** — an Arabic word becomes a pattern, or draw with pen, eraser and fill.
3. **Set the colours** — the palette ties every colour to a DMC code, and the app counts the beads
   each colour needs.
4. **Read the pattern** — the guide reads it row by row: every knot of a row once, numbered, and you
   mark a row done and come back to it later.
5. **Export** — a PNG of the chart, or a three-page PDF for making and printing.

## The collection

Eleven ready pieces, each at its real size (width × rows):

| Piece                 | Kind             | Stitch                | Size               | Bead   |
| --------------------- | ---------------- | --------------------- | ------------------ | ------ |
| Banan bracelet        | knotted bracelet | knots (Moroccan loom) | 17 wide × 142 rows | 1.2 mm |
| Leaf earring          | earring          | brick                 | 3 wide × 6 rows    | 6 mm   |
| Chevron earring       | earring          | brick                 | 7 wide × 8 rows    | 2 mm   |
| Crescent earring      | earring          | brick                 | 9 wide × 11 rows   | 4 mm   |
| Wide bracelet         | bracelet         | peyote                | 13 wide × 85 rows  | 2 mm   |
| Fringe bracelet       | bracelet         | peyote                | 15 wide × 85 rows  | 2 mm   |
| Wave bracelet         | bracelet         | peyote                | 13 wide × 85 rows  | 2 mm   |
| Necklace with pendant | necklace         | peyote                | 9 wide × 26 rows   | 2 mm   |
| Burgundy ring         | ring             | peyote                | 5 wide × 29 rows   | 2 mm   |
| Star choker           | choker           | peyote                | 170 wide × 11 rows | 2 mm   |
| Burgundy choker       | choker           | peyote                | 180 wide × 9 rows  | 2 mm   |

A size is always written with both words: _width_ for the beads across the piece, _rows_ for the
rows that repeat. On a bracelet the rows run around the wrist, so the size is rows × bead size.

**Templates:** every piece has an empty template at exactly the same size. Open it and start from
scratch without working out the width and the rows yourself; the finished pattern stays as it is if
you want to go back to it.

![The collection](docs/screens/editor-desktop.png)

## Cost

The headline number is the **purchase total**: how many thread packs you actually buy, counted in
whole packs. Under it, every line shows its basis: the bead count per colour, each colour's share of
the work, and the packs it needs. Prices are entered once and stored, and estimated numbers are
labelled "estimate".

![Cost panel](docs/screens/cost-desktop.png)

## Making guide

The guide turns the pattern into steps at the loom: every knot of a row once, numbered in the order
the hand ties it, with each knot's colour and code. Mark a row done, close the app, and come back to
the same row.

## Export

- **PNG**: the chart with its grid and numbers, ready to send or keep.
- **Three-page PDF**: the chart with the thread legend under it on the same page; the details page
  (size, knot count, each colour's share as a percentage and a bar, making tips, notes lines); and
  the product card. [See the sample](docs/samples/banan-demo.pdf).

## On a phone

<p>
  <img src="docs/screens/editor-phone.png" alt="Editor on a phone" width="230">
  <img src="docs/screens/guide-phone.png" alt="Row guide" width="230">
  <img src="docs/screens/preview-phone.png" alt="Piece preview" width="230">
</p>

The phone is the primary target: most of the work happens with the loom in front of you. Sizes are
measured at 360, 390 and 412 px: no horizontal scroll, no control smaller than 44×44, no clipped text.

## Features

- **Arabic first**: every number on screen is Arabic-Indic (17 wide × 142 rows), right to left.
- **Arabic text → pattern**: if a word cannot fit the allowed width, the app says why and refuses; it
  never trims the word silently.
- **A full editor**: pen, eraser, fill, colour dropper, pan, pinch zoom, and unlimited undo/redo.
- **Preview**: the piece on a cylinder or as a flat band, at its real dimensions.
- **Verified DMC threads**: every code in the list is confirmed on two independent sources,
  unconfirmed codes are not shipped, and an approximate colour is labelled "approximate".
- **Offline**: an installable web app (PWA) that saves your work in the browser as you go.

## Known limitations

- **The 3D preview is still experimental**: it exists in the design screen behind a build flag, and
  it does not appear in the piece preview screen yet. The 2D preview is the default and runs
  everywhere.
- **The animated stitching simulation** (bead by bead, moving thread) is not built.
- **No accounts and no sync**: projects live in IndexedDB on your device; move them with an exported
  project file and import it on another device.
- **Cost is an estimate**: it is computed from the pack prices you enter, not from a shop's price at
  the moment you buy.
- **Some collection sizes are estimates**: a size counted on a photo is labelled "estimate".
- **Offline is confirmed in Chrome** on Android and desktop. Install behaviour on iOS is not verified.

## Running it

```bash
npm install
npm run dev        # development
npm run build      # production build
npm test           # 138 unit and property tests
npm run lint       # eslint + prettier
```

Node 22 or newer. No environment variables are needed locally, and the app calls no external service.

## Layout

```
src/app       app shell, theme (all colours in theme/tokens.css), routing
src/core      the model and pure logic: cells, knots, commands, pricing, files
src/features  editor · text · palette · cost · preview · guide · project · shell
src/render    pattern rendering, PNG and PDF export
src/lib       brand, formatting, numbers, translation
tests         unit and property tests
docs          plan, decisions, design system, QA checklist, deploy, 3D plan
```

## Privacy

No account, no tracking, no uploads. Projects are stored in IndexedDB on your device, and you can
export one as a file and import it on another device.

## Licence

- Code: MIT — [`LICENSE`](LICENSE).
- Demo patterns: CC BY 4.0 — [`LICENSE-PATTERNS`](LICENSE-PATTERNS).
- The name and the logo belong to Banan Studio and are not part of the code licence.
- The head used in the earring preview: "Infinite", a 3D head scan by Lee Perry-Smith, licensed
  under CC BY 3.0 Unported, from the three.js examples. File `public/models/head.glb`, full licence
  text in `public/models/HEAD-LICENSE.txt`. Source: https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/LeePerrySmith

## Built by

<p>
  <a href="https://eybtech.com"><img src="docs/screens/eybtech-logo.svg" alt="EYB Tech" height="34"></a>
</p>

Banan Studio is built by [EYB Tech](https://eybtech.com) · [@EYB-Tech](https://github.com/EYB-Tech).
