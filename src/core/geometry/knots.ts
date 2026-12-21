import { EMPTY } from '../model/cells';
import { knotRowDirection } from '../model/knots';
import type { StitchGeometry, StitchIssue } from './stitch';

/**
 * Knots: the same square grid as the loom, read as knots instead of beads.
 *
 * Every row holds the full width, rows never stagger, and a row is knotted in one direction.
 * The checks here are the ones a bracelet has and a bead chart does not: a row with a gap
 * cannot be tied, and the palette must be able to name every thread the pattern uses.
 */
export const knots: StitchGeometry = {
  id: 'knots',
  labelKey: 'stitch.knots',
  available: true,
  cellOrigin(row, col) {
    return { x: col * 2, y: row * 2 };
  },
  rowOffset() {
    return 0;
  },
  rowBeadCount(_row, doc) {
    return doc.width;
  },
  neighbours(row, col) {
    return [
      [row - 1, col],
      [row + 1, col],
      [row, col - 1],
      [row, col + 1],
    ];
  },
  validate(doc) {
    const issues: StitchIssue[] = [];
    for (let row = 0; row < doc.height; row += 1) {
      if (doc.rowCounts[row] !== doc.width) {
        issues.push({
          row,
          col: 0,
          code: 'count-jump',
          message: `knot row ${row} holds ${doc.rowCounts[row]} knots, expected ${doc.width}`,
        });
      }
      for (let col = 0; col < doc.width; col += 1) {
        const value = doc.cells[row * doc.width + col];
        if (value === EMPTY) continue;
        if (value >= doc.palette.length) {
          issues.push({
            row,
            col,
            code: 'missing-support',
            message: `knot at ${row}:${col} uses colour ${value}, which the palette does not have`,
          });
        }
      }
    }
    // A row is only "clean" if it is full; report the first gap so the guide can jump to it.
    for (let row = 0; row < doc.height; row += 1) {
      for (let col = 0; col < doc.width; col += 1) {
        if (doc.cells[row * doc.width + col] === EMPTY) {
          issues.push({
            row,
            col,
            code: 'turn-bead',
            message: `knot row ${row} has a gap at ${col}; direction ${knotRowDirection(doc, row)}`,
          });
          break;
        }
      }
    }
    return issues;
  },
};
