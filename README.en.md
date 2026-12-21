<p align="center">
  <img src="docs/screens/banan-logo.webp" alt="Banan Studio" width="200">
</p>

<h1 align="center">Banan Studio</h1>
<p align="center">Arabic beadwork on a digital loom.</p>

<p align="center">
  <a href="https://lisa-eyb-work.github.io/banan-studio/">Open the app</a> ·
  <a href="docs/samples/banan-demo.pdf">Sample PDF</a> ·
  <a href="docs/plan.md">Plan</a> ·
  <a href="docs/decisions.md">Decisions</a> ·
  <a href="README.md">العربية</a>
</p>

---

Banan Studio designs Arabic bead patterns and runs entirely in the browser. You write a word or
draw a motif, and it becomes a knot-bracelet chart you can tie by hand: rows, threads, colours with
their DMC codes, the cost of the thread, and a printable product card. No account, no server —
your work stays on your device.

![The Banan Studio editor on desktop](docs/screens/editor-desktop.png)

## The idea

A knot bracelet is tied on a Moroccan loom, and every knot joins two threads. A chart has to tell
the maker exactly which knot takes which colour in each row, and which thread is which. Banan
Studio turns the motif into that chart, and it is built for the phone first, because that is what
sits next to the loom.

## Features

- **Arabic-first UI**: every number on screen uses Arabic-Indic numerals (٨٧ × ٤٨), and the layout
  runs right to left.
- **Arabic text → pattern**: type a word and the app builds the motif. A word that cannot fit the
  minimum width is refused with a visible reason, never clipped.
- **A real editor**: pencil, eraser, fill, eyedropper, pan, pinch zoom, and unlimited undo/redo.
- **Knot bracelets**: the demo project is a 17-knot × 87-row band on 3 threads, in the order your
  hands tie it.
- **Row-by-row guide**: every knot of a row is visible at once, numbered 1..n in tying order; mark a
  row done, close the tab, and come back to the same row.
- **2D preview**: the band on a cylinder (the default) or as a flat strip, at honest proportions.
- **Verified DMC palette**: every code shipped is confirmed against two independent sources, and an
  approximate hex is labelled "approximate".
- **Cost**: the headline is the purchase total in whole packs, with the basis of every line beneath.
- **Export**: PNG, and a three-page PDF — the chart with its thread legend underneath, a details
  page with each colour's share, and the product card. [See the sample](docs/samples/banan-demo.pdf).
- **Works offline**: installable PWA with autosave in the browser.

## On a phone

<p>
  <img src="docs/screens/editor-phone.png" alt="Editor on a phone" width="230">
  <img src="docs/screens/guide-phone.png" alt="Row guide" width="230">
  <img src="docs/screens/preview-phone.png" alt="Bracelet preview" width="230">
</p>

Measured at 360, 390 and 430 px: no horizontal scroll, no target under 44×44, no clipped text.

## Cost

![The cost panel](docs/screens/cost-desktop.png)

## Run it

```bash
npm install
npm run dev        # development
npm run build      # production build
npm test           # tests
npm run lint       # eslint + prettier
```

Node 22 or newer. No environment variables are needed locally, and the app talks to no external
service.

## Layout

```
src/app       app shell and theme (all colours live in theme/tokens.css)
src/core      model and pure logic: cells, knots, commands, pricing, project files
src/features  editor · text · palette · cost · preview · guide · project · shell
src/render    chart rendering, image and PDF export
src/lib       brand, formatting, numerals, translations
tests         unit and property tests
docs          plan, decisions, design system, QA checklist, deploy, 3D plan
```

## Privacy

No account, no tracking, no uploads. Projects are stored in IndexedDB on your device, and you can
export one to a file and import it on another device.

## Licence

- Code: MIT.
- Demo patterns: CC BY 4.0.
- The name and logo belong to Banan Studio and are not covered by the code licence.

## Built by

<p>
  <a href="https://eybtech.com"><img src="docs/screens/eybtech-logo.svg" alt="EYB Tech" height="34"></a>
</p>

Banan Studio is built by [EYB Tech](https://eybtech.com) · [@EYB-Tech](https://github.com/EYB-Tech).
