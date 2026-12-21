import { describe, expect, it } from 'vitest';
import { createDocument } from '../../src/core/model/document';
import { createPaletteEntry } from '../../src/core/model/palette';
import { bandGeometry } from '../../src/render/three/band';
import { bodyOf, GIRTH_MM, girthOf, kindOf } from '../../src/render/three/piece';

function doc(name: string, width: number, height: number, beadMm = 2) {
  const d = createDocument({ name, width, height, stitch: 'peyote' });
  d.beadMm = beadMm;
  d.palette = [createPaletteEntry({ code: 'A', name: 'a', hex: '#F4EEE0', beadTypeId: null }, 0)];
  d.cells.fill(0);
  return d;
}

describe('what the piece is worn on', () => {
  it('reads the kind from the piece name', () => {
    expect(kindOf(doc('سوار بنان', 17, 142))).toBe('bracelet');
    expect(kindOf(doc('إسورة عريضة', 13, 85))).toBe('bracelet');
    expect(kindOf(doc('تشوكر نجمة', 170, 11))).toBe('choker');
    expect(kindOf(doc('عقد بمعلّقة', 9, 26))).toBe('necklace');
    expect(kindOf(doc('خاتم عنابي', 5, 29))).toBe('ring');
    expect(kindOf(doc('حلق هلال', 9, 11))).toBe('earring');
  });

  it('wraps the rows on a bracelet and the beads across on a choker', () => {
    expect(bodyOf(doc('سوار بنان', 17, 142)).around).toBe('rows');
    expect(bodyOf(doc('تشوكر نجمة', 170, 11)).around).toBe('across');
  });

  it('sizes the band from the piece, not from one fixed number', () => {
    const bracelet = doc('سوار بنان', 17, 142, 1.2);
    const choker = doc('تشوكر نجمة', 170, 11, 2);
    const ring = doc('خاتم عنابي', 5, 29, 2);
    // 142 rows × 1.2 mm = 170.4 mm: the wrist reference is 170 mm, and the piece is the source.
    expect(girthOf(bracelet)).toBeCloseTo(142 * 1.2, 6);
    expect(girthOf(choker)).toBeCloseTo(340, 6);
    expect(girthOf(ring)).toBeCloseTo(GIRTH_MM.finger, 6);

    const braceletBand = bandGeometry(bracelet, bracelet.beadMm, bodyOf(bracelet).around);
    const chokerBand = bandGeometry(choker, choker.beadMm, bodyOf(choker).around);
    expect(braceletBand.radius).toBeCloseTo(142 * 1.2 / (2 * Math.PI), 6);
    expect(braceletBand.width).toBeCloseTo(17 * 1.2, 6);
    // The choker's 170 beads are the length that goes round the neck; its 11 rows are the width.
    expect(chokerBand.radius).toBeCloseTo(170 * 2 / (2 * Math.PI), 6);
    expect(chokerBand.width).toBeCloseTo(11 * 2, 6);
  });

  it('gives an earring no body to sit on', () => {
    expect(bodyOf(doc('حلق هلال', 9, 11, 4)).girthMm).toBeNull();
  });
});

describe('flat pieces', () => {
  it('lays an earring on a plane instead of wrapping it', async () => {
    const { flatGeometry } = await import('../../src/render/three/band');
    const d = doc('حلق هلال', 3, 2, 4);
    const flat = flatGeometry(d, 4);
    expect(flat.placements).toHaveLength(6);
    expect(flat.width).toBeCloseTo(12, 6);
    expect(flat.height).toBeCloseTo(8, 6);
    const xs = flat.placements.map((p) => p.x);
    expect(Math.min(...xs) + Math.max(...xs)).toBeCloseTo(0, 6);
    const ys = flat.placements.map((p) => p.y);
    expect(Math.min(...ys) + Math.max(...ys)).toBeCloseTo(0, 6);
    expect(flat.placements[0].y).toBeGreaterThan(flat.placements[flat.placements.length - 1].y);
  });
});
