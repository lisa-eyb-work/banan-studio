# Phase 1 — Document and canvas

**Effort:** 3–4 days. **Depends on:** Phase 0. **PRD:** §7.1–7.4, §7.12–7.13, §10.3–10.4, §11.

## Goal

The editor exists: a pattern document with a typed-array grid, a renderer that stays at 60 fps, drawing tools, undo/redo, and local persistence that survives a closed tab.

## In scope

- `PatternDocument` model, invariants, factory, RLE cell encoding.
- `DocumentStore` + command history (`apply`/`invert`, sparse diffs, stroke coalescing, 100-command / 64 MB cap).
- Canvas renderer: two layers, DPR handling, viewport culling, run-length row painting, grid lines and row numbers on the overlay.
- Zoom (10%–3200%, anchored), pan (two-finger, space+drag, middle-drag), fit-to-screen, 100%.
- Tools: pencil, eraser, line, rectangle, flood fill (with the 400k cell guard), eyedropper.
- Selection: rectangular marquee, move, copy/paste internal clipboard, mirror, tile.
- Project lifecycle: new (stitch, size, bead size), open, duplicate, delete, rename.
- IndexedDB storage with `idb`: `projects`, `settings`, `meta`; autosave (800 ms debounce + `visibilitychange` + `pagehide`); recovery screen for a corrupt record.
- Status bar: pointer cell, row/column, active colour.

## Out of scope

Palettes with prices (Phase 2), text conversion (Phase 3), other stitches' geometry (Phase 4), exports (Phase 5).

## Tasks

- [ ] Model + RLE + invariants with tests (including a 1,000 × 2,000 allocation test).
- [ ] Renderer with culling; bench: 200 × 200 repaint ≤ 16 ms, 400 × 400 ≤ 33 ms.
- [ ] Pointer layer: mouse, pen, touch; pressure ignored in v1; pointer capture on drag.
- [ ] Gesture layer: pinch zoom, two-finger pan, no page scroll, iOS overscroll contained.
- [ ] Commands for every tool; one drag = one undo step; test undo/redo round-trip identity with fast-check.
- [ ] Storage: save/load/delete; migration harness (empty); corrupt-record recovery screen.
- [ ] Empty, loading and error states for the editor and the project list.
- [ ] Keyboard map (desktop) for tools, undo, zoom, fit.

## Acceptance criteria

1. 200 × 200 editable at 60 fps on a mid-range phone; pencil leaves no gaps on a fast stroke.
2. Undo 100 steps, redo 100 steps, document identical to the pre-undo state (property test).
3. Close the tab mid-stroke, reopen: the last committed stroke is there, no partial stroke.
4. Reload with a corrupted record: recovery screen, no blank page, raw record downloadable.
5. Zoom to 3200% and back without drift; fit-to-screen always shows the whole pattern.
6. No `left`/`right` in layout CSS; RTL verified by flipping the app to `dir="ltr"` and confirming only intended mirrors change.

## Tests

- Unit: cells, RLE, commands, history caps, viewport maths, hit testing, flood fill guard.
- Property: undo/redo identity; serialise→parse identity (once Phase 5 lands the full schema, the same property runs on the document).
- E2E: draw → undo → redo → reload → still there.
- Bench in CI: repaint and pan timings against budgets.

## Evidence to send

Two screenshots (desktop + phone) of a real 41 × 61 loom pattern drawn with the pencil, plus the bench numbers.

## Risks

- iOS Safari `pointermove` coalescing can drop samples; interpolate between samples and test on a real iPhone.
- IndexedDB writes can be slow on first use; keep autosave off the interaction path and never await it inside a gesture.
