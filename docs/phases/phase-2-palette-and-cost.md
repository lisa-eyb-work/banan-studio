# Phase 2 — Palette, bead library, and cost

**Effort:** 2–3 days. **Depends on:** Phase 1. **PRD:** §7.5, §7.8.

## Goal

The user's own beads, with the user's own prices, producing an exact cost for the pattern — in integer money, per bead type, with packs.

## In scope

- Palette entry: `code`, `name`, `hex`, `beadTypeId`, `symbol`; add, edit, reorder, duplicate, delete (blocked while in use, count shown), replace colour across the pattern.
- Bead types: `label`, `sizeMm`, `priceBasis` (`per_bead` | `per_pack`), `unitPriceMinor`, `packSize`, `currency`.
- Palette panel (desktop right panel, phone bottom sheet): swatch grid, active colour, hex input, native picker, eyedropper, duplicate-hex warning, contrast outline for near-white colours.
- Starter set: 12 neutral seed-bead colours, no brand codes, no prices.
- Cost panel: per colour (count, share, unit cost, subtotal), per bead type (beads, packs, pack cost), totals; waste presets 0/5/10/15; extra line items; currency picker (default EGP); "no prices yet" state that shows counts only.
- Real-world size display (cm and inches) from bead dimensions.

## Out of scope

Exporting the cost (Phase 5), a cross-project bead library (P2), supplier catalogues (never).

## Tasks

- [ ] Money module: integer minor units, formatting via `Intl.NumberFormat`, no floats anywhere in totals.
- [ ] Cost calculator with pack maths, waste, extra lines; property test that adding a bead never decreases the total.
- [ ] Palette CRUD with in-use protection and replace-colour command (undoable).
- [ ] Bead type editor with validation (pack size ≥ 1, price ≥ 0, currency ISO).
- [ ] Counts recomputed incrementally on cell change (not a full rescan per keystroke).
- [ ] Empty/partial states: no palette, no prices, one colour only.
- [ ] Arabic labels and units: «خرزة», «كيس», «ج.م».

## Acceptance criteria

1. A 41 × 61 pattern with 4 colours, two bead types (one per bead, one per pack) gives a total that matches a hand calculation in a test fixture to the piastre.
2. Switching a bead type from per bead to per pack changes the cost and shows packs needed; both totals are visible when they differ.
3. Deleting a colour in use is blocked and names the count.
4. Replace colour preserves the pattern's shape and is one undo step.
5. No price entered → the panel says «أضف أسعار الخرز لحساب التكلفة» and never shows a zero total.
6. Numbers on screen are Arabic-Indic; the exported JSON carries Western digits.

## Tests

- Unit: money, pack maths, waste, rounding, currency formatting, count aggregation.
- Property: monotonicity; RLE counts equal a brute-force count over random patterns.
- E2E: add beads → draw → cost appears → change price → cost updates.

## Evidence to send

Screenshots of the palette sheet and the cost panel (desktop + phone) with a real pattern and real EGP prices.
