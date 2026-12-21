import { describe, expect, it } from 'vitest';
import { evaluateWidth, findMinWidth, type GuardRasterizer } from '../../src/core/text/guard';
import {
  downsample,
  jaccard,
  noiseRatio,
  thresholdMask,
  type CoverageGrid,
} from '../../src/core/text/mask';

/** A grid with a vertical stroke at the start and a dot at `dotCol` (99 = no dot). */
function shape(width: number, height: number, strokeWidth: number, dotCol: number): CoverageGrid {
  const data = new Uint8Array(width * height);
  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const inStroke = col < strokeWidth;
      const inDot = col >= dotCol && col < dotCol + strokeWidth && row >= Math.floor(height / 2);
      data[row * width + col] = inStroke || inDot ? 255 : 0;
    }
  }
  return { width, height, data };
}

/**
 * A word modelled the way the guard actually sees one: a stroke plus a dot, drawn in bead
 * units. The dot is lost below `legibleFrom` beads, and the reference at four times the width
 * still has it — that is precisely the failure the guard exists to catch.
 */
function shapeAt(width: number, legibleFrom: number): CoverageGrid {
  const height = Math.max(4, Math.round(width * 0.4));
  // Features are at least two beads wide, so at four times the width they survive being
  // averaged back down: a reference that cannot be resolved at 1x is not a reference.
  const stroke = Math.max(2, Math.round(width / 12));
  const dot = width >= legibleFrom ? Math.round(width * 0.55) : 99;
  return shape(width, height, stroke, dot);
}

const legibleFrom =
  (limit: number): GuardRasterizer =>
  (widthBeads) => ({
    coverage: shapeAt(widthBeads, limit),
  });

/**
 * A word whose detail only resolves in the reference: the dot exists from 100 beads up, so a
 * requested width under 40 never has it while its four-times reference always does.
 */
const neverLegible: GuardRasterizer = (widthBeads) => ({
  coverage: shapeAt(widthBeads, 100),
});

describe('mask metrics', () => {
  it('counts intersection over union', () => {
    const a = thresholdMask(shape(10, 10, 2, 6), 0.5);
    expect(jaccard(a, a)).toBe(1);
    const c = thresholdMask(shape(10, 10, 2, 2), 0.5);
    expect(jaccard(a, c)).toBeLessThan(0.8);
  });

  it('averages a grid down by an integer factor', () => {
    const small = downsample(shape(8, 8, 8, 0), 4);
    expect([small.width, small.height]).toEqual([2, 2]);
    expect(Array.from(small.data)).toEqual([255, 255, 255, 255]);
  });

  it('treats a single-cell speck the reference does not have as noise', () => {
    const speck = new Uint8Array(12 * 6);
    speck[3 * 12 + 9] = 255;
    const withSpeck = thresholdMask({ width: 12, height: 6, data: speck }, 0.5);
    const without = thresholdMask(shape(12, 6, 1, 99), 0.5);
    expect(noiseRatio(withSpeck, without, 3)).toBeGreaterThan(0);
  });
});

describe('readability guard', () => {
  it('passes a width whose reference agrees with it', () => {
    const verdict = evaluateWidth(legibleFrom(10), 40, 0.35);
    expect(verdict.pass).toBe(true);
    expect(verdict.score).toBeGreaterThan(0.9);
  });

  it('fails a width that loses the dot the reference keeps', () => {
    const verdict = evaluateWidth(legibleFrom(24), 10, 0.35);
    expect(verdict.pass).toBe(false);
    expect(verdict.score).toBeLessThan(0.8);
  });

  it('returns the requested width when it already passes', () => {
    const result = findMinWidth(legibleFrom(1), 30, 0.35);
    expect(result.minWidth).toBe(30);
    expect(result.evaluations).toBe(1);
  });

  it('searches upward and lands on the first width that passes', () => {
    const result = findMinWidth(legibleFrom(24), 8, 0.35, { maxWidth: 60 });
    expect(result.minWidth).toBe(24);
    expect(result.verdicts.length).toBeGreaterThan(1);
  });

  it('never suggests a width below the request', () => {
    const result = findMinWidth(legibleFrom(10), 30, 0.35);
    expect(result.minWidth).toBe(30);
  });

  it('reports no width when nothing within the limit passes', () => {
    const result = findMinWidth(neverLegible, 8, 0.35, {
      maxWidth: 40,
      evaluate: (width) => ({ width, score: 0.4, noise: 0.2, pass: false }),
    });
    expect(result.minWidth).toBeNull();
    expect(result.verdicts.length).toBeGreaterThan(1);
  });
});
