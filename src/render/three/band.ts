import { EMPTY } from '../../core/model/cells';
import type { PatternDocument } from '../../core/model/document';

/**
 * Where every knot of a bracelet sits in 3D. Pure and unit-tested: the scene builds its instance
 * buffer from this and never does geometry maths per frame.
 *
 * The band is a cylinder. Rows run around the wrist (the circumference) and knots stack across the
 * band (the axis), which is the same rule the 2D preview and the guide follow (D-11).
 */
export interface BandPlacement {
  row: number;
  col: number;
  /** Radians around the band, measured from +X towards +Z. */
  angle: number;
  /** Millimetres along the band's axis, centred on zero. */
  y: number;
  /** Palette index; never EMPTY. */
  colour: number;
}

export interface BandGeometry {
  /** Millimetres. */
  radius: number;
  /** Millimetres across the band (the wrist-facing width). */
  width: number;
  /** Knot size in millimetres, the unit everything is built from. */
  knotMm: number;
  rows: number;
  across: number;
  placements: BandPlacement[];
  /** Knots the pattern leaves undecided; they are simply not placed. */
  gaps: number;
}

export const DEFAULT_KNOT_MM = 2;

export function bandGeometry(
  doc: PatternDocument,
  knotMm = DEFAULT_KNOT_MM,
  around: 'rows' | 'across' = 'rows',
): BandGeometry {
  const rows = Math.max(1, doc.height);
  const across = Math.max(1, doc.width);
  // Which dimension runs around the body belongs to the piece (see piece.ts), not to the geometry:
  // a bracelet wraps its rows, a choker wraps its beads across.
  const radius = ((around === 'rows' ? rows : across) * knotMm) / (2 * Math.PI);
  const placements: BandPlacement[] = [];
  let gaps = 0;
  for (let row = 0; row < doc.height; row += 1) {
    for (let col = 0; col < doc.width; col += 1) {
      const colour = doc.cells[row * doc.width + col];
      if (colour === EMPTY) {
        gaps += 1;
        continue;
      }
      const along = around === 'rows' ? row / rows : col / across;
      const side = around === 'rows' ? col : row;
      const sides = around === 'rows' ? across : rows;
      placements.push({
        row,
        col,
        angle: along * Math.PI * 2,
        y: (side - (sides - 1) / 2) * knotMm,
        colour,
      });
    }
  }
  return {
    radius,
    width: (around === 'rows' ? across : rows) * knotMm,
    knotMm,
    rows,
    across,
    placements,
    gaps,
  };
}
