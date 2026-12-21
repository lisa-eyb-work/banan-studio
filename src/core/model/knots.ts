import { EMPTY } from './cells';
import type { PatternDocument } from './document';

/**
 * Knot bracelets ("سوار عُقد", known as Moroccan loom) are knotted in rows that run one way,
 * then the other. The grid is the same grid the loom uses; what changes is what a cell means:
 * one knot, tied in a direction, in a thread colour.
 *
 * The knot kind is never stored: it follows from the row direction, so a pattern cannot
 * disagree with its own guide (PRD v1.2 R-KNOT-2).
 */
export type KnotDirection = 'ltr' | 'rtl';
export type KnotKind = 'forward' | 'backward';

/** Row 0 sits at the bottom, so row 0 starts on the project's start side. */
export function knotRowDirection(doc: PatternDocument, row: number): KnotDirection {
  const startsRight = doc.startSide === 'right';
  const even = row % 2 === 0;
  return (startsRight ? even : !even) ? 'ltr' : 'rtl';
}

export function knotKind(doc: PatternDocument, row: number): KnotKind {
  return knotRowDirection(doc, row) === 'ltr' ? 'forward' : 'backward';
}

/** Index of the knot inside its row, counted in the direction the row is knotted. */
export function knotPosition(doc: PatternDocument, row: number, col: number): number {
  return knotRowDirection(doc, row) === 'ltr' ? col + 1 : doc.width - col;
}

/** True when this knot starts a new colour: the working thread changes here. */
export function isColourChange(doc: PatternDocument, row: number, col: number): boolean {
  const index = row * doc.width + col;
  const value = doc.cells[index];
  if (value === EMPTY) return false;
  const previous = knotRowDirection(doc, row) === 'ltr' ? col - 1 : col + 1;
  if (previous < 0 || previous >= doc.width) return true;
  return doc.cells[row * doc.width + previous] !== value;
}

export interface KnotSummary {
  /** Knots in the chart. */
  knots: number;
  /** Knots to tie, i.e. filled cells. */
  tied: number;
  rows: number;
  /** Threads = colours actually used, and colours = the whole palette (they can differ). */
  threadsUsed: number;
  coloursInPalette: number;
  rowsComplete: number;
  /** Rows that still hold a gap. A gap means "not decided yet", never a colour. */
  rowsWithGaps: number;
}

export function summariseKnots(doc: PatternDocument): KnotSummary {
  const used = new Set<number>();
  let tied = 0;
  let rowsWithGaps = 0;
  for (let row = 0; row < doc.height; row += 1) {
    let gaps = 0;
    for (let col = 0; col < doc.width; col += 1) {
      const value = doc.cells[row * doc.width + col];
      if (value === EMPTY) {
        gaps += 1;
        continue;
      }
      tied += 1;
      used.add(value);
    }
    if (gaps > 0) rowsWithGaps += 1;
  }
  let rowsComplete = 0;
  for (let row = 0; row < doc.height; row += 1)
    rowsComplete += doc.progress.rows[row] === 1 ? 1 : 0;
  return {
    knots: doc.width * doc.height,
    tied,
    rows: doc.height,
    threadsUsed: used.size,
    coloursInPalette: doc.palette.length,
    rowsComplete,
    rowsWithGaps,
  };
}
