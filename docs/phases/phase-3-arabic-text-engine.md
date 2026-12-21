# Phase 3 — Arabic text engine (the hero feature)

**Effort:** 4–5 days. **Depends on:** Phase 2 (palette to colourise into). **PRD:** §7.6, §12.

## Goal

Type Arabic, get a pattern that a native reader can read, with a computed minimum width that the tool refuses to go below. This phase decides whether the product is real.

## In scope

- Text dialog: text field (3 lines max), font choice among Cairo / Amiri / Noto Naskh Arabic / IBM Plex Sans Arabic, weight where variable, target width in beads, fit-to-width or fit-to-height, threshold slider, outline and shadow toggles, diacritics switch, missing-glyph warning.
- Normalisation: NFC, tatweel removal option, diacritic stripping rule, whitespace collapse, empty rejection.
- Rasterise in `text.worker` on `OffscreenCanvas` with `ctx.direction = 'rtl'`, supersample factor `k` (default 12, clamped to 4096 px), per-line layout, line height 1.55.
- Mask: per-cell alpha coverage; threshold; optional isolated-cell removal; optional 1-cell dilate (outline) and offset copy (shadow).
- Guard: reference mask at 4× width, Jaccard score, noise ratio, pass at ≥ 0.80 / ≤ 0.05, binary search for `W_min` between requested and 200, Arabic refusal copy with the number and an «استخدم N» action.
- Commit as one undoable command: replace canvas or apply into selection, creating palette entries for the colours used.
- Live preview on a scratch canvas at 2× downsample, debounced 250 ms.
- Golden corpus: 24 words/phrases with expected `W_min` per font and frozen mask hashes.

## Out of scope

Image import, selectable-text PDF, coloured multi-tone text beyond 3 entries.

## Tasks

- [ ] Normalisation module + tests (tatweel, diacritics, mixed scripts, digits).
- [ ] Worker rasteriser with transferable `Uint8Array`; measure p75 over 20 words.
- [ ] Mask + threshold + morphology ops with tests on synthetic shapes.
- [ ] Guard with binary search; unit tests proving monotonicity (`W_min` for a longer word is never smaller).
- [ ] Corpus run: record `W_min` per word per font; review the numbers by eye at those widths.
- [ ] Dialog UI: RTL field, font chips showing the word in each font, threshold slider labelled «رفيع ↔ عريض», guard message, preview.
- [ ] Missing-glyph detection (compare measured width of the char against a known-missing sentinel) and warning list.
- [ ] Commit path with palette creation and undo.
- [ ] Copy review: every string in natural Arabic, no calques of English UI.

## Acceptance criteria

1. All 24 corpus words convert and, at their computed `W_min`, are read correctly by a native reader (the owner checks; this is the human gate).
2. Below `W_min` the convert action is disabled with the Arabic explanation; no silent bad output is reachable through the UI.
3. p75 conversion for 200 × 200 ≤ 400 ms; the dialog never blocks the main thread for more than one frame.
4. Same input + same font + same width produces an identical mask hash across reloads.
5. Diacritics: with them on at width ≥ 60 the marks appear; below, the dialog warns before converting.
6. Mixed text (`سارة 2026`) keeps its bidi order in the mask (verified visually and by a fixture).
7. The result is one undo step and the pattern's existing cells are restored exactly by undo.

## Tests

- Unit: normalise, coverage maths, morphology, guard scoring, `W_min` search, missing-glyph detection.
- Golden: mask hash + `W_min` per corpus item; a change to any of these requires an explicit PR with a before/after table.
- E2E: open dialog → type «سارة» → accept → pattern appears → undo → empty again.
- Visual: screenshots of the dialog and the resulting pattern at 24, 41 and 61 beads wide.

## Evidence to send

Screenshots of: the dialog with a real Arabic word; the guard refusing a narrow width with its Arabic message; the resulting pattern on the canvas; the same word in all four fonts. Plus the `W_min` table for the corpus.

## Risks

- R1 (unreadable at any width) — the fallback is an explicit "convert anyway" with a named risk; never a silent pass.
- Font metrics differ per browser; the guard is metric-based, so a small difference moves `W_min` by one bead at most. Record `W_min` on Chromium and WebKit separately if they diverge.
- Very long words can exceed the 4096 px raster cap; reduce `k` and record it, and never silently lower the threshold to compensate.
