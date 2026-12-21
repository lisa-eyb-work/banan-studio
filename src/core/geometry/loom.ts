import type { StitchGeometry, StitchIssue } from './stitch';

/**
 * Loom: a true square grid. Rows stack directly, every row holds W beads, and the word
 * chart is simply the order across the row (PRD v1.1 C1). Which edge row 1 sits on is a
 * project setting (C2), never an assumption baked into the geometry.
 */
export const loom: StitchGeometry = {
  id: 'loom',
  labelKey: 'stitch.loom',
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
          code: 'unsupported-row',
          message: `loom row ${row} holds ${doc.rowCounts[row]} beads, expected ${doc.width}`,
        });
      }
      if (doc.rowOffsets[row] !== 0) {
        issues.push({
          row,
          col: 0,
          code: 'unsupported-row',
          message: `loom row ${row} is offset, loom rows never stagger`,
        });
      }
    }
    return issues;
  },
};
