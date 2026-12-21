# Product Requirements Document — Bead Pattern Studio

**Working title:** “Nawl” — the Arabic word for *the loom*. Alternative: “Kharaz” — *beads*. Final name is open decision D1.
**Repo codename:** `bead-studio`
**Version:** 1.1
**Date:** 21 December 2026
**Owner:** Ahmed Abdullah
**Status:** Approved for build. Decisions D1–D9 are closed (§24.1); two stitch conventions remain open for hands-on confirmation (§13.9) and do not block Phases 0–3.
**Supersedes:** v1.0 (same day). Change log in §26.
**Document language:** this file is English. The Arabic counterpart is `docs/PRD.ar.md` and is the version the owner reviews. Both carry the same section numbers.

---

## 1. Summary

A free, single-page web tool that turns a design — most importantly **Arabic text** — into a bead pattern that a person can actually weave, on a phone or a desktop, online or offline.

The product is a showcase piece. It exists to demonstrate engineering and design skill to the people who visit it, and to be genuinely useful to Arabic-speaking bead workers, a group no current tool serves. It is fully client-side: no server, no accounts, no supplier integration, no payments. It is deployed as a static site to GitHub Pages and Cloudflare Pages and installs as a PWA.

One sentence: **type Arabic, get a bead chart you can weave, know what it costs, take it offline.**

## 2. Problem

Bead workers who read Arabic hit a wall that Latin-script users never see:

1. **No tool shapes Arabic.** Charting tools let you place Latin letters on a grid, one glyph cell at a time. Arabic is cursive: letters join, change shape by position, and read right-to-left. A per-cell letter grid cannot represent it. Placing a font's isolated letterforms produces a word that no Arabic reader can read.
2. **The interface is not Arabic.** Every charting tool in the market is English or Russian/Ukrainian first. Terms like "peyote", "word chart", "Delica" have no settled Arabic equivalent in the UI, so users translate in their head while working.
3. **Prices are in someone else's currency.** Cost features assume a catalogue price in USD or EUR from a supplier the user does not buy from. In Egypt and the wider region, bead prices are local, per pack, from a local shop or a reseller, and change often.
4. **Connectivity is not guaranteed.** A pattern is used at a table, on a phone, sometimes away from reliable data. Tools that need a server or a login stop working exactly when the work happens.
5. **Existing tools are built for sellers, not for the person making one bracelet.** Layers, cloud libraries, marketplaces, listing images: a large surface for a small job.

The result: an Arabic-speaking beader draws on paper, counts by hand, and guesses at cost.

## 3. Goals and non-goals

### 3.1 Goals (v1)

| # | Goal | Measure |
|---|---|---|
| G1 | Arabic text becomes a readable, weaveable pattern | 20 test words, Arabic-only and mixed, judged readable at the recommended width by a native reader; automated golden tests |
| G2 | The tool is usable on a phone with one hand | Every core action reachable from a bottom toolbar; no horizontal page scroll at 360 px; Lighthouse mobile ≥ 90 |
| G3 | The same project survives a closed tab and a flight | Autosave to IndexedDB; PWA installs; every feature works with the network off |
| G4 | The cost answer is the user's own cost | Per-bead-type price in the user's currency, integer minor units, exact per-colour and total cost |
| G5 | A pattern can leave and come back | Versioned JSON export and validated import; export → import → identical document, proven by a round-trip test |
| G6 | The code is worth showing | ≥ 90% line coverage on core modules, typed end to end, zero runtime network calls, documented architecture |

### 3.2 Non-goals (v1, explicitly out of scope)

- No supplier, shop, or catalogue integration of any kind. No live prices, no stock, no links to buy.
- No accounts, login, cloud sync, sharing links, or multiplayer.
- No payments, subscriptions, or ads.
- No image/photo → pattern conversion (planned for v1.1; the pipeline is designed to accept a mask source other than text, see §11.9).
- No 3D bead simulation. A 2D realistic preview only.
- No pattern marketplace, comments, or social features.
- No native mobile app. PWA only.
- No server, no database server, no API. Nothing to run but static files.
- No analytics in v1 (see §15).

## 4. Users and jobs

| User | Context | Job to be done |
|---|---|---|
| **Hobbyist beader (primary)** | Phone, at home, evening; beads bought from a local shop | "I want a bracelet with my daughter's name in Arabic. Tell me the grid, the bead counts, and what it costs from the beads I already have." |
| **Small seller / teacher** | Laptop, preparing a class or an order | "I need a clean printable chart with a word chart and a materials list I can hand to a student." |
| **Design-curious visitor (showcase audience)** | Desktop or phone, arrives from a portfolio link | "Show me what this developer can build." — needs a landing demo that produces something beautiful in under 10 seconds with no sign-up. |
| **The owner** | Demo and portfolio | "This is mine, it works, it is Arabic-first, and the source is readable." |

### 4.1 Primary user journey (the hero flow)

1. Land on the page. A pre-rendered Arabic word is already on the canvas, mid-weave, as a live demo. No dialog, no sign-up.
2. Tap **“Arabic text”** in the bottom toolbar.
3. Type a word. Pick a font from four bundled OFL fonts. See the pattern preview update as the field changes (debounced 250 ms).
4. The tool reports the smallest width that keeps the word readable and refuses anything smaller with an explicit reason.
5. Accept. The pattern lands on the canvas as an undoable action.
6. Pick or add bead colours: code, name, hex, price. The cost panel shows counts per colour and the total in EGP.
7. Export: PDF chart + word chart + materials list, or a PNG, or the project file.
8. Install to the home screen. Reopen later, offline, and continue where the progress ticks stopped.

## 5. Competitive landscape

Reviewed 21 December 2026 from each product's own public pages.

| Tool | URL | Stitches | Text on grid | Arabic / RTL | Price model | Offline |
|---|---|---|---|---|---|---|
| elbead | https://elbead.com/ | Loom, peyote, brick | Not stated | Not offered | Free tool advertised; cloud sync; paid tier not stated on the pages reviewed | No (cloud sync model) |
| Biser Studio | https://biserstudio.com/en | Loom, peyote, brick, crochet, netting | Not stated | Not offered | Free tier; Pro 219 UAH/mo, Premium 329 UAH/mo; offline only in paid tiers | Paid tiers only |
| Wevy | https://wevyapp.com/ | Loom, peyote, brick, RAW, crochet, sylianka | Not stated | Not offered | Free tier; Hobby $4.99/mo; Pro $14.99/mo | Not stated |
| MakeBead | https://makebead.com/ | Fuse-bead boards (Perler/Hama/Artkal), image → pattern | No | Not offered | Free; optional account | Yes (conversion runs in the browser) |
| BeaderDesk | https://beaderdesk.com/ | 12 stitch styles | Text tool on grid | Not offered | Free plan; paid tiers for sellers | Saves on device first |

What is genuinely good in the market, and should be matched or beaten: real bead catalogues with codes (elbead, BeaderDesk), word charts in the PDF (elbead, BeaderDesk), image tracing (Wevy, Biser, BeaderDesk), 3D preview (Wevy), row-by-row reading mode with progress (BeaderDesk, Wevy).

**What this tool does differently — the five claims the product must earn:**

1. **Arabic text → pattern that is actually readable.** Full cursive shaping, RTL, diacritics-aware, with a minimum-width guard that refuses to produce an unreadable chart. No reviewed competitor offers this.
2. **Arabic-first RTL interface.** Not a translation bolted on: layout, icons, numerals, and copy authored in Arabic.
3. **Your beads, your price.** The palette is what the user owns, priced in the user's currency, per bead type, with pack-based buying.
4. **Offline by construction.** A PWA with no server dependency; the whole tool works in airplane mode.
5. **Free, open, and a showcase.** No account, no ads, no limits; readable source and a public demo.

Honest limits to state on the site: no supplier catalogue (by design), no photo import in v1, no 3D preview, no marketplace.

## 6. Scope of v1

Priorities: **P0** = v1 must ship; **P1** = v1 if the phase has room; **P2** = after v1.

### 6.1 Features

| ID | Feature | Priority |
|---|---|---|
| F-01 | Project lifecycle: new, open, save, duplicate, delete, export, import | P0 |
| F-02 | Canvas editor: zoom, pan, cull, device-pixel-ratio rendering | P0 |
| F-03 | Drawing tools: pencil, eraser, line, rectangle, flood fill, colour picker | P0 |
| F-04 | Selection: rectangular marquee, move, copy, paste, delete, mirror, tile | P0 |
| F-05 | Palette and bead library: code, name, hex, size, price basis, currency | P0 |
| F-06 | Arabic text → pattern with readability guard | P0 |
| F-07 | Stitch models: loom, peyote (even and odd count), brick | P0 |
| F-08 | Cost calculator: per colour, per bead type, packs, waste | P0 |
| F-09 | Word chart view | P0 |
| F-10 | PDF export (chart + word chart + materials) | P0 |
| F-11 | Image export: PNG (chart, realistic, 1×/2×/4×, transparent, 300 DPI print size), JPEG P1 | P0 |
| F-12 | Versioned JSON project file with validation | P0 |
| F-13 | Undo/redo, command based, stroke-coalesced | P0 |
| F-14 | Autosave and crash recovery | P0 |
| F-15 | PWA: manifest, service worker, offline, install, update prompt | P0 |
| F-16 | RTL Arabic UI, light theme, responsive phone/tablet/desktop | P0 |
| F-17 | Weaving mode with per-row progress and resume | P0 |
| F-18 | Realistic bead preview (bead shape, hole, highlight, seams) | P1 |
| F-19 | Stitch conversion between loom/peyote/brick with a diff preview | P1 |
| F-20 | Keyboard shortcuts, command palette | P1 |
| F-21 | English UI toggle | P1 |
| F-21a | Numeral style per project: Arabic-Indic or Western, on screen and in every export | P0 |
| F-21b | Demo content: the word «بنان» with ornament motifs, shipped as the landing state (Appendix E) | P0 |
| F-22 | Export a "share card" image for social | P2 |
| F-23 | Image/photo → pattern | P2 (v1.1) |
| F-24 | Multi-project library with search and tags | P2 |

## 7. Functional requirements

Requirements are numbered `R-<area>-<n>`; each is testable and maps to a phase in §22.

### 7.1 Project lifecycle (R-PRJ)

- R-PRJ-1 New project asks for stitch type, width, height, and bead size before creating the document. Defaults: loom, 41 × 61 beads (a bracelet in Delica 11/0), 1.6 mm bead.
- R-PRJ-2 The project name defaults to a date-stamped Arabic label (for example “Pattern 21 December”) and is editable; it is user text and never interpreted as markup.
- R-PRJ-3 Every mutation is autosaved (debounced 800 ms, plus on `visibilitychange` and `pagehide`).
- R-PRJ-4 Closing and reopening the tab restores the last project with its viewport, selection cleared, undo history cleared.
- R-PRJ-5 Deleting a project requires an explicit confirm that names the project; deletion is immediate and final (no trash in v1), and the confirm says so.
- R-PRJ-6 Export produces a single `.bead.json` file; import accepts it and rejects anything that fails validation with a plain-language Arabic error naming the field.
- R-PRJ-7 A project that fails to load (schema error, corrupt storage) must never block the app: show a recovery screen offering download of the raw stored record for inspection and a "start new" path.

### 7.2 Canvas editor (R-CAN)

- R-CAN-1 Rendering is Canvas 2D, one `<canvas>` for the grid and one for the overlay. No SVG for cells.
- R-CAN-2 Only cells intersecting the viewport are drawn (culling), plus a one-cell margin.
- R-CAN-3 Zoom range 10%–3200%, anchored on the pinch/scroll point; zoom steps are continuous, not discrete.
- R-CAN-4 Pan with one finger (when the tool is pan) or two fingers; with space+drag or middle-drag on desktop.
- R-CAN-5 Grid lines appear only above 6 px per bead; row/column numbers appear above 14 px per bead; both are drawn on the overlay so the cell canvas stays cheap to repaint.
- R-CAN-6 The canvas reports a hover/pointer cell in the status bar (row, column, palette code) on desktop.
- R-CAN-7 At any zoom, a bead is drawn as a filled shape with the exact palette hex; a "chart" style adds a 1 px separator and a symbol letter when the cell is ≥ 16 px.
- R-CAN-8 Rendering must be deterministic: the same document and viewport produce identical pixels (needed for visual regression).

### 7.3 Drawing tools (R-TOOL)

- R-TOOL-1 Pencil paints the active colour into every cell the pointer crosses, interpolating between pointer samples (Bresenham) so fast strokes leave no gaps.
- R-TOOL-2 Eraser sets cells empty; it is the same code path as pencil with the empty index.
- R-TOOL-3 Line draws from press to release with live preview; rectangle draws an outline (filled variant with Shift).
- R-TOOL-4 Flood fill is 4-connected on the target colour; it aborts with a message if the region exceeds 400,000 cells (guard against a full-canvas fill on a huge pattern).
- R-TOOL-5 Colour picker (eyedropper) sets the active palette entry from the cell under the pointer.
- R-TOOL-6 Right-click (desktop) or long-press (mobile) on a cell opens a context menu: copy, paste, fill, replace colour, add to palette.
- R-TOOL-7 Every tool action is one undoable command; a drag is one command, not one per cell.
- R-TOOL-8 Tools never mutate the document outside a command; the renderer reads only committed state plus an optional preview overlay.

### 7.4 Selection (R-SEL)

- R-SEL-1 Rectangular marquee with add (Shift) and subtract (Alt) modes.
- R-SEL-2 Move selection with arrow keys or drag; moving leaves empty cells behind (no automatic clone), with a modifier to clone.
- R-SEL-3 Copy/paste within the app uses an internal clipboard holding a rectangular cell block plus its palette references.
- R-SEL-4 Paste lands anchored at the selection origin or at a clicked cell; it clamps at the edges and reports how many cells were clipped.
- R-SEL-5 Mirror horizontally/vertically across the selection or the whole pattern; tile repeats the selection across the pattern with an explicit count.
- R-SEL-6 Selection is not persisted in the project file.

### 7.5 Palette and bead library (R-PAL)

- R-PAL-1 A palette entry is `{ id, code, name, hex, beadTypeId, symbol }`. `code` and `name` are free text (e.g. `DB-0721`, `Miyuki Delica 11/0 Silver Lined`).
- R-PAL-2 A bead type is `{ id, label, sizeMm, priceBasis, unitPriceMinor, packSize, currency }` where `priceBasis` is `per_bead` or `per_pack`.
- R-PAL-3 The palette panel supports add, edit, reorder, duplicate, delete (blocked while the colour is in use, with the count shown), and "replace colour" across the pattern.
- R-PAL-4 The default palette is empty with a "add your first bead" state, plus a one-tap starter set of 12 neutral seed-bead colours with no prices and no brand codes (so nothing implies a supplier relationship).
- R-PAL-5 Colours may be entered by hex, by a native colour picker, or by eyedropper from the canvas.
- R-PAL-6 Duplicate hex values are allowed but flagged, because two bead codes can look identical on screen.
- R-PAL-7 The palette is part of the project file; a separate "my beads" library (reusable across projects) is P2.
- R-PAL-8 Contrast against the chart background is checked; an entry too light to see gets a thin outline in chart view.

### 7.6 Arabic text → pattern (R-TXT) — the hero feature

Full algorithm in §12. Product-level requirements:

- R-TXT-1 The text dialog accepts Arabic, Arabic with diacritics, tatweel, mixed Arabic/Latin, digits, and up to 3 lines.
- R-TXT-2 Font choice among four bundled OFL fonts: Cairo (default), Amiri, Noto Naskh Arabic, IBM Plex Sans Arabic. Weight choice within the family where the font is variable.
- R-TXT-3 The user picks the target width in beads; the tool fits the text to that width (default) or to a fixed height, and reports the resulting height.
- R-TXT-4 A live preview renders on a scratch canvas at screen resolution; the real conversion runs in a Web Worker on accept (and debounced during editing, if it stays under 150 ms).
- R-TXT-5 A readability guard computes the minimum width for the current text and font and refuses below it. The refusal names the minimum and offers to apply it (see §12.6).
- R-TXT-6 Adjustable coverage threshold ("thin ↔ bold", 0.15–0.65, default 0.35) and toggles for outline (1-cell dilate) and shadow (offset copy in a second colour).
- R-TXT-7 Diacritics are off by default (they collapse to noise below ~60 beads wide) with a switch and a warning.
- R-TXT-8 The conversion result is a single undoable command that lands as cells plus palette entries for the colours used.
- R-TXT-9 The dialog warns when the text contains characters the chosen font cannot render (missing glyph), listing them.
- R-TXT-10 Letter-spacing is deliberately not offered: any per-letter spacing breaks Arabic joining. Word spacing and line height are offered instead.

### 7.7 Stitch models (R-STI)

- R-STI-1 Each stitch has a geometry module: cell → pixel position, neighbour set, row/column enumeration, and validity rules.
- R-STI-2 Loom: rectangular grid; every row has the same bead count; rows stack vertically.
- R-STI-3 Peyote: rows staggered by half a bead; even-count and odd-count variants. In odd-count, every odd row ends with a turn bead, drawn with a distinct marker and named in the word chart (§13.5).
- R-STI-4 Brick: ladder base row, then staggered rows whose beads hang under the thread bridge between two beads below. Rows may gain or lose a bead at either end (increase / decrease); the editor validates support and flags a row that changes by more than two beads, instead of silently accepting it (§13.6).
- R-STI-4a The chart always prints row numbers, a direction arrow per row, and (for peyote) the working letters L/R in the word chart. A chart without direction markers is a defect (§13.7).
- R-STI-4b The stitch type never changes the colour sequence of a row: the same pattern can be worked in peyote or brick, and conversion only re-indexes geometry and edges (§13.8).
- R-STI-5 Switching stitch type on an existing project is a conversion (§7.7.1), not a reset.
- R-STI-6 The pattern's real-world size is computed from bead dimensions and shown in cm and inches.

#### 7.7.1 Conversion between stitches

- R-STI-7 Conversions offered: loom→peyote, peyote→loom (lossless, same grid); loom→brick and brick→loom (lossy at the edges, cells removed or padded); peyote→brick and brick→peyote (lossy).
- R-STI-8 Before committing, show a diff: cells added, cells removed, cells unchanged, with the changed cells highlighted on a preview.
- R-STI-9 A conversion that would remove more than 5% of filled cells requires an explicit second confirmation.
- R-STI-10 Conversion preserves palette, bead types, and cost; it is one undoable command.

### 7.8 Cost calculator (R-COST)

- R-COST-1 Cost per bead = `unitPriceMinor` when the basis is per bead, or `round(unitPriceMinor / packSize)` when per pack. All money is integer minor units (piastres/cents); no floating point in money math.
- R-COST-2 The pattern cost is the sum over palette entries of `count × costPerBead`, computed per bead type and totalled.
- R-COST-3 The panel shows: per colour — code, name, bead type, count, share of total beads, unit cost, subtotal; per bead type — beads needed, packs needed, pack cost; overall — total beads, total cost, currency.
- R-COST-4 Optional waste percentage (default 0, presets 5/10/15) applies to counts for buying, never to the chart counts.
- R-COST-5 Optional extra line items (thread, needle, clasp) as manual amounts, default empty.
- R-COST-6 "Packs needed" = `ceil(count × (1 + waste) / packSize)`, and the pack-based total is shown next to the bead-based total when the two differ.
- R-COST-7 Currency is per project, default EGP, chosen from a fixed list plus a free-text ISO code; formatting follows the locale (`ar-EG` default).
- R-COST-8 Prices are optional: with no prices the panel shows counts only and says so, never a misleading zero.
- R-COST-9 Rounding for display is half-up on minor units; the underlying totals stay exact integers.

### 7.9 Word chart (R-WC)

- R-WC-1 A table: row number, direction (for peyote/brick), and run-length colour counts (for example “3×A, 5×B, 1×C”).
- R-WC-2 Direction markers follow the stitch and the project's "start side" setting (loom: first row is bottom by default; peyote: alternates; brick: alternates).
- R-WC-3 Symbols (A, B, C…) are assigned per palette entry, stable across edits, and shown in both the chart and the word chart.
- R-WC-4 The view is virtualized (only visible rows render) and works at 1,000 rows.

### 7.10 Exports (R-EXP)

- R-EXP-1 PDF: cover (name, thumbnail, dimensions, bead counts, cost), chart pages with row/column numbers and symbols, word chart pages, materials list. A4 default, Letter option, 300 DPI rendering of the chart.
- R-EXP-2 PDF text and charts are rendered through the browser's own text engine (canvas) so Arabic is shaped correctly; pages are composed with `pdf-lib`. Text is therefore not selectable in the PDF — stated in the export dialog. A selectable-text variant (HarfBuzz WASM + bidi) is P2.
- R-EXP-3 Image export is a first-class export, not a by-product of the PDF. PNG is required; JPEG is P1 for sharing. Options: chart style or realistic style; scale 1× / 2× / 4×; transparent background; include row and column numbers; include the legend and bead counts; include the word chart as a second image. A "print" size renders at 300 DPI for the pattern's physical dimensions so the image can go straight to a printer.
- R-EXP-3a The image carries the same facts as the PDF cover: pattern name, dimensions in beads and cm, bead counts per colour, total cost with currency, and the numerals style chosen for the project (§18).
- R-EXP-4 JSON: the project file (§11).
- R-EXP-5 Every export runs in the main thread only if it finishes under 200 ms, otherwise in a worker with a progress indicator and a cancel button.
- R-EXP-6 File names are sanitized: no path separators, no control characters, max 80 chars, pattern `<name>-<stitch>-<W>x<H>-<yyyymmdd>`.

### 7.11 Weaving mode (R-WEAVE)

- R-WEAVE-1 A full-screen reading mode: one row highlighted, its word chart line above it, the rest dimmed.
- R-WEAVE-2 Tap a bead or a row to mark progress; progress persists per project.
- R-WEAVE-3 Progress is stored as a bitset per row (compact, survives export) and can be reset with confirmation.
- R-WEAVE-4 The screen stays awake during weaving mode where the Wake Lock API is available; failure to acquire is silent.
- R-WEAVE-5 Exiting returns to the same viewport and zoom.

### 7.12 Undo/redo (R-UNDO)

- R-UNDO-1 Commands are `{ label, apply(doc), invert(doc) }`; cell edits store sparse diffs (index arrays plus old/new values), not full snapshots.
- R-UNDO-2 History holds at least 100 commands and at most 64 MB; the oldest are dropped first, and the UI says when history was trimmed.
- R-UNDO-3 Undo/redo never leaves the document invalid: invariants are re-checked in development builds after every apply/invert.
- R-UNDO-4 History is not persisted across reloads in v1.

### 7.13 Persistence (R-STORE)

- R-STORE-1 IndexedDB via `idb`, database `bead-studio`, versioned with explicit upgrade migrations.
- R-STORE-2 Object stores: `projects` (key: id; indexes: updatedAt, name), `settings` (single record), `meta` (schema version, last opened project).
- R-STORE-3 Writes are transactional per save; a failed write surfaces a non-blocking error with a retry, and never loses the in-memory document.
- R-STORE-4 On first save, request persistent storage (`navigator.storage.persist()`); show quota use in settings with a warning above 70%.
- R-STORE-5 Storage is the only place user data lives. The app states plainly that clearing site data deletes projects, and that export is the backup.
- R-STORE-6 A storage-full condition is handled: the app stops autosaving, tells the user, and offers an immediate export.

### 7.14 PWA (R-PWA)

- R-PWA-1 Manifest: Arabic name and short name, `lang: ar`, `dir: rtl`, `display: standalone`, `start_url: "."`, `scope: "."`, theme and background colours, 192/512/maskable icons.
- R-PWA-2 Service worker precaches the app shell (HTML, JS, CSS, fonts, icons) and serves navigations from cache first; there is no runtime network dependency at all.
- R-PWA-3 An update is announced in-app (“A new version is available”, in Arabic) with an explicit reload; no silent activation mid-edit.
- R-PWA-4 The install prompt is offered once, after a meaningful action (first export), and never repeated if dismissed.
- R-PWA-5 Offline is the normal state, not an error: no offline banner, no spinners on cached resources.

### 7.15 Settings (R-SET)

- R-SET-1 Theme: light only in v1, with a high-contrast option; a dark theme is P2.
- R-SET-2 Defaults: bead size, stitch, grid size, currency, font, waste percentage, numeral style.
- R-SET-2a Numeral style is a per-project setting with two values, Arabic-Indic (٠١٢٣) and Western (0123). It applies everywhere the number appears: canvas row/column headers, cost panel, word chart, PDF and image exports, file names excluded. Changing it never changes a value, only its glyphs; it is saved in the project file and honoured on reopen.
- R-SET-3 Data: export all projects, import a project, clear storage (double confirm), view quota.
- R-SET-4 About: version, build hash, licences of bundled fonts and libraries, link to source.

## 8. UX and interaction model

### 8.1 Screens

| Screen | Purpose | Notes |
|---|---|---|
| Landing / editor | The product. Demo pattern loaded, toolbar, canvas, panels | One route; no navigation chrome |
| Text dialog | Type Arabic, choose font, preview, guard | Bottom sheet on phone, centred dialog on desktop |
| Palette panel | Colours and bead types | Side panel on desktop, sheet on phone |
| Cost panel | Counts and money | Same pattern as palette |
| Word chart | Row instructions | Full-screen view |
| Weaving mode | Follow the pattern | Full-screen, wake lock |
| Export dialog | Choose format and options | Preview thumbnail, file size estimate |
| Projects | List, open, duplicate, delete, import | Reachable from the top bar |
| Settings / About | Defaults, data, licences | Sheet |

### 8.2 Mobile vs desktop

| Action | Phone | Desktop |
|---|---|---|
| Draw | One finger, tool armed | Left drag, tool armed |
| Pan | Two fingers, or pan tool | Space+drag, middle-drag, scroll |
| Zoom | Pinch | Ctrl+wheel, `+`/`-`, zoom chip |
| Tools | Bottom toolbar, 5 visible + "more" | Left tool rail, all visible |
| Palette | Bottom sheet, swatches in a scroll row | Right panel, grid of swatches |
| Selection | Long-press to start marquee | Marquee with Shift/Alt modifiers |
| Undo | Toolbar button | Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z |
| Shortcuts | None | Full map (§8.4) |
| Text entry | Native keyboard, RTL input, no autocorrect | Same, plus Enter to apply |

Rules: no hover-only affordance; every desktop shortcut has a visible control; touch targets ≥ 44 × 44 px; the canvas never scrolls the page (overscroll contained); safe-area insets respected on iOS.

### 8.3 States

Every screen must define: loading (skeleton, no spinner over 300 ms), empty (a sentence plus the action that fills it), error (what happened, what to do, the technical detail behind a disclosure), success (no toast for a save; a toast only for exports and imports), and offline (nothing changes).

### 8.4 Keyboard map (desktop, P1)

`B` pencil, `E` eraser, `L` line, `R` rectangle, `G` fill, `I` eyedropper, `M` marquee, `T` text dialog, `Space` pan, `+`/`-` zoom, `0` fit, `1` 100%, `Ctrl/Cmd+Z` undo, `Ctrl/Cmd+Shift+Z` redo, `Ctrl/Cmd+C/V/X` clipboard, `Delete` clear selection, `H`/`V` mirror, `Ctrl/Cmd+S` export project, `Ctrl/Cmd+P` export PDF, `?` shortcut sheet.

## 9. Design system

### 9.1 Principles

Clean, light, quiet. The pattern is the interface: chrome stays white and low-contrast, colour comes only from the beads. No gradients, no glass, no drop shadows beyond one elevation level for sheets. Arabic typography is designed first, Latin second.

### 9.2 Tokens

| Token | Value | Use |
|---|---|---|
| `--bg` | `#FFFFFF` | Page |
| `--surface` | `#FAFAF8` | Panels, sheets |
| `--line` | `#E6E4DF` | Borders, dividers |
| `--ink` | `#1C1B19` | Primary text |
| `--ink-2` | `#6B6862` | Secondary text |
| `--accent` | `#1F6F5C` (deep green) | Primary action, focus ring |
| `--accent-soft` | `#E8F1EE` | Selected chips |
| `--danger` | `#B3261E` | Destructive, errors |
| `--warn` | `#8A5A00` | Guard warnings |
| `--chart-bg` | `#FFFFFF` | Canvas background |
| `--grid` | `#EFEDE8` | Grid lines |
| radius | 10 px / 14 px (sheet) | Corners |
| spacing | 4 / 8 / 12 / 16 / 24 / 32 | Layout |
| type | Cairo 400/600/700; UI 15 px base, 13 px meta, 20 px section | Text |
| numerals | Arabic-Indic digits in the Arabic UI, Western in exported PDFs and JSON | Display |

Typography: Cairo is bundled (OFL) and used for both UI and the default pattern font, matching the owner's stated preference for Cairo in his own materials. Amiri (OFL), Noto Naskh Arabic (OFL), and IBM Plex Sans Arabic (OFL) are bundled for the pattern engine. All four are self-hosted, subset to Arabic + Latin + digits + punctuation, `font-display: swap`, and licensed files included in the repo.

### 9.3 RTL rules

- The document is `dir="rtl"`; `lang="ar"`.
- Layout uses CSS logical properties only (`margin-inline-start`, `inset-inline-end`), never `left`/`right`.
- Icons with direction (arrows, undo, next) are mirrored; icons without direction (pencil, eraser, palette) are not.
- Numbers and codes inside Arabic text are isolated with `<bdi>` so `DB-0721` never reorders.
- The canvas grid reads right-to-left by default for the first row, matching how Arabic is written; the weaving direction is a per-project setting.
- Charts are drawn left-to-right as a physical object (column 1 at the physical left edge) with the option "mirror chart for RTL reading", because a woven piece is a physical thing. This is a decision the user can flip; it is stated in the word chart header.

## 10. Technical architecture

### 10.1 Stack decision

| Concern | Choice | Why this, and what was rejected |
|---|---|---|
| Build | Vite 6 + TypeScript 5 (strict) | Fast dev, hashed assets, tiny config; Next/Astro rejected: no server, no routing, no SEO need beyond one page |
| UI | React 19 | Only for chrome (panels, dialogs, lists). Rejected Svelte/Vue: React's ecosystem for dialogs, sheets and a11y tooling is stronger, and bundle cost is acceptable at ~45 KB gzip |
| Canvas | Canvas 2D, hand-written renderer | Rejected SVG (thousands of DOM nodes, slow pan), rejected WebGL (unneeded; 2D handles 160k cells), rejected a canvas library (fabric/Konva add weight and hide the maths we want to own) |
| State | Zustand for UI state; a dedicated `DocumentStore` with commands for the pattern | Rejected Redux (boilerplate), rejected putting the pattern in React state (re-render storms over typed arrays) |
| Persistence | `idb` over IndexedDB | Rejected localStorage (5 MB, synchronous), rejected SQLite/WASM (weight, no query need) |
| Validation | Zod | Schema for the project file and settings; rejects unknown keys |
| PDF | `pdf-lib` + canvas-rendered pages | jsPDF rejected: no Arabic shaping, would need HarfBuzz anyway |
| PWA | `vite-plugin-pwa` (Workbox) | Standard precache + update flow |
| Tests | Vitest, Playwright, fast-check, axe-core | Unit, E2E, property, a11y |
| Fonts | Four OFL families, self-hosted | No CDN, no Google Fonts runtime request |

Runtime dependencies, complete: `react`, `react-dom`, `zustand`, `idb`, `zod`, `pdf-lib`. Everything else is dev-only. Adding a dependency requires an ADR in `docs/adr/` and a bundle-size measurement.

### 10.2 Module map

```
core/        pure TypeScript, no DOM except where named
  model/     PatternDocument, typed arrays, invariants
  geometry/  stitch modules (loom, peyote, brick), lattice maths
  commands/  command types, history
  text/      mask pipeline (pure), readability metrics
  quantize/  palette matching (OKLab), dithering
  cost/      integer money maths
  io/        JSON schema, serialise, parse, validate, migrate
render/      canvas renderer, viewport, layers, hit testing
workers/     text.worker (rasterise + mask), export.worker (PDF/PNG)
features/    React feature slices (project, editor, palette, cost, export, weave, settings)
ui/          design-system components
lib/         storage (idb), i18n, format, env
```

Rule: `core/` has no React and no DOM imports except `OffscreenCanvas` types; it is 100% unit-testable in Node.

### 10.3 Rendering

Two stacked canvases sized to `clientWidth × dpr`:

1. **Grid canvas** — cells, background, chart separators. Repainted on document change, viewport change, or zoom change. Painted in row bands: for each visible row, one `fillRect` per run of identical colour (run-length painted from the typed array), which cuts draw calls by 5–20× on typical patterns.
2. **Overlay canvas** — grid lines, row/column numbers, selection marching ants, preview stroke, guides. Repainted on pointer move only.

Zoom/pan transform is applied by computing the visible cell range and the pixel origin; there is no `ctx.scale` for cells (it would blur and defeat culling). `imageSmoothingEnabled = false` for chart mode.

### 10.4 Data structures

```ts
type CellIndex = number;            // 0xFFFF = empty
interface PatternDocument {
  id: string; name: string; createdAt: string; updatedAt: string;
  stitch: 'loom' | 'peyote' | 'brick';
  width: number; height: number;    // logical bead columns/rows
  beadMm: number;
  cells: Uint16Array;               // width*height, palette index or EMPTY
  palette: PaletteEntry[];          // index = array position, max 512
  beadTypes: BeadType[];
  rowOffsets: Uint8Array;           // per row: 0 or 1 half-bead offset (peyote/brick)
  rowCounts: Uint16Array;           // per row: bead count (brick may differ)
  startSide: 'right' | 'left';
  currency: string;
  wastePct: number;
  extraCostsMinor: number;
  progress: { rows: Uint8Array; bitset: Uint8Array };  // weaving progress
  schemaVersion: 1;
}
```

Sizes: 200 × 200 = 40,000 cells = 80 KB as `Uint16Array`; 1,000 × 2,000 = 2 M cells = 4 MB. Palette limited to 512 entries so a `Uint16Array` index is always valid.

### 10.5 Threading

- `text.worker`: receives `{ text, font, weight, width, height, threshold, options }`, uses `OffscreenCanvas` to rasterise and returns `{ mask: Uint8Array, metrics, minWidth }`. Transferable buffers, no copies.
- `export.worker`: builds PDF page images (canvas → PNG → pdf-lib embed) and assembles the document; reports progress.
- Main thread never blocks more than 16 ms per frame; anything longer goes to a worker.

## 11. Data model and file format

### 11.1 Schema (v1)

```json
{
  "schemaVersion": 1,
  "app": { "name": "bead-studio", "version": "0.1.0" },
  "project": {
    "id": "01JQ...", "name": "Sara", "createdAt": "2026-12-21T10:00:00Z",
    "updatedAt": "2026-12-21T10:20:00Z",
    "stitch": "peyote", "width": 41, "height": 61, "beadMm": 1.6,
    "startSide": "right", "currency": "EGP", "wastePct": 0, "extraCostsMinor": 0
  },
  "beadTypes": [
    { "id": "bt1", "label": "Delica 11/0", "sizeMm": 1.6, "priceBasis": "per_pack",
      "unitPriceMinor": 4500, "packSize": 500, "currency": "EGP" }
  ],
  "palette": [
    { "code": "DB-0721", "name": "Silver-lined black", "hex": "#111111", "beadTypeId": "bt1", "symbol": "A" }
  ],
  "grid": {
    "encoding": "rle",
    "rows": [ { "offset": 0, "count": 41, "runs": [[0, 41]] } ]
  },
  "progress": { "encoding": "rle", "rows": [] }
}
```

- Cells are serialised run-length encoded per row (`[paletteIndex, runLength]`), which keeps a 200 × 200 monochrome pattern under 2 KB instead of 80 KB.
- `symbol` is derived on load if absent, so hand-edited files stay usable.
- Unknown top-level keys are rejected on import (strict), and the error names the key.

### 11.2 Validation rules (enforced by Zod + explicit checks)

| Rule | Limit | Failure behaviour |
|---|---|---|
| `schemaVersion` | must be 1 | “This file is from a newer version”, with the version found |
| `width`, `height` | 1–1000 and 1–2000 | reject, name the field |
| cells per row | must equal `rowCounts[r]` | reject |
| `palette.length` | ≤ 512 | reject |
| palette index in runs | < `palette.length` | reject |
| `hex` | `^#[0-9a-fA-F]{6}$` | reject |
| text fields (`name`, `code`, `label`) | ≤ 200 chars, no control chars | truncate with a warning |
| `unitPriceMinor`, `packSize` | integer ≥ 0, `packSize` ≥ 1 | reject |
| file size | ≤ 20 MB | reject before parsing |
| `beadTypeId` references | must resolve | reject |

### 11.3 Migrations

`schemaVersion` is separate from the app version. A migration is a pure function `v(n) → v(n+1)` with its own unit test and a fixture file per version. The loader runs migrations in order and never mutates the original file on disk. v1 is the first version; the migration harness ships empty but wired, with a test that proves an unknown future version is refused rather than half-loaded.

### 11.4 Integrity and recovery

Every save writes `{ project, savedAt, checksum }` where checksum is a 32-bit FNV-1a over the serialised project. On load, a checksum mismatch is treated as corruption: the app offers the raw record as a download and a "start new" path, and never crashes into a blank screen.

## 12. Arabic text pipeline (specification)

### 12.1 Why it works

Canvas `fillText` goes through the platform text stack (HarfBuzz shaping in Chromium/Gecko, CoreText in WebKit). It performs cursive joining, contextual letterforms, ligatures, and bidi ordering. That is the whole trick: **let the browser shape the text once, at high resolution, and treat the result as an image**. No shaping library is needed, and no per-letter placement is ever attempted.

Hard rules that follow:
- Never draw a letter at a time. One `fillText` per line.
- Never apply letter-spacing, or joining breaks.
- Set `ctx.direction = 'rtl'` and `ctx.textAlign` explicitly; do not rely on the default.
- Measure with the same font string that draws, after `document.fonts.ready` has resolved.

### 12.2 Steps

1. **Normalise**: Unicode NFC; optional tatweel removal; optional diacritic stripping (default on for stripping when width < 60 beads); collapse repeated whitespace; reject empty.
2. **Layout**: split on newlines (max 3). Choose font size so the widest line fits the target bead width when rendered at `pxPerBead` resolution, capped so the tallest line fits the target height. Line height = 1.55 × font size.
3. **Rasterise**: `OffscreenCanvas` of `W×k` by `H×k` where `k` = supersample (default 12 px per bead, clamped so the canvas never exceeds 4096 px on the long side; if it would, reduce `k` and record it). Fill with transparent, `fillText` each line at the computed baseline.
4. **Mask**: for each bead cell, average the alpha over its `k×k` block → `coverage ∈ [0,1]`; cell is on when `coverage ≥ threshold`. Store as `Uint8Array`.
5. **Clean up** (optional, off by default): remove isolated single cells (a 3×3 neighbourhood count of 0), close single-cell holes.
6. **Decorate** (optional): outline = 1-cell dilation of the mask; shadow = mask translated by (+1,+1) in a second palette entry, drawn under the text.
7. **Colourise**: map on-cells to palette entries chosen in the dialog (text colour, outline colour, shadow colour), creating palette entries if the chosen colours are not present.
8. **Commit**: one command that replaces the affected rectangle (or the whole grid, per the user's choice of "apply into selection" vs "replace canvas").

### 12.3 Coverage and threshold

`coverage(cell) = (1/k²) · Σ alpha(pixel)`. Default threshold 0.35. A lower threshold keeps thin strokes but fattens the whole glyph; a higher one thins it. Exposed as a “thin ↔ bold” slider with the numeric value in a tooltip, because the right value depends on the bead size and the word.

### 12.4 Colour quantisation (for imported or user-supplied colours)

When a text layer is coloured with more than one colour, or when v1.1 adds image import, the mask is quantised to the palette:
- Convert palette hexes and source pixels to **OKLab**; distance in OKLab with the ΔE2000-style weighting on lightness (`ΔL` weight 1.0, `Δa`, `Δb` weight 1.0) is the matching metric. Plain RGB distance is rejected: it maps dark reds to browns and blues to greys.
- Optional **Floyd–Steinberg dithering**, off by default (dithering on a 40-bead-wide word looks like noise; it helps only above ~150 beads).
- Optional palette limit: "use at most N colours", resolved by k-means in OKLab with deterministic seeding, so the same input gives the same output.

### 12.5 Minimum-width guard (the load-bearing part)

The failure mode this prevents: at 20 beads wide, the dot of a letter or the tail of a final yaa disappears, and the user weaves a word that cannot be read. That is the one outcome the product must not allow silently.

The guard is computed, not guessed:

1. Render the text at width `W` (the requested width), producing mask `M_W`.
2. Render a **reference** at `4W` beads and downsample it by 4 with the same coverage rule → `M_ref`.
3. Score: `score = (cells agreeing between M_W and M_ref) / (cells on in either)`. This is a Jaccard index over the two masks, computed on the same lattice.
4. Also compute **stroke continuity**: for each row of `M_W`, the number of runs; and for each connected component, its area. A component under 3 cells that does not exist in `M_ref` counts as noise and is subtracted from the score.
5. Pass when `score ≥ 0.80` and `noiseRatio ≤ 0.05`.
6. If it fails, binary-search `W` upward between the requested width and 200 (11 evaluations, ~40 ms each in the worker) to find `W_min`, the smallest width that passes.
7. The dialog then says, in Arabic: “This text needs a width of at least 43 beads to stay readable. The requested width is 24.”, with a button **“Use 43”**. Below `W_min` the convert button is disabled, not merely warned: the tool refuses.

The thresholds (0.80, 0.05, 4×) are constants in `core/text/guard.ts` with unit tests over a corpus of Arabic words (with and without diacritics, with tatweel, with Latin mixed in, single letters, long words), and a golden table of expected `W_min` per word per font. If a word legitimately fails at every width (a rare glyph combination in a very small font), the dialog falls back to "convert anyway" behind an explicit second confirmation that names the risk.

### 12.6 Performance

200 × 200 grid, k = 12: rasterise ≈ 90 ms, mask ≈ 120 ms, guard ≈ 40 ms per evaluation → p75 under 400 ms in the worker, no jank. The live preview uses a 2× downsample and only the mask step.

## 13. Stitch geometry (specification)

Every rule below is either **confirmed** by published instruction from a recognised beadwork source (cited inline; full URLs in Appendix B) or **open** for hands-on confirmation (§13.9). Nothing here is the author's opinion dressed up as fact.

### 13.1 The half-bead lattice

All positions are on a **half-bead lattice**: x and y are integers in half-bead units, so a half-bead offset is exactly representable and no float drift accumulates. A bead is 2 × 2 half-units.

### 13.2 Loom

- A loom chart is rows and columns of bead-shaped rectangles; beads sit straight in both directions, so the grid is square and rows stack directly (Spruce Crafts, "How to Bead from a Loom Pattern and Chart").
- Every row has `W` beads; `rowCounts[r] = W`; `rowOffsets[r] = 0`.
- Work is added one straight row at a time and the word chart's order is simply the order across the row (Pattern Attic, "Reading Bead Charts and Word Charts").
- **Orientation is a setting, not an assumption.** Row 1 may be the bottom row or the top row depending on how the piece is set up, and the honest rule is to decide before the first row and write it on the chart (Pattern Attic). The project stores `firstRowAt: 'bottom' | 'top'` (default bottom) and the chart header prints it.
- Loom charts are also workable in square stitch because the alignment is identical (Spruce Crafts). Square stitch is out of scope in v1; the note matters because it confirms the grid is a true square.

### 13.3 Peyote — even count

- Beads do not sit on top of each other; every row is staggered half a bead, like bricks (MiyukiBeading, "How to read an even count peyote stitch pattern"; Pattern Attic).
- **Rows 1 and 2 are strung together as one strip.** The first beads picked up make up both rows, which is why charts start with "rows 1 & 2" (MiyukiBeading; Three Fates Design, "How to read an even count peyote graph"; Interweave, "How to Read a Peyote Stitch Pattern").
- **Direction alternates every row.** In the standard reading, rows 1–2 run left to right, row 3 right to left, row 4 left to right; word charts print `(L)` and `(R)` at the start of each row for exactly this reason (MiyukiBeading's worked example).
- "Up-beads" are the beads that stick up out of the previous row; they are what the needle passes through to add the next row (MiyukiBeading; Interweave).
- Counting convention: an even count refers to beads in the up *and* down positions together, so a drawn chart row can contain an odd number of beads while the stitch is still even-count (Three Fates Design states this explicitly). The editor treats `W` as the drawn row width and treats `W mod 2 = 0` for even-count as a warning the user can override.
- Model: `rowOffsets[r] = r mod 2`; `rowCounts[r] = W`; direction for row `r` = `r mod 2 === 0 ? startSide : opposite(startSide)`.

### 13.4 Peyote — odd count and the turn bead

- Odd-count flat peyote starts with an odd number of beads, and the first string again makes rows 1 and 2 (Interweave, "Stitch Tips: Odd-Count Flat Peyote Stitch").
- **Every odd row ends with a turnaround.** Traditional method: string 1 bead, pass the needle under the nearest thread loop at the end of the beadwork, then pass back through the last bead strung to step up for the next row (Interweave). ThreadABead teaches the same turn by bringing the tail thread up, passing the needle and thread around it, and going back through the last bead picked up.
- The turnaround therefore sits on **one consistent edge**: in the standard orientation the left edge carries the odd-count turnarounds and the right edge looks like even-count peyote (Interweave).
- Other turnarounds exist (a square-stitch add-on, a clockwise or counter-clockwise figure-eight add-on) and are the beader's preference; they change the working path, not the chart (Interweave).
- **The editor marks, it does not teach.** The turn bead is drawn with a distinct marker on the odd-row end, the row header names it, and the word chart appends "turn bead" to that row. The tool does not choose a turnaround method.
- Model: `oddCount: true`, `W` odd, `turnSide: 'left' | 'right'` (default: the edge that is not `startSide`), `turnBead[r] = (r mod 2 === 1)`.
- The number of beads picked up per physical row in odd-count differs from the drawn width by one on even rows (ThreadABead's worked example: 11 beads on odd rows, 10 on even rows). The chart keeps a constant drawn width for legibility and the word chart states the count to pick up per row. **This convention is flagged for confirmation as O1 in §13.9.**

### 13.5 Brick

- The base row is a **ladder**: beads joined side by side, the thread passing through each neighbour again (MiyukiBeading, "Brick Stitch"; Wevy, "How to read a brick stitch pattern").
- Every other row sits half a bead over, and **each new bead is sewn under the thread bridge between two beads of the row below** — under a loop of thread, not through a bead (Wevy; MiyukiBeading).
- **Every new row starts with 2 beads, for both increasing and decreasing**, then continues with one bead per bridge (MiyukiBeading, steps 2–5).
- **Increase**: an extra bead under the same bridge at the end of the row makes the row half a bead wider on that side; adding at both ends makes it wider on both sides (MiyukiBeading, step 3: "On both sides this row is one half bead wider than the previous row"). Wevy describes the same result as "a row one bead longer than the row below, made by putting two beads on one bridge".
- **Decrease**: the row starts under the second bridge instead of the first and stops before the last bridge, making it half a bead narrower on each side (MiyukiBeading, steps 4–5; Artbeads, "How to Decrease and Increase Brick Stitch", shows the same edge move for a pointed shape).
- **The work is turned after every row**, so each row reads the other way (Wevy).
- Editor rule: each row stores its own `count` and `offset`; the validator checks **support** (every bead sits under a bridge between two beads below, except an edge bead added as an increase, which hangs on one bridge plus thread) and **flags** a row that changes by more than two beads instead of blocking it. Corners outside the piece are hatched as "not part of the piece", never drawn as empty cells.

### 13.6 Row direction and chart orientation

- Loom: one direction throughout; the first row's edge is a project setting printed on the chart (Pattern Attic).
- Peyote and brick: direction alternates row by row, and charts mark it with numbered rows and arrows. "Typical patterns use odd rows going right to left and even rows returning left to right, but always confirm the starting point. Missing arrows or inconsistent numbering is a common red flag in poorly drafted patterns" (Jewelry From Beads, "Reading Beadweaving Patterns & Charts").
- **Therefore the tool always prints**: row numbers, a direction arrow on every row, the working letters `(L)`/`(R)` in the word chart for peyote and brick, and the first-row edge in the chart header. A chart without direction markers is a defect, not a style choice.
- For an Arabic-first interface the default start side is the right, but `(R)` and `(L)` in the word chart always refer to **the physical piece**, not to the screen, and the chart can be mirrored for reading without mirroring the piece. This distinction is printed on the chart itself.

### 13.7 Conversion between stitches

- The colour sequence of a row is stitch-independent: ThreadABead ships the same picture pattern for brick and for peyote and says the same pattern "can be used for both stitches, they are just followed in different ways".
- **Loom → peyote**: the colour order per row is identical, but peyote staggers every row half a bead, so the picture is offset on the needles even though the colour sequence is right (Pattern Attic). Lossless in colour; geometry re-indexed.
- **Loom → brick**: brick's valley structure means a straight-sided rectangle needs edge increases, and the edges change. Lossy at the edges.
- **Brick → loom / peyote**: rows are padded to the widest row; padding cells are empty. Lossy at the edges.
- **Peyote ↔ brick**: both are staggered, so the colour sequence survives, but brick rows may vary in count while peyote rows are uniform. Lossy at the edges only.
- Process (unchanged from v1.0): preview the diff, highlight added and removed cells, require a second confirmation above 5% removal, keep palette and cost, one undo step.

### 13.8 What the editor enforces and what it only warns about

| Situation | Behaviour |
|---|---|
| A bead with no support under it (brick) | Blocked, cell highlighted |
| A brick row changing by more than 2 beads | Warning on the row header, not blocked |
| Even-count peyote with an odd drawn width | Warning, overridable |
| Odd-count peyote with an even drawn width | Warning, overridable |
| Missing turn bead on an odd row | Auto-inserted as a marker, undoable |
| Chart exported without direction arrows | Impossible: the export always prints them |
| Conversion removing more than 5% of filled cells | Second confirmation |

### 13.9 Confirmed versus open

**Confirmed by published instruction (sources in Appendix B):**

| # | Rule | Source |
|---|---|---|
| C1 | Loom = square grid, one straight row at a time, word chart in row order | Spruce Crafts; Pattern Attic |
| C2 | Loom row 1 may be top or bottom; decide before the first row | Pattern Attic |
| C3 | Peyote rows stagger half a bead; up-beads are what the next row passes through | MiyukiBeading; Interweave |
| C4 | Peyote rows 1 and 2 are strung as one strip | MiyukiBeading; Three Fates; Interweave |
| C5 | Peyote direction alternates; word charts print (L)/(R) per row | MiyukiBeading |
| C6 | Odd-count peyote turns at the end of every odd row; traditional turn = 1 bead, under the end loop, back through the last bead | Interweave; ThreadABead |
| C7 | The turnarounds sit on one consistent edge of the piece | Interweave |
| C8 | Brick base row is a ladder | MiyukiBeading; Wevy |
| C9 | Brick beads hang under the thread bridge between two beads below | Wevy; MiyukiBeading |
| C10 | Brick rows start with 2 beads for both increase and decrease | MiyukiBeading |
| C11 | Brick increase adds half a bead at an end; decrease removes half a bead at an end | MiyukiBeading; Artbeads |
| C12 | Brick work is turned after every row, so direction alternates | Wevy |
| C13 | Charts should number rows and draw direction arrows; missing arrows is a drafting defect | Jewelry From Beads |
| C14 | The same picture pattern can be worked in peyote or brick, followed differently | ThreadABead |
| C15 | Loom → peyote keeps the colour order but the picture offsets half a bead | Pattern Attic |

**Open — needs hands-on confirmation before Phase 4 ships (a person, a needle, twenty minutes):**

| # | Question | Why it matters | Default until confirmed |
|---|---|---|---|
| O1 | In odd-count peyote, does the word chart state the picked-up count per physical row (11 on odd rows, 10 on even rows) or the drawn width for every row? | Wrong counts produce a piece one bead narrow on every even row | Word chart states the picked-up count; chart keeps a constant drawn width |
| O2 | How many beads may one brick row add or remove at each end in normal work? Sources describe one bead per side; is more ever legitimate? | The validator's warning threshold | Warn above 2 beads per row; never block |
| O3 | Should the chart's row 1 sit at the bottom (the common convention) or at the top, for the owner's own reading habit? | The default for every new project | Bottom, changeable per project |
| O4 | Loom → brick: does the edge loss (one bead per row at the turning edge) match a real conversion of a 20 × 20 test piece? | The conversion warning's wording | Lossy at one edge, previewed before commit |

O1–O4 are answered by working a 10 × 10 piece of each stitch and comparing it with the chart the tool prints. That is a Phase 4 gate, not a blocker for Phases 0–3.

## 14. Security

A static app has no server to defend, so the attack surface moves to the browser, the imported file, and the supply chain. What replaces server-side security, concretely:

### 14.1 Threat model

| Threat | Vector | Impact | Control |
|---|---|---|---|
| Stored XSS | Project name, palette code/name, text field rendered as HTML | Script runs with the app's origin, can read all projects | No `innerHTML`, no `dangerouslySetInnerHTML`, no `eval`/`new Function`; all user text goes through React text nodes; CSP blocks inline script |
| Malicious import | Crafted `.bead.json` | Memory exhaustion, prototype pollution, crash | Zod strict schema; size caps; `Object.create(null)` for maps; no deep merge of untrusted objects; reject unknown keys; parse in a worker with a watchdog |
| Supply chain | npm dependency compromise | Arbitrary code in the bundle | Six runtime deps, exact pins, committed lockfile, `ignore-scripts=true`, Dependabot weekly, `npm audit` in CI, no postinstall |
| Data exfiltration | Any network call | User projects leave the device | `connect-src 'self'`; zero analytics; no CDN; fonts self-hosted; a CI check greps the bundle for external URLs |
| Clickjacking | Framing the app | UI redress | `frame-ancestors 'none'` where headers are possible (Cloudflare Pages `_headers`); documented limitation on GitHub Pages (meta CSP cannot express it) |
| Shared-device exposure | Another person opens the browser | Projects visible | Stated in the UI: storage is local and unencrypted; export + clear is the control; no fake "lock" |
| Malicious paste | Pasted JSON/text | Injection | Paste of a project file goes through the same validation as import |
| Export filename | `../../x` in project name | Odd filenames | Sanitiser strips separators, control chars, leading dots; length cap |

### 14.2 CSP

Delivered as a `<meta http-equiv="Content-Security-Policy">` tag for GitHub Pages, and as a real header on Cloudflare Pages:

```
default-src 'self';
script-src 'self';
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:;
font-src 'self';
connect-src 'self';
worker-src 'self' blob:;
object-src 'none';
base-uri 'none';
form-action 'none';
frame-ancestors 'none'
```

`style-src 'unsafe-inline'` is required by React's inline `style` attributes; it is documented as an accepted residual risk because there is no HTML injection path for styles to exploit. No `unsafe-eval`, no remote origins, no `data:` in `script-src`.

### 14.3 Data protection

- All data stays in IndexedDB on the device; nothing is transmitted.
- No secrets exist in the codebase (nothing to leak); a CI secret scan runs anyway (`gitleaks`) so the habit is enforced.
- Exported files are the user's own data, unencrypted by design, with a note in the export dialog.
- No third-party scripts, pixels, or fonts at runtime.

### 14.4 Dependency and build policy

- Runtime deps pinned exactly; `npm ci` only; lockfile reviewed in PRs.
- `npm audit --omit=dev --audit-level=moderate` must pass in CI.
- Bundle scanned for external URLs and for `eval` in CI.
- Licences: MIT for code (open decision D8), OFL for bundled fonts with their licence files included, attribution page in the app.

## 15. Privacy

- No accounts, no analytics, no telemetry, no cookies, no fingerprinting.
- The app makes zero network requests after load; the service worker serves everything.
- If usage numbers are ever wanted for the portfolio, the honest option is a self-hosted, cookie-less counter behind an explicit opt-in, and that is P2 and a separate decision. v1 ships with none.

## 16. Performance targets

Measured on a mid-range Android phone (4 GB RAM, Chrome) throttled to "Fast 3G" for load and unthrottled for interaction; desktop measured on a 2020 laptop.

| Metric | Target | How measured |
|---|---|---|
| Cold load to interactive | ≤ 2.0 s (4G), ≤ 4.0 s (Fast 3G) | Lighthouse, `performance.measure` on first paint of canvas |
| Initial JS (gzip) | ≤ 180 KB | `rollup-plugin-visualizer` + CI size check |
| App shell precache | ≤ 2.5 MB | Workbox manifest size |
| Full repaint, 200 × 200 at 100% | ≤ 16 ms | `performance.now()` around a forced repaint, in an automated bench |
| Full repaint, 400 × 400 | ≤ 33 ms | same |
| Pan/zoom | 60 fps sustained (≤ 16.7 ms per frame) | DevTools performance trace, scripted gesture |
| Pencil stroke latency (touch) | ≤ 50 ms pointer-to-pixel | `pointerdown` → paint timestamp |
| Text conversion 200 × 200 (worker) | p75 ≤ 400 ms | bench over 20 words |
| Guard search | ≤ 500 ms worst case | bench |
| PDF export, 200 rows | ≤ 3 s | bench |
| Memory, 1,000 × 2,000 pattern | ≤ 60 MB heap | Chrome memory panel |
| Lighthouse PWA | installable, all checks pass | CI |
| Lighthouse Performance | ≥ 95 desktop, ≥ 90 mobile | CI |
| Lighthouse Accessibility | ≥ 95 | CI |

Budgets are enforced in CI: a PR that regresses the JS budget or the repaint bench fails.

## 17. Accessibility

Target: WCAG 2.2 AA.

- Every control reachable and operable by keyboard; visible focus ring (2 px accent, 2 px offset) never removed.
- Touch targets ≥ 44 × 44 px, ≥ 8 px apart.
- Contrast ≥ 4.5:1 for text, ≥ 3:1 for UI boundaries; the accent green on white is checked at build time.
- Canvas has an accessible alternative: a "table view" for patterns up to 60 × 60 that renders an ARIA grid with symbol letters, plus a text summary (“41 × 61 beads, 7 colours, cost EGP 184.50”) that a screen reader can read for any size.
- Every tool change announces via a polite live region (“Pencil tool”).
- Colour is never the only carrier of meaning: chart mode shows symbols; the cost table names colours; the palette shows codes.
- `prefers-reduced-motion` disables the marching-ants animation and the sheet transitions.
- Text zoom to 200% without loss of function; the layout is fluid, not fixed.
- No timed interactions; no autoplay; no flashing above 3 Hz.

## 18. Internationalisation

- Arabic is the source language, not a translation. Copy is authored in Arabic and reviewed for natural phrasing (no machine-translated UI strings).
- Numbers follow the project's numeral style (R-SET-2a): Arabic-Indic through `Intl.NumberFormat('ar-EG')` or Western through `Intl.NumberFormat('en')`. The same style is used in the cost panel, the canvas headers, the word chart, and the PDF and image exports. JSON and file names always use Western digits, because a file format is not a display surface.
- Currency per project; `Intl.NumberFormat` with `style: 'currency'`.
- Dates via `Intl.DateTimeFormat('ar-EG')`.
- English UI (P1) is a second message catalogue; strings live in `lib/i18n/ar.ts` and `en.ts`, typed so a missing key fails the build.
- Bead terminology: a glossary in the app (Appendix A) so the Arabic terms for pattern, row and turn bead are used consistently.

## 19. Testing strategy

### 19.1 Layers

| Layer | Tool | What it covers | Gate |
|---|---|---|---|
| Unit | Vitest | geometry, commands, cost maths, io/validation, mask maths, quantisation | ≥ 90% lines on `core/`, ≥ 70% overall |
| Property | fast-check | undo/redo round-trip identity, serialise→parse identity, conversion invariants, cost monotonicity | 1,000 cases per property |
| Golden | Vitest + fixtures | text masks and `W_min` per word/font; frozen hashes so a font or algorithm change is visible | exact match, updated only by an explicit PR |
| Component | Vitest + Testing Library | dialogs, panels, keyboard maps | behaviour, not snapshots |
| E2E | Playwright | create → type → convert → cost → export → reload → reopen; offline; install | must pass on CI |
| Visual | Playwright screenshots | editor at 1440 × 900 and 390 × 844, light theme, 3 stitches | diff review per PR |
| A11y | axe-core in Playwright | every screen, zero serious violations | fail on serious |
| Manual | device matrix | iPhone Safari 17+, Android Chrome, Chrome, Firefox, Safari desktop | before each release |

### 19.2 Test data

A fixture corpus of 24 Arabic words and phrases: single letters (baa, ayn), connected forms (basm), final forms (taa marbuta), diacritics (Muhammad), tatweel, mixed (Sarah 2026), a long phrase, and two words that are known to be hard at small widths. Each has an expected `W_min` per font and a frozen mask hash.

### 19.3 Definition of done (per feature)

Code + types + unit tests + one E2E path + Arabic copy + a11y check + a screenshot at desktop and phone size + a line in the phase file. A feature without tests is not done, and a feature without a screenshot has not been reviewed.

## 20. Deployment and operations

Full detail in `docs/OPERATIONS.md`. Summary:

- **Two static targets, one build.** GitHub Pages at `/<repo>/` (Vite `base` set from an env var), Cloudflare Pages at the root. Both from the same commit.
- **No server, no secrets, no environment configuration** beyond the base path.
- **CI**: typecheck → lint → unit → build → size budget → e2e → a11y → deploy. Failing any gate blocks the deploy.
- **Versioning**: app semver (`0.x` during build), pattern schema version independent, build hash shown in About.
- **Rollback**: revert the commit and redeploy (≤ 10 minutes); the service worker's update prompt means a rollback reaches users on their next visit, not instantly — documented.
- **Caching**: hashed assets immutable for a year; `index.html` and the service worker no-cache.
- **Monitoring**: none in v1 beyond an optional external uptime ping on the URL. No error reporting (privacy).
- **Backup**: the user's export is the backup; the app says so in Settings and in the export dialog.

## 21. Project file tree

```
bead-studio/
├── AGENTS.md
├── README.md
├── LICENSE                     # MIT (decision D8)
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── playwright.config.ts
├── .npmrc                      # ignore-scripts=true
├── .nvmrc
├── .editorconfig
├── .gitignore
├── docs/
│   ├── PRD.en.md
│   ├── PRD.ar.md
│   ├── OPERATIONS.md
│   ├── phases/
│   │   ├── phase-0-foundation.md
│   │   ├── phase-1-document-and-canvas.md
│   │   ├── phase-2-palette-and-cost.md
│   │   ├── phase-3-arabic-text-engine.md
│   │   ├── phase-4-peyote-and-brick.md
│   │   ├── phase-5-exports-and-weaving.md
│   │   └── phase-6-pwa-deploy-and-showcase.md
│   └── adr/
│       ├── 0001-canvas-2d-over-svg.md
│       ├── 0002-react-for-chrome-only.md
│       └── 0003-pdf-via-canvas-pages.md
├── public/
│   ├── icons/                  # 192, 512, maskable, apple-touch
│   ├── fonts/                  # Cairo, Amiri, Noto Naskh Arabic, IBM Plex Sans Arabic + OFL.txt
│   ├── manifest.webmanifest
│   └── favicon.svg
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── app/
│   │   ├── routes.tsx
│   │   ├── layout/             # Shell, TopBar, BottomBar, Panels
│   │   └── theme/              # tokens.css, theme.ts
│   ├── core/
│   │   ├── model/
│   │   │   ├── document.ts     # PatternDocument, factory, invariants
│   │   │   ├── cells.ts        # typed-array helpers, RLE
│   │   │   └── palette.ts
│   │   ├── geometry/
│   │   │   ├── lattice.ts
│   │   │   ├── loom.ts
│   │   │   ├── peyote.ts
│   │   │   ├── brick.ts
│   │   │   └── convert.ts
│   │   ├── commands/
│   │   │   ├── types.ts
│   │   │   ├── history.ts
│   │   │   └── cell-commands.ts
│   │   ├── text/
│   │   │   ├── normalize.ts
│   │   │   ├── raster.ts       # OffscreenCanvas rasterise + mask
│   │   │   ├── guard.ts        # readability score, W_min search
│   │   │   └── fonts.ts
│   │   ├── quantize/
│   │   │   ├── oklab.ts
│   │   │   ├── nearest.ts
│   │   │   └── dither.ts
│   │   ├── cost/
│   │   │   ├── money.ts        # integer minor units
│   │   │   └── calculate.ts
│   │   └── io/
│   │       ├── schema.ts       # zod
│   │       ├── serialize.ts
│   │       ├── parse.ts
│   │       └── migrate.ts
│   ├── render/
│   │   ├── renderer.ts
│   │   ├── viewport.ts
│   │   ├── layers.ts
│   │   ├── hit-test.ts
│   │   └── styles.ts
│   ├── workers/
│   │   ├── text.worker.ts
│   │   └── export.worker.ts
│   ├── features/
│   │   ├── project/            # list, new, open, delete, import
│   │   ├── editor/             # canvas host, tools, gestures, selection
│   │   ├── text/               # dialog, preview, guard UI
│   │   ├── palette/            # colours, bead types
│   │   ├── cost/
│   │   ├── exports/            # pdf, png, json
│   │   ├── weave/              # reading mode, progress
│   │   └── settings/
│   ├── ui/                     # Button, Sheet, Dialog, Field, Table, Toast, Icon
│   ├── lib/
│   │   ├── storage/            # idb wrapper, migrations
│   │   ├── i18n/               # ar.ts, en.ts, t()
│   │   ├── format/             # numbers, money, dates, filenames
│   │   └── env.ts
│   └── styles/                 # global.css, print.css
└── tests/
    ├── unit/                   # mirrors src/core
    ├── e2e/
    ├── fixtures/
    │   ├── patterns/           # v1 project files, valid and invalid
    │   └── text/               # expected W_min table, mask hashes
    └── bench/
```

## 22. Phases

Each phase has its own file in `docs/phases/` with tasks, acceptance criteria, tests, and the screenshot evidence required. Sequence and rough effort:

| Phase | Name | Effort | Exit criterion (one line) |
|---|---|---|---|
| 0 | Foundation | 1–2 d | Live URL on both hosts, CI green, RTL shell, Lighthouse baseline recorded |
| 1 | Document and canvas | 3–4 d | 200 × 200 editable at 60 fps, undo/redo, autosave, reopen identical |
| 2 | Palette, bead library, cost | 2–3 d | Cost maths exact and tested; per-type pricing works |
| 3 | Arabic text engine | 4–5 d | 24-word corpus converts with a computed `W_min`, p75 < 400 ms, golden tests |
| 4 | Peyote and brick | 3–4 d | Staggered geometry correct, conversion with diff, domain rules confirmed |
| 5 | Exports and weaving mode | 3–4 d | Arabic PDF checked page by page at 300 DPI; weaving progress persists |
| 6 | PWA, deploy, a11y, showcase | 2–3 d | Offline install works, axe clean, two demo patterns, README with screenshots |

Total: roughly 18–25 working days of focused work, excluding the owner's review time.

## 23. Risks

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | Arabic text at small widths is unreadable even at `W_min` for some words | Medium | High (hero feature) | Computed guard with refusal; per-word golden tests; "convert anyway" behind explicit confirmation; font choice as a lever |
| R2 | Font rendering differs across browsers, so masks differ | Medium | Medium | Golden tests run on Chromium; visual regression on WebKit; guard is metric-based, not pixel-hash-based, so small differences do not break it |
| R3 | Stitch row rules wrong for odd-count peyote / brick increases | Medium | High (weaving errors) | Domain validation with a practitioner before Phase 4 (D7); validator warns rather than silently accepts |
| R4 | IndexedDB cleared by the browser or the user | Medium | High (data loss) | `persist()`, quota display, export-first copy, checksum + recovery screen |
| R5 | PDF Arabic breaks (shaping, bidi) | Low | High | Pages are canvas images drawn by the browser's own shaper; visual check of every page in Arabic before release |
| R6 | Scope creep into image import / cloud | Medium | Medium | Explicit non-goals; P2 list; phase exit criteria |
| R7 | Performance collapse on large patterns | Low | Medium | Typed arrays, RLE painting, culling, benches in CI with budgets |
| R8 | Accessibility of a canvas app | Medium | Medium | Table view + text summary, keyboard map, axe in CI |
| R9 | The showcase reads as unfinished without demo content | Medium | Medium | Phase 6 ships two real demo patterns and a landing state that already looks complete |

## 24. Decisions

### 24.1 Closed (owner's answers, 21 December 2026)

| # | Decision | Answer |
|---|---|---|
| D1 | Product name | **«نول» / Nawl**, repo `bead-studio` |
| D2 | Default pattern font | **Cairo** default; all four OFL fonts bundled |
| D3 | Price entry | **Per bead and per pack**, per pack is the default |
| D4 | Currency | **EGP default**, changeable per project |
| D5 | v1 scope | **As written**: no photo import, no cloud, no dark theme, Arabic UI only (English P1) |
| D6 | Stitch rules | **Resolved by research** in §13, with four open questions (O1–O4) for hands-on confirmation at Phase 4 |
| D7 | Licence and repo | **Public repo, MIT code, CC BY 4.0 demo patterns** |
| D8 | Demo content | **The word «بنان»** with ornament and colour around it, not a bare word on an empty grid; two or three motifs, specified in Appendix E |
| D9 | Numerals and exports | **Arabic-Indic and Western, user's choice, saved per project**, applied to screen and export; **image export (PNG) is a required export**, not an extra |

### 24.2 Still open

Only the four stitch questions in §13.9 (O1–O4). They are answered by working one small test piece per stitch and comparing it with the printed chart. They block Phase 4, not Phases 0–3.

## 25. Appendices

### Appendix A — Glossary (Arabic term, transliterated)

| Term (Arabic UI, transliterated) | English | Meaning in this app |
|---|---|---|
| kharaza | bead | One cell |
| namat / battarn | pattern | The whole design |
| saf | row | A horizontal line of beads |
| amoud | column | A vertical line of beads |
| nawl | loom | Loom stitch; also the product's working name |
| gharzet baytout | peyote stitch | Offset stitch, one bead up, one across |
| gharzet el-toub | brick stitch | Offset stitch worked into the valleys of the row below |
| kharazet el-dawaran | turn bead | The extra bead at the end of an odd-count peyote row |
| mokhattat el-kalimat | word chart | Row-by-row written instructions |
| lawhet el-alwan | palette | The colours used in the pattern |
| no' el-kharaz | bead type | A physical bead product with its own price |
| taklefet el-namat | pattern cost | Total money for the beads used |

### Appendix B — Sources reviewed

- elbead — https://elbead.com/ (home, feature and export descriptions), 21 Dec 2026.
- Biser Studio — https://biserstudio.com/en and /en/pricing, 21 Dec 2026.
- Wevy — https://wevyapp.com/ and /pricing, 21 Dec 2026.
- MakeBead — https://makebead.com/, 21 Dec 2026.
- BeaderDesk — https://beaderdesk.com/, 21 Dec 2026.
- Cairo font, OFL 1.1 — https://github.com/google/fonts/tree/main/ofl/cairo.
- Amiri font, OFL 1.1 — https://github.com/google/fonts/tree/main/ofl/amiri.
- Canvas 2D text rendering and `ctx.direction` — WHATWG HTML Standard, canvas section.

**Beadwork sources consulted for §13 (all read 21 December 2026):**

- Interweave, "Stitch Tips: Odd-Count Flat Peyote Stitch" (Tammy Honaman, adapted from *The Peyote Stitch Companion*, Melinda Barta) — https://www.interweave.com/article/beading/peyote-stitch/stitch-tips-odd-count-flat-peyote-stitch/
- Interweave, "How to Read a Peyote Stitch Pattern" — https://www.interweave.com/article/beading/how-to-read-a-peyote-stitch-pattern/
- MiyukiBeading, "How to read an even count peyote stitch pattern" — https://www.miyukibeading.com/how-to-read-an-even-count-peyote-stitch-pattern/
- MiyukiBeading, "Brick Stitch" (ladder base, increase and decrease steps) — https://www.miyukibeading.com/tutorial-brickstitch/
- Three Fates Design, "How to read an even count peyote graph" — https://threefatesdesign.com/2024/01/17/tutorial-how-to-read-an-even-count-peyote-graph/
- ThreadABead, "Odd Count Peyote" (row-by-row counts and the turn) — https://www.threadabead.com/Learning/stitches-peyote-odd-count
- ThreadABead, "Learn Brick Stitch" (same picture pattern for brick and peyote) — https://www.threadabead.com/Learning/stitches-brick
- Wevy, "How to read a brick stitch pattern" (ladder, bridges, increase and decrease definitions, turn each row) — https://wevyapp.com/guides/how-to-read-brick-stitch-pattern
- Artbeads, "How to Decrease and Increase Brick Stitch" — https://artbeads.com/design-studio/how-to-brick-stitch/
- The Spruce Crafts, "How to Bead from a Loom Pattern and Chart" — https://www.thesprucecrafts.com/read-a-loom-beading-pattern-340280
- The Pattern Attic, "Reading Bead Charts and Word Charts" (loom vs peyote orientation, decide the first row before you start) — https://thepatternattic.com/learn/tutorials/reading-bead-charts
- Jewelry From Beads, "Reading Beadweaving Patterns & Charts" (direction arrows, missing arrows as a drafting defect) — https://jewelryfrombeads.com/techniques/how-to-read-beadweaving-patterns-charts/

### Appendix C — Sample project file

```json
{
  "schemaVersion": 1,
  "app": { "name": "bead-studio", "version": "0.1.0" },
  "project": {
    "id": "01JQ8Z3M5V", "name": "Sara", "createdAt": "2026-12-21T10:00:00Z",
    "updatedAt": "2026-12-21T10:20:00Z", "stitch": "loom",
    "width": 41, "height": 21, "beadMm": 1.6, "startSide": "right",
    "currency": "EGP", "wastePct": 10, "extraCostsMinor": 0
  },
  "beadTypes": [
    { "id": "bt1", "label": "Delica 11/0", "sizeMm": 1.6, "priceBasis": "per_pack",
      "unitPriceMinor": 4500, "packSize": 500, "currency": "EGP" }
  ],
  "palette": [
    { "code": "DB-0010", "name": "Black", "hex": "#101010", "beadTypeId": "bt1", "symbol": "A" },
    { "code": "DB-0001", "name": "White", "hex": "#F7F5EF", "beadTypeId": "bt1", "symbol": "B" }
  ],
  "grid": { "encoding": "rle", "rows": [
    { "offset": 0, "count": 41, "runs": [[1, 41]] },
    { "offset": 0, "count": 41, "runs": [[1, 8], [0, 25], [1, 8]] }
  ]},
  "progress": { "encoding": "rle", "rows": [] }
}
```

### Appendix D — What "done" looks like for the showcase

A visitor opens the URL on a phone, sees a finished-looking Arabic pattern, types their own name in ten seconds, gets a chart with a cost in EGP, exports a PDF, installs the app, and turns off their data. Nothing in that path asks for an account, shows a paywall, or breaks. That is the product.

### Appendix E — Demo content (D8)

The landing state is the product's first impression, so it ships with a finished pattern rather than an empty grid.

**Hero pattern — «بنان»**

- Stitch: loom, 51 × 71 beads (Delica 11/0, 1.6 mm), which is about 8.2 × 11.4 cm.
- The word «بنان» in Cairo Bold, fitted to 37 beads wide (comfortably above the guard's minimum for this word), centred vertically at rows 30–40.
- Around it: a symmetrical frame built from two mirrored motifs — a stepped diamond at each end of the word, and a running vine of single beads along the top and bottom margins, so the piece reads as a finished bracelet rather than a word on a grid.
- Palette: five entries, four of them a warm-to-cool progression and one metallic for the word's outline (outline = 1-cell dilate, so the word stays legible against the pattern).
- Progress: the landing state opens with rows 1–12 already ticked in weaving mode, so the "continue where you left off" promise is visible without a click.

**Second demo — peyote**

- The same word at 41 × 61 in peyote even-count, one colour lighter, no frame. It proves the same design crosses stitches (C14) and shows the staggered grid.

**Third demo — brick**

- A small brick-stitch motif (a 21-row diamond with edge increases and decreases), which demonstrates the brick geometry and the increase/decrease rules of §13.5 in something a person can look at.

**Rules for demo content**

- All three patterns are exported to PDF and PNG as part of Phase 6 and those exports are the proof that the export path works on real content.
- No supplier names, no brand codes on the demo beads (D5: no supplier relationship).
- The demo patterns are licensed CC BY 4.0 (D7) and live in `public/demo/` as project files, so a visitor can open them, not just look at them.

## 26. Change log

**v1.1 — 21 December 2026**

1. Decisions D1–D9 closed and recorded in §24.1.
2. §13 rewritten from research with inline citations: loom orientation as a setting, peyote rows 1–2 as one strip, alternating direction and (L)/(R) in the word chart, the odd-count turn bead and its consistent edge, brick ladder base and bridge support, brick increases and decreases, and a corrected brick row rule (the v1.0 "|Δcount| ≤ 1" rule was wrong and is replaced by support validation plus a ±2 warning).
3. New §13.9: 15 confirmed rules with sources, and 4 open questions with defaults, so nothing is left as opinion.
4. Image export promoted to a first-class export (R-EXP-3, R-EXP-3a, F-11): PNG required, JPEG P1, scale, transparency, legend, row numbers, 300 DPI print size, same facts as the PDF cover.
5. Numeral style is now a per-project setting (R-SET-2a, F-21a, §18), applied to screen and to every export.
6. Demo content specified in Appendix E: «بنان» with ornaments, plus a peyote and a brick demo, all shipped as openable project files.
7. Conversion section (§13.7) restated on a sourced basis: colour sequence is stitch-independent; loss is at the edges only.
