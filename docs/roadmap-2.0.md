# Banan Studio — Roadmap 2.0

Phase 2.0 starts only after v1 ships: knot editor, cylinder preview, row-by-row guide, verified DMC
palette, PNG + PDF export, cost calculator, offline PWA. Nothing below is in v1.

Ahmed approved all ten ideas on 2026-12-21 and fixed the order. The order builds capability on
capability: measurements first, then guidance, then content, then selling. Item 9 (learning mode)
comes last because it is the only one that depends on finished content from items 5, 6 and 7.

| #   | Feature                                                             | Why it is in this position                                                            |
| --- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| 1   | Thread calculator (بكرة/أمتار لكل لون + طول السوار)                 | Every later price, guide and listing needs thread length, so it is computed first.    |
| 2   | Wrist sizes S/M/L → knots and rows (مقاسات المعصم)                  | Turns the calculator's output into a real bracelet for a real wrist.                  |
| 3   | Row-by-row guide with a progress marker (دليل تنفيذ بمؤشر تقدّم)     | Uses the row counts from 2; the progress marker is the base the learning mode reuses. |
| 4   | Arabic letter and symbol library in knots (مكتبة حروف ورموز عربية)  | Content that the pattern library and the learning mode both consume.                  |
| 5   | Pattern library + remix links (مكتبة أنماط + ريمكس)                 | Needs 4 to have letters to publish, and 3 to link a pattern to its guide.             |
| 6   | Photo to pattern (من صورة لباترون)                                  | Feeds the library; needs the palette limits from 4 to stay readable.                  |
| 7   | Thread alternatives, nearest 3 DMC codes (بدائل الخيط)              | Needs the verified palette and the thread calculator to swap without breaking cost.   |
| 8   | Public product page + watermarked PDF + share link (صفحة عرض للبيع) | Only worth building once patterns and their costs are solid.                          |
| 9   | Pricing and margin: thread cost + work time → price (تسعير وربح)    | Needs 1 and 8: a price needs a cost and a place to show it.                           |
| 10  | Learning mode: knot types + first five rows practice (وضع التعلّم)   | Last: it teaches the material that items 3-5 produce.                                 |

The order Ahmed approved is `1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10`, where 1-3 are the thread
calculator, wrist sizes and the guide with progress. That matches the table above; the table's
numbering is the execution order, not the order Ahmed listed the ideas in.

## Notes per item

1. **Thread calculator.** Per colour: knots used, thread length with a waste margin, and how many
   bobbins that means. Per pattern: finished length from row count and knot size. Output must agree
   with the cost panel to the piastre.
2. **Wrist sizes.** S/M/L mapped to circumference, then to knots across and rows long for the
   current knot size. Editing the size must not silently rescale an existing pattern; it proposes.
3. **Guide with progress.** Reuses the row-by-row guide screen. Progress is saved with the project
   so a maker can close the tab mid-bracelet and come back to the same row.
4. **Arabic letters.** Letters and symbols drawn as knot grids on the real 17-knot width, with the
   minimum-width guard applied per letter, not per word.
5. **Library and remix.** Every pattern carries a link that opens the editor with its colours and
   rows. Remix keeps the original credited.
6. **Photo to pattern.** Limited palette chosen by the user first, then the image is reduced to
   those colours. No automatic colour invention.
7. **Thread alternatives.** Nearest three verified DMC codes by measured colour distance, with the
   approximation labelled, and the cost recalculated on swap.
8. **Product page.** Public read-only page per pattern, watermarked PDF, and a share link. The
   watermark and the public page are the same feature, not two.
9. **Pricing and margin.** Cost in, work minutes in, price and margin out, in the project's currency.
10. **Learning mode.** Knot types explained, then the first five rows as a guided exercise. Reuses
    the guide's progress model.

## Before 2.0: collection analysis, then 3D, then the beadwork simulation (D-26)

1. **Collection analysis** — the four reference videos turned into pieces, sizes, palettes, a
   matching pattern and a same-size empty pattern each (plan.md stage 20).
2. **3D phase** — `docs/3d-plan.md`, milestone by milestone (stage 21).
3. **Beadwork simulation** — the pattern stitched on screen in real stitch order, with step
   forward/back, play/pause, a draggable progress bar, a speed control and a bead/row counter
   (stage 22). Plan written after the analysis.

## Phase 3D (after this roadmap, on its own plan)

Real 3D previews and a shape system (bracelet, full hoop, half hoop, drop earring, stud earring,
ring, pendant/medallion) plus a featureless mannequin, with bead earrings as a second product.
Technical plan: `docs/3d-plan.md`. The current 2D preview stays as the fallback and is never
removed. Ahmed asked for the plan before any 3D code, and for 3D not to start before the
row-by-row guide, the verified DMC palette and export are done.

## Not planned

No cloud accounts, no dark theme, no bead mode in the UI (the code stays behind its flag), no
photo import of finished bracelets.
