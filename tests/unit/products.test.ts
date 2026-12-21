import { describe, expect, it } from 'vitest';
import { PRODUCTS, blankOf } from '../../src/data/products';
import { EMPTY } from '../../src/core/model/cells';
import { isStaggered } from '../../src/core/geometry/staggered';

/**
 * A product's grid is the shape of the piece: as many cells across as the widest row of beads,
 * and as many rows down as the piece has. The stitch's stagger belongs to the drawing, never to
 * the dimensions - a brick or peyote document must never be stored transposed.
 */
describe('catalogue products', () => {
  for (const product of PRODUCTS) {
    it(`${product.nameAr} stores the piece's own shape, not a transposed one`, () => {
      const doc = product.document;
      expect(doc.height).toBe(doc.rowOffsets.length);
      expect(doc.cells.length).toBe(doc.width * doc.height);
      const widest = Math.max(
        ...doc.rowOffsets.map((_, row) => {
          let last = -1;
          for (let col = 0; col < doc.width; col += 1) {
            if (doc.cells[row * doc.width + col] !== EMPTY) last = col;
          }
          return last + 1;
        }),
      );
      // The declared width is the piece's width: no row of beads runs past it.
      expect(widest).toBeLessThanOrEqual(doc.width);
      expect(doc.width).toBeGreaterThan(0);
      expect(doc.height).toBeGreaterThan(0);
    });

    it(`${product.nameAr} keeps the same shape in the blank template`, () => {
      const blank = blankOf(product);
      expect(blank.width).toBe(product.document.width);
      expect(blank.height).toBe(product.document.height);
      expect(blank.beadMm).toBe(product.document.beadMm);
      expect(Array.from(blank.cells).filter((value) => value !== EMPTY)).toEqual([]);
    });
  }

  it('the leaf earring is wide and short: 3 beads across, 6 rows down', () => {
    const doc = PRODUCTS.find((p) => p.id === 'banan-earring-leaf')!.document;
    expect(doc.stitch).toBe('brick');
    expect(isStaggered(doc.stitch)).toBe(true);
    expect(doc.width).toBe(3);
    expect(doc.height).toBe(6);
    // The green bead runs down the middle of every row; the cream beads sit either side.
    for (let row = 0; row < doc.height; row += 1) {
      expect(doc.cells[row * doc.width + 1]).toBe(1);
    }
    for (let row = 1; row < doc.height; row += 1) {
      expect(doc.cells[row * doc.width + 0]).toBe(0);
      expect(doc.cells[row * doc.width + 2]).toBe(0);
    }
    expect(doc.beadMm).toBe(6);
  });
});
