import { describe, expect, it } from 'vitest';
import {
  EMPTY,
  countByColor,
  countFilled,
  createCells,
  decodeRow,
  encodeRow,
  isValidCellValue,
  runsWidth,
} from '../../src/core/model/cells';

describe('cell storage', () => {
  it('starts empty', () => {
    const cells = createCells(4, 3);
    expect(cells.length).toBe(12);
    expect(countFilled(cells)).toBe(0);
    expect(cells.every((value) => value === EMPTY)).toBe(true);
  });

  it('encodes and decodes a row losslessly', () => {
    const cells = createCells(6, 1);
    cells.set([0, 0, EMPTY, EMPTY, 3, 3]);
    const runs = encodeRow(cells, 6, 0);
    expect(runs).toEqual([
      [0, 2],
      [EMPTY, 2],
      [3, 2],
    ]);
    expect(runsWidth(runs)).toBe(6);
    expect(Array.from(decodeRow(runs, 6))).toEqual(Array.from(cells));
  });

  it('counts per colour and ignores empty cells', () => {
    const cells = createCells(3, 1);
    cells.set([0, 1, 0]);
    expect(Array.from(countByColor(cells, 2))).toEqual([2, 1]);
    expect(countFilled(cells)).toBe(3);
  });

  it('rejects a palette index outside the palette', () => {
    expect(isValidCellValue(2, 2)).toBe(false);
    expect(isValidCellValue(1, 2)).toBe(true);
    expect(isValidCellValue(EMPTY, 0)).toBe(true);
  });
});
