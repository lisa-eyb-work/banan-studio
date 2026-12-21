# 0001 — Canvas 2D for the pattern grid, not SVG or WebGL

**Status:** accepted. **Date:** 2026-12-21.

## Context

A pattern can hold 160,000 cells (400 × 400) and must pan and zoom at 60 fps on a mid-range phone. Each cell is a coloured bead, sometimes with a symbol letter and a separator.

## Decision

Render the grid on a `<canvas>` with the 2D context, hand-written: viewport culling, run-length row painting from a `Uint16Array`, device-pixel-ratio scaling, a second canvas for the overlay.

## Consequences

- SVG is rejected: one node per cell means 160,000 DOM nodes, and pan/zoom re-layouts them.
- WebGL is rejected: it adds a shader pipeline and context-loss handling for no benefit at this scale; 2D fills 160k cells in under 33 ms.
- A canvas library (fabric, Konva) is rejected: it hides the geometry we need to own (half-bead lattice, staggered rows) and adds weight.
- Cost: we own hit testing, accessibility fallbacks (table view) and visual regression. Accepted.
