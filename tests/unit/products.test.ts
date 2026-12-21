import { describe, expect, it } from 'vitest';
import { PRODUCTS, blankOf } from '../../src/data/products';
import { EMPTY } from '../../src/core/model/cells';
import { isStaggered } from '../../src/core/geometry/staggered';

/**
 * A size only means something with the bead it is made of: the dimension that runs around the body
 * has to multiply out to a real girth. These ranges are adult sizes in millimetres.
 */
const GIRTH = {
  إسورة: { axis: 'height', min: 150, max: 200, what: 'محيط رسغ' },
  تشوكر: { axis: 'width', min: 300, max: 400, what: 'محيط رقبة' },
  خاتم: { axis: 'height', min: 45, max: 65, what: 'محيط إصبع' },
} as const;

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

  for (const product of PRODUCTS) {
    const rule = GIRTH[product.kindAr as keyof typeof GIRTH];
    if (!rule) continue;
    it(`${product.nameAr} closes around the body it is made for`, () => {
      const doc = product.document;
      const around = rule.axis === 'width' ? doc.width : doc.height;
      const girth = around * doc.beadMm;
      expect(girth).toBeGreaterThanOrEqual(rule.min);
      expect(girth).toBeLessThanOrEqual(rule.max);
    });
  }

  it('every product states the bead it is sized for', () => {
    for (const product of PRODUCTS) {
      expect(product.document.beadMm).toBeGreaterThan(0);
      expect(product.document.beadMm).toBeLessThanOrEqual(12);
    }
  });
});
