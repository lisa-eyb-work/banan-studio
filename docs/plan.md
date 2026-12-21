# Banan Studio — the plan

This is the file to read first. Every stage below has a status and measurable acceptance
criteria. A stage is only "done" when its criteria are met and its evidence exists (test count,
screenshots, commit).

Status values: **done**, **working**, **next**, **future**.

Related documents: `docs/decisions.md` (why), `docs/design-system.md` (how it looks),
`docs/qa-checklist.md` (how it is checked), `docs/deploy.md` (how it ships),
`docs/roadmap-2.0.md` (after v1), `docs/3d-plan.md` (3D and the shape system).

## The product

Banan Studio («بنان ستوديو») is an Arabic-first designer for bead jewellery: knot bracelets
(«سوار عُقد», Moroccan loom) and brick-stitch bead earrings («حلقان خرز»). The UI is Arabic,
left-to-right exports carry the maker's numerals, and everything runs in the browser with no
account and no cloud.

## v1 stages

| #   | Stage                                                                                          | Status  | Acceptance criteria                                                                                                                                                                                                                                                                        |
| --- | ---------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Foundations: Vite + TS + React, typed document model, versioned project file                   | done    | File format round-trips through `parse`/`serialise`; invariants validated on every mutation in dev; unit tests for the model.                                                                                                                                                              |
| 2   | Editor: canvas renderer, tools (pencil, eraser, fill, eyedropper, pan), undo/redo, zoom, pinch | done    | Undo restores the exact previous document; drag paints a continuous run; keyboard shortcuts work; unit tests for commands and hit-testing.                                                                                                                                                 |
| 3   | Arabic text → pattern with a computed minimum-width guard                                      | done    | A word that cannot fit its minimum width is refused with a visible reason, never clipped; tests over `tests/fixtures/text/`. Runs on the main thread; the worker path is parked (see decisions D-6).                                                                                       |
| 4   | Palette, bead types, prices, cost calculator                                                   | done    | Cost headline equals the purchase total in whole packs; every number carries a label and a basis; per-line figures sum to the headline; tests for pack rounding.                                                                                                                           |
| 5   | Persistence: IndexedDB autosave, project export/import                                         | done    | Reload restores the last project; a malformed import fails with a code and never half-applies; size caps enforced.                                                                                                                                                                         |
| 6   | PNG export                                                                                     | done    | Exported image matches the on-screen chart, at 2x, with the chosen numerals.                                                                                                                                                                                                               |
| 7   | Knot craft: knot model, geometry, demo bracelet, knots renderer, craft flag                    | done    | The bracelet demo opens as a real project (17 knots × 87 rows, 3 threads); bead mode is hidden behind `VITE_ENABLE_BEADS`; knot tests pass.                                                                                                                                                |
| 8   | 2D bracelet preview: cylinder + flat strip                                                     | done    | Band proportions are physically honest on every screen; cylinder is the default; flat strip one tap away; rim closes on the band's own width.                                                                                                                                              |
| 9   | Mobile shell: one-row header, More sheet, colour strip, five-item bottom bar                   | done    | Measured at 360 / 390 / 430: no horizontal scroll, no element outside the viewport, no clipped text, no touch target under 44×44. Script: `scripts/screens-mobile.mjs`.                                                                                                                    |
| 10  | Row-by-row guide with a progress marker                                                        | working | Guide model + `RowProgressCommand` + tests are in. Remaining: the screen itself (row header, knot strip, next/previous, "row done"), and progress restored with the project. Acceptance: a maker can close the tab mid-bracelet and come back to the same row.                             |
| 11  | Verified DMC palette list                                                                      | next    | Every code in the shipped list is confirmed against a documented public source; an unconfirmed code is not shipped at all; approximate hex is labelled «تقريبي».                                                                                                                           |
| 12  | PDF export + product card | done | Three A4 pages at 2x, readable in print: (1) the chart with the thread legend under it on the same page, (2) the details page — purpose, size, knots, colour share as a percentage with a bar per colour, care and making tips, notes lines, (3) the product card — chart thumbnail, facts, colour chips, notes lines. Numbers are Arabic-Indic (`<Num>`), so the print check reads the rendered pages, not the code. |
| 13  | PWA: install, offline, update                                                                  | working | Build emits a service worker; offline reload serves the shell; install prompt appears on a phone; update path does not serve a stale chart. Needs a real-device check.                                                                                                                     |
| 14  | Documentation bundle (this set)                                                                | done    | `plan.md`, `decisions.md`, `design-system.md`, `qa-checklist.md`, `deploy.md`, `roadmap-2.0.md`, `3d-plan.md` exist, are linked, and are updated in the same commit as the work they describe.                                                                                             |
| 15  | README (Arabic primary + `README.en.md`)                                                       | next    | Arabic README with the Banan logo, then EYB Tech, `@EYB-Tech` link, real desktop + phone screenshots (not mockups), idea, usage steps, features, credits. Last step before deploy, started early enough to not be rushed.                                                                  |
| 16  | Deploy: Cloudflare Pages primary, GitHub Pages fallback                                        | next    | Live URL serves the app with the correct `base`, CSP meta present, service worker active, and the Arabic README's screenshots match the live build.                                                                                                                                        |
| 17  | Bead earrings (brick stitch, closed path)                                                      | future  | See D-15 and `docs/3d-plan.md`: a shape is a closed path + bead width + top cluster + hanger; `mapOntoPath(path, width, pattern)` places beads in brick order and refuses a path whose width is inconsistent. v1 shapes: chevron/triangle, diamond, square, circle, heart, drop, half arc. |
| 18  | Phase 3D: real 3D preview and the shape system                                                 | future  | Not started before stages 10–12. Technical plan and gates: `docs/3d-plan.md`. The 2D preview stays as the fallback and is never removed.                                                                                                                                                   |
| 19  | Phase 2.0 (ten approved features)                                                              | future  | `docs/roadmap-2.0.md`, in the order Ahmed fixed.                                                                                                                                                                                                                                           |

## Rules that apply to every stage

- Arabic UI; English documentation.
- Screenshots of the real app, desktop and phone, before a stage is called done.
- Measurements over opinions: the DOM audit script and the unit tests are the evidence.
- A stage that changes a decision writes the decision line in the same commit (D-rule in
  `decisions.md`).
