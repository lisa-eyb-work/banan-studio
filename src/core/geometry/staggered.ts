import { EMPTY } from '../model/cells';
import type { PatternDocument, StitchId } from '../model/document';
import type { StitchGeometry, StitchIssue } from './stitch';

/**
 * The two staggered stitches, peyote and brick.
 *
 * Both sit on the same lattice: a bead is two units wide and two tall, and every odd row shifts
 * half a bead (one unit) to the right. That shift is the whole difference between these stitches
 * and the loom, and it is why a chart drawn on a square grid lies about them.
 *
 * The difference between the two is what holds a row up:
 * - **peyote**: every bead is threaded through the two beads above it, so a row's count stays the
 *   same (even-count peyote) or drops by one on the shifted rows (odd-count peyote).
 * - **brick**: a bead hangs from the V between two beads of the row below, so each row sits
 *   between the beads of the row under it and needs both of those beads to exist.
 */
function staggered(id: 'peyote' | 'brick'): StitchGeometry {
  return {
    id,
    labelKey: id === 'peyote' ? 'stitch.peyote' : 'stitch.brick',
    available: true,
    cellOrigin(row, col) {
      return { x: col * 2 + (row % 2), y: row * 2 };
    },
    rowOffset(row) {
      return (row % 2) as 0 | 1;
    },
    rowBeadCount(row, doc) {
      return doc.rowCounts[row] ?? doc.width;
    },
    neighbours(row, col) {
      const shifted = row % 2 === 1;
      const above: Array<readonly [number, number]> = shifted
        ? [
            [row - 1, col],
            [row - 1, col + 1],
          ]
        : [
            [row - 1, col - 1],
            [row - 1, col],
          ];
      const below: Array<readonly [number, number]> = shifted
        ? [
            [row + 1, col],
            [row + 1, col + 1],
          ]
        : [
            [row + 1, col - 1],
            [row + 1, col],
          ];
      return [[row, col - 1], [row, col + 1], ...(id === 'peyote' ? [...above, ...below] : below)];
    },
    validate(doc) {
      const issues: StitchIssue[] = [];
      const evenCount = doc.rowCounts.length > 0 && doc.rowCounts.every((n) => n === doc.width);
      for (let row = 0; row < doc.height; row += 1) {
        const expected = evenCount ? doc.width : doc.width - (row % 2);
        const count = doc.rowCounts[row];
        if (count > expected) {
          issues.push({
            row,
            col: 0,
            code: 'count-jump',
            message: `row ${row} holds ${count} beads; a ${evenCount ? 'even' : 'odd'}-count ${id} row holds ${expected}`,
          });
        }
        if (id === 'brick' && row > 0) {
          const shifted = row % 2 === 1;
          for (let col = 0; col < doc.width; col += 1) {
            if (doc.cells[row * doc.width + col] === EMPTY) continue;
            const left = shifted ? col : col - 1;
            const supports = [left, left + 1].filter(
              (index) =>
                index >= 0 &&
                index < doc.width &&
                doc.cells[(row - 1) * doc.width + index] !== EMPTY,
            );
            if (supports.length === 0) {
              issues.push({
                row,
                col,
                code: 'missing-support',
                message: `brick bead at ${row},${col} hangs from nothing`,
              });
            }
          }
        }
      }
      return issues;
    },
  };
}

export const peyote = staggered('peyote');
export const brick = staggered('brick');

/** True when the stitch staggers its rows, so the renderer must shift odd rows by half a bead. */
export function isStaggered(stitch: StitchId): boolean {
  return stitch === 'peyote' || stitch === 'brick';
}

export type { PatternDocument };
