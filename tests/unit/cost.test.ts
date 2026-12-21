import { describe, expect, it } from 'vitest';
import {
  calculateCost,
  beadsWithWaste,
  costPerBeadMinor,
  packsNeeded,
} from '../../src/core/cost/calculate';
import { createDocument } from '../../src/core/model/document';
import { createPaletteEntry } from '../../src/core/model/palette';

function fixture() {
  const doc = createDocument({ name: 'cost', width: 10, height: 10, currency: 'EGP' });
  doc.beadTypes = [
    {
      id: 'bt-pack',
      label: 'pack',
      sizeMm: 1.6,
      priceBasis: 'per_pack',
      unitPriceMinor: 4500,
      packSize: 500,
      currency: 'EGP',
    },
    {
      id: 'bt-bead',
      label: 'bead',
      sizeMm: 2,
      priceBasis: 'per_bead',
      unitPriceMinor: 25,
      packSize: 1,
      currency: 'EGP',
    },
  ];
  doc.palette = [
    createPaletteEntry({ code: 'A', name: 'a', hex: '#111111', beadTypeId: 'bt-pack' }, 0),
    createPaletteEntry({ code: 'B', name: 'b', hex: '#222222', beadTypeId: 'bt-bead' }, 1),
  ];
  // 60 beads of A, 40 beads of B, in a 10x10 grid.
  for (let i = 0; i < 60; i += 1) doc.cells[i] = 0;
  for (let i = 60; i < 100; i += 1) doc.cells[i] = 1;
  return doc;
}

describe('cost maths', () => {
  it('keeps money in integer minor units', () => {
    const doc = fixture();
    const cost = calculateCost(doc);
    expect(Number.isInteger(cost.totalMinor)).toBe(true);
    expect(Number.isInteger(cost.packTotalMinor)).toBe(true);
    expect(cost.totalBeads).toBe(100);
  });

  it('matches a hand calculation to the piastre', () => {
    const doc = fixture();
    const cost = calculateCost(doc);
    // Pack type: 60 beads + 10% = 66; cost per bead = round(4500 / 500) = 9; 66 x 9 = 594.
    // Bead type: 40 beads + 10% = 44; 44 x 25 = 1100. Extra 0. Total 1694 piastres.
    doc.wastePct = 10;
    const withWaste = calculateCost(doc);
    expect(withWaste.totalMinor).toBe(594 + 1100);
    // By whole packs: ceil(66 / 500) = 1 pack = 4500, plus 1100 = 5600.
    expect(withWaste.packTotalMinor).toBe(4500 + 1100);
    expect(cost.wastePct).toBe(0);
  });

  it('splits a pack price per bead with half-up rounding', () => {
    expect(
      costPerBeadMinor({
        id: 'x',
        label: 'x',
        sizeMm: 1,
        priceBasis: 'per_pack',
        unitPriceMinor: 4500,
        packSize: 500,
        currency: 'EGP',
      }),
    ).toBe(9);
    expect(
      costPerBeadMinor({
        id: 'x',
        label: 'x',
        sizeMm: 1,
        priceBasis: 'per_pack',
        unitPriceMinor: 4501,
        packSize: 500,
        currency: 'EGP',
      }),
    ).toBe(9);
    expect(
      costPerBeadMinor({
        id: 'x',
        label: 'x',
        sizeMm: 1,
        priceBasis: 'per_bead',
        unitPriceMinor: 25,
        packSize: 1,
        currency: 'EGP',
      }),
    ).toBe(25);
  });

  it('applies waste to buying, never to the chart count', () => {
    const doc = fixture();
    doc.wastePct = 15;
    const cost = calculateCost(doc);
    expect(cost.lines[0].chartCount).toBe(60);
    expect(cost.lines[0].buyCount).toBe(69);
    expect(beadsWithWaste(100, 10)).toBe(110);
    expect(beadsWithWaste(0, 10)).toBe(0);
  });

  it('counts packs by ceiling', () => {
    expect(packsNeeded(0, 500)).toBe(0);
    expect(packsNeeded(1, 500)).toBe(1);
    expect(packsNeeded(501, 500)).toBe(2);
  });

  it('never shows a price when none was entered', () => {
    const doc = createDocument({ name: 'empty', width: 4, height: 4 });
    doc.palette = [
      createPaletteEntry({ code: '', name: 'x', hex: '#123456', beadTypeId: null }, 0),
    ];
    doc.cells.fill(0);
    const cost = calculateCost(doc);
    expect(cost.hasPrices).toBe(false);
    expect(cost.totalMinor).toBe(0);
  });

  it('adding a bead never lowers the total', () => {
    const doc = fixture();
    doc.wastePct = 5;
    doc.cells[99] = 0xffff; // one empty cell
    const before = calculateCost(doc).totalMinor;
    doc.cells[99] = 1; // fill it with the bead-priced colour
    const after = calculateCost(doc).totalMinor;
    expect(after).toBeGreaterThanOrEqual(before);
    doc.cells[99] = 0; // and with the cheaper, pack-priced colour
    expect(calculateCost(doc).totalMinor).toBeGreaterThanOrEqual(before);
  });
});
