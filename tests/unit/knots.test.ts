import { describe, expect, it } from 'vitest';
import { createDocument } from '../../src/core/model/document';
import {
  isColourChange,
  knotKind,
  knotPosition,
  knotRowDirection,
  summariseKnots,
  colourShares,
} from '../../src/core/model/knots';
import { knots } from '../../src/core/geometry/knots';
import { stitchFor } from '../../src/core/geometry/registry';
import { parseProjectText } from '../../src/core/io/parse';
import { serialiseProjectText } from '../../src/core/io/serialize';
import { createPaletteEntry } from '../../src/core/model/palette';
import bracelet from '../../src/data/bracelet-pattern.json';

function braceletDoc() {
  const doc = createDocument({ name: 'b', width: 4, height: 4, stitch: 'knots' });
  doc.palette = [
    createPaletteEntry({ code: 'A', name: 'a', hex: '#F4EEE0', beadTypeId: null }, 0),
    createPaletteEntry({ code: 'B', name: 'b', hex: '#A6494D', beadTypeId: null }, 1),
  ];
  doc.cells.fill(0);
  return doc;
}

describe('knot bracelet rules', () => {
  it('alternates row direction from the project start side', () => {
    const doc = braceletDoc();
    doc.startSide = 'right';
    expect(knotRowDirection(doc, 0)).toBe('ltr');
    expect(knotRowDirection(doc, 1)).toBe('rtl');
    expect(knotRowDirection(doc, 2)).toBe('ltr');
    doc.startSide = 'left';
    expect(knotRowDirection(doc, 0)).toBe('rtl');
    expect(knotRowDirection(doc, 1)).toBe('ltr');
  });

  it('derives the knot kind from the row direction, never from stored data', () => {
    const doc = braceletDoc();
    expect(knotKind(doc, 0)).toBe('forward');
    expect(knotKind(doc, 1)).toBe('backward');
  });

  it('counts knot positions in the direction the row is knotted', () => {
    const doc = braceletDoc();
    expect(knotPosition(doc, 0, 0)).toBe(1);
    expect(knotPosition(doc, 0, 3)).toBe(4);
    expect(knotPosition(doc, 1, 0)).toBe(4);
    expect(knotPosition(doc, 1, 3)).toBe(1);
  });

  it('marks where the working thread changes colour', () => {
    const doc = braceletDoc();
    doc.cells.set([0, 0, 1, 1], 0); // row 0: two background knots then two red ones
    expect(isColourChange(doc, 0, 0)).toBe(true);
    expect(isColourChange(doc, 0, 1)).toBe(false);
    expect(isColourChange(doc, 0, 2)).toBe(true);
    expect(isColourChange(doc, 0, 3)).toBe(false);
  });

  it('separates threads from colours in the summary', () => {
    const doc = braceletDoc();
    doc.palette.push(
      createPaletteEntry({ code: 'C', name: 'c', hex: '#33538C', beadTypeId: null }, 2),
    );
    const summary = summariseKnots(doc);
    expect(summary.knots).toBe(16);
    expect(summary.tied).toBe(16);
    expect(summary.threadsUsed).toBe(1);
    expect(summary.coloursInPalette).toBe(3);
  });

  it('reports a row with a gap, and counts finished rows', () => {
    const doc = braceletDoc();
    doc.cells[5] = 0xffff;
    const issues = knots.validate(doc);
    expect(issues.some((issue) => issue.code === 'turn-bead' && issue.row === 1)).toBe(true);
    doc.progress.rows[0] = 1;
    doc.progress.rows[1] = 1;
    expect(summariseKnots(doc).rowsComplete).toBe(2);
    expect(summariseKnots(doc).rowsWithGaps).toBe(1);
  });

  it('is the geometry the registry hands out for a knots document', () => {
    const doc = braceletDoc();
    expect(stitchFor(doc).id).toBe('knots');
    expect(stitchFor(doc).available).toBe(true);
  });

  it('opens the shipped bracelet demo as a 17 x 142 knots project', () => {
    const doc = parseProjectText(JSON.stringify(bracelet));
    expect(doc.stitch).toBe('knots');
    expect(doc.width).toBe(17);
    expect(doc.height).toBe(142);
    const summary = summariseKnots(doc);
    expect(summary.threadsUsed).toBe(3);
    expect(summary.rowsWithGaps).toBe(0);
    expect(summary.tied).toBe(17 * 142);
  });

  it('round-trips a knots project through the file format', () => {
    const doc = parseProjectText(serialiseProjectText(braceletDoc()));
    expect(doc.stitch).toBe('knots');
    expect(doc.width).toBe(4);
  });
});

describe('colour counts and shares', () => {
  it('counts every knot of the demo once and sums to width × height', () => {
    const doc = parseProjectText(JSON.stringify(bracelet));
    const summary = summariseKnots(doc);
    const shares = colourShares(doc);
    const total = shares.reduce((sum, share) => sum + share.count, 0);
    expect(summary.knots).toBe(17 * 142);
    expect(summary.tied).toBe(17 * 142);
    expect(total).toBe(summary.knots);
    expect(summary.knots - summary.tied).toBe(0);
    expect(shares.map((share) => share.count)).toEqual([1560, 568, 286]);
  });

  it('prints percentages that always sum to 100', () => {
    const doc = parseProjectText(JSON.stringify(bracelet));
    const shares = colourShares(doc);
    expect(shares.reduce((sum, share) => sum + share.percent, 0)).toBe(100);
    expect(shares.map((share) => share.percent)).toEqual([65, 23, 12]);
  });

  it('keeps the counts and the percentages consistent for any pattern', () => {
    for (const [width, height, colours] of [
      [1, 1, 1],
      [3, 3, 2],
      [7, 5, 3],
      [17, 9, 4],
      [2, 40, 3],
    ] as const) {
      const doc = createDocument({ name: 'x', width, height, stitch: 'knots' });
      doc.palette = Array.from({ length: colours }, (_, index) =>
        createPaletteEntry(
          { code: `${index}`, name: `c${index}`, hex: '#000000', beadTypeId: null },
          index,
        ),
      );
      let seed = width * 31 + height * 7 + colours;
      for (let index = 0; index < doc.cells.length; index += 1) {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        doc.cells[index] = seed % 11 === 0 ? -1 : seed % colours;
      }
      const summary = summariseKnots(doc);
      const shares = colourShares(doc);
      const counted = shares.reduce((sum, share) => sum + share.count, 0);
      expect(counted).toBe(summary.tied);
      expect(counted + (summary.knots - summary.tied)).toBe(summary.knots);
      if (shares.length > 0) {
        expect(shares.reduce((sum, share) => sum + share.percent, 0)).toBe(100);
        for (const share of shares) expect(share.count).toBeGreaterThan(0);
      }
    }
  });
});
