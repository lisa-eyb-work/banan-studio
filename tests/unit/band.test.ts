import { describe, expect, it } from 'vitest';
import { createDocument } from '../../src/core/model/document';
import { createPaletteEntry } from '../../src/core/model/palette';
import { bandGeometry, DEFAULT_KNOT_MM } from '../../src/render/three/band';

function doc(width: number, height: number) {
  const d = createDocument({ name: 'b', width, height, stitch: 'knots' });
  d.palette = [
    createPaletteEntry({ code: 'A', name: 'a', hex: '#F4EEE0', beadTypeId: null }, 0),
    createPaletteEntry({ code: 'B', name: 'b', hex: '#A6494D', beadTypeId: null }, 1),
  ];
  return d;
}

describe('band geometry', () => {
  it('places one knot per filled cell, in pattern order', () => {
    const d = doc(4, 6);
    d.cells.fill(0);
    d.cells[5] = 1;
    const band = bandGeometry(d);
    expect(band.placements).toHaveLength(24);
    expect(band.placements[5].colour).toBe(1);
    expect(band.placements[5].row).toBe(1);
    expect(band.placements[5].col).toBe(1);
  });

  it('leaves undecided cells out and counts them', () => {
    const d = doc(4, 6);
    d.cells.fill(0);
    d.cells[0] = -1;
    d.cells[7] = -1;
    const band = bandGeometry(d);
    expect(band.placements).toHaveLength(22);
    expect(band.gaps).toBe(2);
  });

  it('puts the rows around the wrist and the knots across the band', () => {
    const d = doc(17, 87);
    d.cells.fill(0);
    const band = bandGeometry(d, 2);
    expect(band.radius).toBeCloseTo((87 * 2) / (2 * Math.PI), 9);
    expect(band.width).toBeCloseTo(34, 9);
    const sameRow = band.placements.filter((p) => p.row === 3);
    expect(new Set(sameRow.map((p) => p.angle.toFixed(6))).size).toBe(1);
    const sameCol = band.placements.filter((p) => p.col === 0);
    expect(new Set(sameCol.map((p) => p.y.toFixed(6))).size).toBe(1);
    const ys = band.placements.map((p) => p.y);
    expect(Math.min(...ys) + Math.max(...ys)).toBeCloseTo(0, 9);
  });

  it('covers the full circle without overlapping the seam', () => {
    const d = doc(3, 10);
    d.cells.fill(0);
    const band = bandGeometry(d, DEFAULT_KNOT_MM);
    const angles = [...new Set(band.placements.map((p) => p.angle))].sort((a, b) => a - b);
    expect(angles).toHaveLength(10);
    expect(angles[0]).toBe(0);
    expect(angles[9]).toBeCloseTo((9 / 10) * Math.PI * 2, 9);
  });
});
