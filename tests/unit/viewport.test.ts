import { describe, expect, it } from 'vitest';
import {
  clampOffsets,
  shiftForResize,
  fitViewport,
  pinchViewport,
  zoomAt,
  type Viewport,
} from '../../src/render/viewport';

/** The pattern point under a canvas point, which a pinch must not move. */
function pointUnder(viewport: Viewport, px: number, py: number): [number, number] {
  return [(px - viewport.offsetX) / viewport.scale, (py - viewport.offsetY) / viewport.scale];
}

describe('pinch zoom', () => {
  it('keeps the knot under the fingers under the fingers for the whole gesture', () => {
    const start: Viewport = { scale: 8, offsetX: 120, offsetY: 60 };
    const px = 400;
    const py = 300;
    const anchor = pointUnder(start, px, py);
    for (const factor of [1.1, 1.5, 2, 3.2, 5, 7.5]) {
      const next = pinchViewport(start, factor, px, py);
      const under = pointUnder(next, px, py);
      expect(under[0]).toBeCloseTo(anchor[0], 6);
      expect(under[1]).toBeCloseTo(anchor[1], 6);
    }
  });

  it('moves the offset only as far as the zoom asks', () => {
    // The bug this covers: each pointermove re-anchored the already-anchored view, so the offsets
    // shrank frame after frame and the chart left the canvas.
    const start: Viewport = { scale: 8, offsetX: 120, offsetY: 60 };
    let previous = start;
    for (const factor of [1.1, 1.2, 1.35, 1.5, 1.7, 2, 2.4, 2.9, 3.5, 4.2]) {
      const next = pinchViewport(start, factor, 400, 300);
      expect(next.offsetX).toBeLessThanOrEqual(previous.offsetX);
      previous = next;
    }
    const last = pinchViewport(start, 4.2, 400, 300);
    expect(Math.abs(last.offsetX)).toBeLessThan(5000);
    expect(Math.abs(last.offsetY)).toBeLessThan(5000);
  });

  it('clamps to the scale limits', () => {
    const start: Viewport = { scale: 8, offsetX: 0, offsetY: 0 };
    expect(pinchViewport(start, 1e6, 10, 10).scale).toBe(512);
    expect(pinchViewport(start, 1e-6, 10, 10).scale).toBe(1.6);
  });
});

describe('a whole pinch gesture', () => {
  it('leaves the pattern on the canvas after ten frames', () => {
    // Mirrors what the canvas does on every pointermove: start from the gesture snapshot, zoom,
    // then clamp so the pattern cannot leave the canvas.
    const canvasWidth = 924;
    const canvasHeight = 634;
    const start = fitViewport(17, 87, canvasWidth, canvasHeight, 20);
    const px = canvasWidth / 2;
    const py = canvasHeight / 2;
    let view = start;
    for (let frame = 1; frame <= 10; frame += 1) {
      const factor = (40 + frame * 16) / 40;
      view = clampOffsets(pinchViewport(start, factor, px, py), 17, 87, canvasWidth, canvasHeight);
    }
    const left = view.offsetX;
    const top = view.offsetY;
    const right = left + 17 * view.scale;
    const bottom = top + 87 * view.scale;
    expect(right).toBeGreaterThan(0);
    expect(left).toBeLessThan(canvasWidth);
    expect(bottom).toBeGreaterThan(0);
    expect(top).toBeLessThan(canvasHeight);
  });
});

describe('clampOffsets', () => {
  it('keeps part of the pattern on the canvas however far it is dragged', () => {
    const far: Viewport = { scale: 20, offsetX: -100000, offsetY: -100000 };
    const clamped = clampOffsets(far, 17, 87, 900, 600);
    expect(clamped.offsetX).toBeGreaterThanOrEqual(48 - 17 * 20);
    expect(clamped.offsetY).toBeGreaterThanOrEqual(48 - 87 * 20);
    expect(clamped.offsetX).toBeLessThanOrEqual(900 - 48);
    expect(clamped.offsetY).toBeLessThanOrEqual(600 - 48);
  });

  it('leaves a view that already shows the pattern alone', () => {
    const fitted = fitViewport(17, 87, 900, 600, 20);
    expect(clampOffsets(fitted, 17, 87, 900, 600)).toEqual(fitted);
  });

  it('never moves the scale', () => {
    const view: Viewport = { scale: 12.5, offsetX: -4000, offsetY: 9000 };
    expect(clampOffsets(view, 17, 87, 800, 500).scale).toBe(12.5);
  });
});

describe('a canvas that changes size', () => {
  it('keeps the pattern centred when the screen rotates', () => {
    // Portrait 924×634 -> landscape 1240×480 with the maker's own zoom in place.
    const portrait: Viewport = { scale: 14, offsetX: 300, offsetY: 40 };
    const centreBefore = {
      x: portrait.offsetX + (17 * portrait.scale) / 2,
      y: portrait.offsetY + (87 * portrait.scale) / 2,
    };
    const shifted = shiftForResize(portrait, 1240 - 924, 480 - 634);
    const centreAfter = {
      x: shifted.offsetX + (17 * shifted.scale) / 2,
      y: shifted.offsetY + (87 * shifted.scale) / 2,
    };
    expect(centreAfter.x - centreBefore.x).toBeCloseTo((1240 - 924) / 2, 6);
    expect(centreAfter.y - centreBefore.y).toBeCloseTo((480 - 634) / 2, 6);
    const clamped = clampOffsets(shifted, 17, 87, 1240, 480);
    expect(clamped.offsetX).toBeLessThanOrEqual(1240 - 48);
    expect(clamped.offsetY).toBeLessThanOrEqual(480 - 48);
  });
});

describe('zoom controls', () => {
  it('zoom in then out returns to the same view', () => {
    const start: Viewport = { scale: 10, offsetX: 40, offsetY: 25 };
    const zoomed = zoomAt(start, 1.25, 300, 200);
    const back = zoomAt(zoomed, 1 / 1.25, 300, 200);
    expect(back.scale).toBeCloseTo(start.scale, 9);
    expect(back.offsetX).toBeCloseTo(start.offsetX, 6);
    expect(back.offsetY).toBeCloseTo(start.offsetY, 6);
  });
});
