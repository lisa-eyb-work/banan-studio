import { describe, expect, it } from 'vitest';
import { createDocument } from '../../src/core/model/document';
import {
  isColourChange,
  knotKind,
  knotPosition,
  knotRowDirection,
  summariseKnots,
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

  it('opens the shipped bracelet demo as a 17 x 87 knots project', () => {
    const doc = parseProjectText(JSON.stringify(bracelet));
    expect(doc.stitch).toBe('knots');
    expect(doc.width).toBe(17);
    expect(doc.height).toBe(87);
    const summary = summariseKnots(doc);
    expect(summary.threadsUsed).toBe(3);
    expect(summary.rowsWithGaps).toBe(0);
    expect(summary.tied).toBe(17 * 87);
  });

  it('round-trips a knots project through the file format', () => {
    const doc = parseProjectText(serialiseProjectText(braceletDoc()));
    expect(doc.stitch).toBe('knots');
    expect(doc.width).toBe(4);
  });
});
