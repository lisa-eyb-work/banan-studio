# 0003 — PDF pages rendered by the browser, assembled with pdf-lib

**Status:** accepted. **Date:** 2026-12-21.

## Context

The PDF must contain Arabic text (cover, word chart, materials list) shaped and ordered correctly. jsPDF has no Arabic shaping; pdf-lib draws glyphs as given; a HarfBuzz WASM + bidi pipeline is possible but heavy for v1.

## Decision

Draw each PDF page's content on a canvas at 300 DPI using the browser's own text stack (the same one that shapes the pattern preview), export each page as an image, and assemble the pages with `pdf-lib`.

## Consequences

- Arabic is shaped by the engine that already renders it correctly in the app; no second shaping implementation to keep in sync.
- The PDF's text is not selectable or searchable. Stated in the export dialog.
- A selectable-text variant (HarfBuzz WASM + bidi-js, text drawn by pdf-lib) is the P2 path if the tradeoff ever matters.
- File size is larger; mitigated by 300 DPI only for the chart and 150 DPI for large patterns.
