# Phase 4 — Peyote and brick

**Effort:** 3–4 days. **Depends on:** Phase 1 (renderer), Phase 3 (text lands on any grid). **PRD:** §7.7, §13 (rules sourced; O1–O4 are this phase's gate).

## Goal

Three real stitches, not three labels on the same square grid: staggered geometry, per-stitch row rules, a word chart that matches how the piece is actually woven, and conversion between stitches with an honest diff.

## In scope

- Geometry modules: `loom.ts`, `peyote.ts`, `brick.ts` on the half-bead lattice; `rowOffsets`, `rowCounts`, neighbour sets, row/column enumeration.
- Peyote: even-count and odd-count; turn-bead representation and marker; alternating direction.
- Brick: base row, valley support rule, `|Δcount| ≤ 1` clean edge, warning markers for larger jumps, hatched "outside the piece" corners.
- Renderer support for offset rows (half-bead x offset, correct hit testing on staggered cells).
- Word chart generation per stitch, including direction per row and «خرزة الدوران».
- Conversion: loom↔peyote (lossless), loom↔brick, peyote↔brick (lossy); diff preview (added / removed / unchanged); second confirmation above 5% removal; one undo step.
- Stitch picker at project creation and conversion from the project menu.

## Out of scope

Bead crochet, right-angle weave, 3D shapes, tubular peyote (P2 candidates, not v1).

## Tasks

- [ ] Lattice maths + per-stitch modules with tests (cell position, neighbours, row counts, validity).
- [ ] Renderer: staggered drawing, hit test that returns the correct cell on an offset row.
- [ ] Row header UI: row number, direction arrow, bead count, warning marker.
- [ ] Word chart generator with run-length counts and direction.
- [ ] Conversion with diff preview and confirmations.
- [ ] Build the four test charts that answer O1–O4 (§13.9): a 10 × 10 odd-count peyote with its turn beads, a 10 × 10 brick with an increase and a decrease at each end, a 20 × 20 loom piece and its brick conversion.
- [ ] Hands-on gate: the owner (or a beader he names) works each test piece against the printed chart and answers O1–O4.
- [ ] Fix whatever the gate changes, with a unit test per corrected rule and a before/after line in this file.

## Acceptance criteria

1. A 20 × 20 peyote pattern's word chart, followed literally, produces the chart's pattern on a real piece (checked by the owner or a practitioner on a small sample).
2. Odd-count peyote shows exactly one turn bead per odd row and the word chart names it.
3. Brick rows with `|Δcount| > 1` are flagged, not silently accepted.
4. Conversion loom → brick shows the removed edge cells before committing; above 5% removal a second confirmation is required.
5. Conversion round-trip loom → peyote → loom is identity (property test).
6. Staggered cells hit-test correctly at 25%, 100% and 400% zoom (test at the boundary between two beads).

## Tests

- Unit: geometry per stitch, validity rules, conversion matrix, diff computation.
- Property: round-trip identity for lossless conversions; conversion never invents a colour outside the palette.
- E2E: create peyote project → draw → word chart → convert to loom → diff → accept → undo.
- Visual: screenshots of all three stitches at 100% with grid lines and row headers.

## Evidence to send

Screenshots of the three stitches (desktop + phone), the word chart for a peyote odd-count row, and the conversion diff dialog. Plus the domain-review notes.

## Risks

- R3 (rules wrong): mitigated by the domain review gate; the validator warns rather than blocking, so a wrong rule cannot corrupt a user's work silently.
- Half-bead lattice rounding: keep all positions as integers in half-units; never accumulate floats.
