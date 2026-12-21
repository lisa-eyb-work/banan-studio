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

export interface ColourShare {
  /** Palette index. */
  index: number;
  /** Knots tied in this colour. */
  count: number;
  /** Whole-percent share of the tied knots; the column always sums to 100. */
  percent: number;
}

/**
 * How the tied knots split across the palette. Counts are exact; the percentages are whole
 * numbers and are handed the rounding remainder largest-first, so a printed column never sums to
 * 99% or 101%.
 */
export function colourShares(doc: PatternDocument): ColourShare[] {
  const counts = new Map<number, number>();
  let tied = 0;
  for (let index = 0; index < doc.cells.length; index += 1) {
    const value = doc.cells[index];
    if (value === EMPTY) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
    tied += 1;
  }
  if (tied === 0) return [];
  const shares: ColourShare[] = [];
  let assigned = 0;
  for (let index = 0; index < doc.palette.length; index += 1) {
    const count = counts.get(index) ?? 0;
    if (count === 0) continue;
    const percent = Math.floor((count * 100) / tied);
    assigned += percent;
    shares.push({ index, count, percent });
  }
  let remainder = 100 - assigned;
  const byFraction = [...shares].sort(
    (a, b) => ((b.count * 100) % tied) - ((a.count * 100) % tied) || a.index - b.index,
  );
  for (let step = 0; remainder > 0; step += 1) {
    byFraction[step % byFraction.length].percent += 1;
    remainder -= 1;
  }
  return shares.sort((a, b) => a.index - b.index);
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
