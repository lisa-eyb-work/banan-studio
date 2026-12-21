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

/**
 * A hanging piece (an earring) is not a band: it is flat. Every knot sits on a plane at its own row
 * and column, and the model is a panel rather than a tube. Same placements idea, no cylinder.
 */
export interface FlatPlacement {
  row: number;
  col: number;
  /** Millimetres across, centred on zero. */
  x: number;
  /** Millimetres down, centred on zero. */
  y: number;
  colour: number;
}

export interface FlatGeometry {
  width: number;
  height: number;
  knotMm: number;
  placements: FlatPlacement[];
  gaps: number;
}

export function flatGeometry(doc: PatternDocument, knotMm = DEFAULT_KNOT_MM): FlatGeometry {
  const width = Math.max(1, doc.width);
  const height = Math.max(1, doc.height);
  const placements: FlatPlacement[] = [];
  let gaps = 0;
  for (let row = 0; row < doc.height; row += 1) {
    for (let col = 0; col < doc.width; col += 1) {
      const colour = doc.cells[row * doc.width + col];
      if (colour === EMPTY) {
        gaps += 1;
        continue;
      }
      placements.push({
        row,
        col,
        x: (col - (width - 1) / 2) * knotMm,
        y: ((height - 1) / 2 - row) * knotMm,
        colour,
      });
    }
  }
  return { width: width * knotMm, height: height * knotMm, knotMm, placements, gaps };
}
