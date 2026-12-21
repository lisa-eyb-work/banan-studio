# Phase 5 — Exports and weaving mode

**Effort:** 3–4 days. **Depends on:** Phases 2–4. **PRD:** §7.9–7.11, §11.

## Goal

The pattern leaves the app in a form a person can work from: a correct Arabic PDF, a PNG, a re-openable project file, and a reading mode that keeps the user's place.

## In scope

- Word chart view (virtualised) with row number, direction, run-length counts, turn beads.
- PDF export: cover (name, thumbnail, dimensions, counts, cost), chart pages (row/column numbers, symbols, 300 DPI), word chart pages, materials list. A4 default, Letter option. Pages composed with `pdf-lib` from canvas-rendered images.
- PNG export: 1×/2×/4×, transparent option, chart or realistic style.
- JSON export/import with the full v1 schema, Zod validation, migrations harness, checksum, and Arabic error messages that name the field.
- Realistic preview (P1): bead shape with hole, highlight, subtle seam; toggle in the canvas and in exports.
- Weaving mode: full screen, current row highlighted, word chart line above, tap to mark progress, progress bitset persisted, Wake Lock with silent failure, exit restores viewport.
- Export progress and cancel for anything over 200 ms (worker).

## Out of scope

Selectable-text PDF (P2), SVG export, share cards (P2).

## Tasks

- [ ] Word chart view + virtualisation test at 1,000 rows.
- [ ] PDF layout engine: pagination, headers, footers, page numbers in Arabic-Indic, symbol legend.
- [ ] Arabic text in PDF verified page by page at 300 DPI (shaping, bidi, no clipped glyphs, no reordered digits).
- [ ] PNG export with DPR-correct scaling.
- [ ] Schema, validation, migrations, fixtures (valid + 12 invalid files), Arabic error copy.
- [ ] Weaving mode with progress persistence and resume.
- [ ] Realistic preview.
- [ ] File-name sanitiser + tests.

## Acceptance criteria

1. A 41 × 61 pattern exports a PDF whose chart, when printed at 100%, measures correctly for the stated bead size (checked with a ruler on paper, tolerance ±1 mm over 10 cm).
2. Every Arabic string in the PDF is correctly shaped and correctly ordered; the word chart's direction arrows match the stitch.
3. The PDF opens in a phone viewer, a desktop viewer, and prints without clipping.
4. Export → import → identical document (property test on 20 random patterns).
5. Each of the 12 invalid fixtures is rejected with an Arabic message naming the field, and the app stays usable.
6. Weaving mode: mark 10 rows, close the app, reopen, the 10 rows are still marked; Wake Lock failure is silent.
7. A 20 MB file is rejected before parsing; a 1,000 × 2,000 pattern exports within 10 s with progress.

## Tests

- Unit: word chart runs, pagination, schema, migrations, sanitiser.
- Property: export/import identity; import of any mutated fixture never throws an unhandled error.
- E2E: export PDF (download), export JSON, import JSON, weaving progress across reload.
- Visual: PDF pages rendered and inspected; screenshots of the word chart and weaving mode.

## Evidence to send

The exported PDF itself (a real pattern with a real Arabic word), plus screenshots of the word chart and weaving mode on phone and desktop.

## Risks

- R5 (Arabic PDF): mitigated by drawing pages with the browser's shaper; every page is visually checked before release.
- PDF size: 300 DPI chart pages are heavy; cap page count per file and offer 150 DPI for large patterns.
