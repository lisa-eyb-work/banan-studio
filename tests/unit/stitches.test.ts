import { describe, expect, it } from 'vitest';
import { createDocument } from '../../src/core/model/document';
import { availableStitches, stitchFor, validateStitch } from '../../src/core/geometry/registry';
import { isStaggered } from '../../src/core/geometry/staggered';

function beadDoc(stitch: 'peyote' | 'brick', width: number, height: number) {
  const doc = createDocument({ name: 'b', width, height, stitch });
  doc.cells.fill(0);
  return doc;
}

describe('staggered stitches', () => {
  it('ships all four stitches now', () => {
    expect(
      availableStitches()
        .map((stitch) => stitch.id)
        .sort(),
    ).toEqual(['brick', 'knots', 'loom', 'peyote']);
    expect(isStaggered('peyote')).toBe(true);
    expect(isStaggered('brick')).toBe(true);
    expect(isStaggered('loom')).toBe(false);
  });

  it('shifts every odd row by half a bead and never the even ones', () => {
    const geometry = stitchFor(beadDoc('peyote', 6, 4));
    expect(geometry.cellOrigin(0, 0)).toEqual({ x: 0, y: 0 });
    expect(geometry.cellOrigin(0, 3)).toEqual({ x: 6, y: 0 });
    // The odd row sits one unit (half a bead) to the right: that is the brick/peyote offset.
    expect(geometry.cellOrigin(1, 0)).toEqual({ x: 1, y: 2 });
    expect(geometry.cellOrigin(1, 3)).toEqual({ x: 7, y: 2 });
    expect(geometry.rowOffset(0)).toBe(0);
    expect(geometry.rowOffset(1)).toBe(1);
  });

  it('gives a bead the two beads it hangs from in the row above', () => {
    const geometry = stitchFor(beadDoc('peyote', 6, 4));
    const neighbours = geometry.neighbours(2, 3);
    expect(neighbours).toContainEqual([1, 2]);
    expect(neighbours).toContainEqual([1, 3]);
    expect(neighbours).toContainEqual([2, 2]);
    expect(neighbours).toContainEqual([2, 4]);
  });

  it('refuses a brick bead that hangs from nothing', () => {
    const doc = beadDoc('brick', 5, 3);
    // Clear the whole first row: every bead in row 1 now hangs from nothing.
    for (let col = 0; col < 5; col += 1) doc.cells[col] = -1;
    const issues = validateStitch(doc);
    expect(issues.some((issue) => issue.code === 'missing-support')).toBe(true);
  });

  it('accepts a full even-count peyote panel', () => {
    const doc = beadDoc('peyote', 8, 6);
    expect(validateStitch(doc)).toEqual([]);
  });
});
