import { describe, expect, it } from 'vitest';
import { connectedComponents, type BinaryMask } from '../../src/core/text/mask';
import mask from '../fixtures/text/banan-mask.json';

/**
 * Orientation and clipping of the baked «بنان» mask, checked as data instead of by eye.
 *
 * In «بنان» the letters join as بـنـا + ن (alef never joins forward), so a correct mask has
 * two letter chunks plus three dots: ب's dot below the baseline at the right, and a dot above
 * for each ن. A mirrored or clipped mask fails one of these assertions.
 */
const grid: BinaryMask = {
  width: mask.width,
  height: mask.height,
  data: Uint8Array.from(mask.data),
};

const inkIn = (x0: number, x1: number, y0: number, y1: number): number => {
  let count = 0;
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) if (grid.data[y * grid.width + x] === 1) count += 1;
  }
  return count;
};

describe('«بنان» mask', () => {
  it('is the expected size and never touches its own edge', () => {
    expect(grid.width).toBe(mask.widthBeads);
    expect(grid.height).toBeGreaterThan(8);
    const top = inkIn(0, grid.width, 0, 1);
    const bottom = inkIn(0, grid.width, grid.height - 1, grid.height);
    const left = inkIn(0, 1, 0, grid.height);
    const right = inkIn(grid.width - 1, grid.width, 0, grid.height);
    expect({ top, bottom, left, right }).toEqual({ top: 0, bottom: 0, left: 0, right: 0 });
  });

  it('has two joined letter chunks plus three dots', () => {
    expect(connectedComponents(grid)).toHaveLength(5);
  });

  it('puts ب at the right with its dot below the baseline', () => {
    const third = Math.floor(grid.width / 3);
    const mid = Math.floor(grid.height / 2);
    const dotBelowRight = inkIn(
      grid.width - third,
      grid.width,
      mid + Math.floor(grid.height / 4),
      grid.height,
    );
    expect(dotBelowRight).toBeGreaterThan(0);
  });

  it('puts the two ن dots above, one in the middle and one at the left', () => {
    const third = Math.floor(grid.width / 3);
    const mid = Math.floor(grid.height / 2);
    const above = mid - Math.floor(grid.height / 4);
    expect(inkIn(third, 2 * third, 0, above)).toBeGreaterThan(0);
    expect(inkIn(0, third, 0, above)).toBeGreaterThan(0);
  });
});
