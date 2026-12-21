import { EMPTY } from './cells';
import type { PatternDocument } from './document';
import {
  isColourChange,
  knotKind,
  knotRowDirection,
  type KnotDirection,
  type KnotKind,
} from './knots';

/**
 * The row-by-row guide: what a maker needs at the table, in the order the hands work. A knot joins
 * two neighbouring threads, so a row of `width` threads holds `width - 1` knots, numbered in the
 * direction that row is knotted.
 */
export interface GuideKnot {
  col: number;
  /** 1-based position inside the row, counted in the knotting direction. */
  position: number;
  kind: KnotKind;
  /** Palette index, or `EMPTY` when the maker has not decided this knot yet. */
  colour: number;
  hex: string | null;
  name: string;
  code: string;
  /** True when the working thread changes here, so the guide can warn before the knot. */
  colourChange: boolean;
}

export interface RowGuide {
  row: number;
  direction: KnotDirection;
  knots: GuideKnot[];
  /** Knots still undecided in this row. A gap is "not decided yet", never a colour. */
  gaps: number;
  /** Distinct threads this row needs, so the maker can lay them out before starting. */
  threads: number;
  complete: boolean;
}

export function rowGuide(doc: PatternDocument, row: number): RowGuide {
  const safeRow = Math.min(Math.max(0, Math.trunc(row)), Math.max(0, doc.height - 1));
  const direction = knotRowDirection(doc, safeRow);
  const knots: GuideKnot[] = [];
  const used = new Set<number>();
  let gaps = 0;
  for (let col = 0; col < Math.max(0, doc.width - 1); col += 1) {
    const value = doc.cells[safeRow * doc.width + col];
    const entry = value === EMPTY ? null : (doc.palette[value] ?? null);
    if (value === EMPTY) gaps += 1;
    else used.add(value);
    knots.push({
      col,
      position: 0,
      kind: knotKind(doc, safeRow),
      colour: value,
      hex: entry?.hex ?? null,
      name: entry?.name ?? '',
      code: entry?.code ?? '',
      colourChange: isColourChange(doc, safeRow, col),
    });
  }
  if (direction === 'rtl') knots.reverse();
  // Numbered 1..N in the order the hands tie them, which is what the guide counts out loud.
  knots.forEach((knot, index) => {
    knot.position = index + 1;
  });
  return {
    row: safeRow,
    direction,
    knots,
    gaps,
    threads: used.size,
    complete: doc.progress.rows[safeRow] === 1,
  };
}

/** The first row still to be knotted, or -1 when every row is done. */
export function firstOpenRow(doc: PatternDocument): number {
  for (let row = 0; row < doc.height; row += 1) {
    if (doc.progress.rows[row] !== 1) return row;
  }
  return -1;
}

export function rowsDone(doc: PatternDocument): number {
  let done = 0;
  for (let row = 0; row < doc.height; row += 1) done += doc.progress.rows[row] === 1 ? 1 : 0;
  return done;
}
