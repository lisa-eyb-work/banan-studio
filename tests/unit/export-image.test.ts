import { describe, expect, it } from 'vitest';
import { IMAGE_DEFAULTS, imageFileName, imageSize } from '../../src/render/export-image';
import { createDocument } from '../../src/core/model/document';

describe('png export maths', () => {
  it('sizes the image from the beads, the scale and the margin', () => {
    const doc = createDocument({ name: 'png', width: 51, height: 71 });
    const size = imageSize(doc, { ...IMAGE_DEFAULTS, beadPx: 12, scale: 2, marginPx: 24 });
    expect(size.bead).toBe(24);
    expect(size.margin).toBe(48);
    expect(size.width).toBe(51 * 24 + 96);
    expect(size.height).toBe(71 * 24 + 96);
  });

  it('never goes below one pixel per bead', () => {
    const doc = createDocument({ name: 'tiny', width: 10, height: 10 });
    const size = imageSize(doc, { ...IMAGE_DEFAULTS, beadPx: 0.2, scale: 0.5 });
    expect(size.bead).toBe(1);
  });

  it('names the png after the project and the day', () => {
    const doc = createDocument({ name: 'Banan Studio', width: 10, height: 10 });
    expect(imageFileName(doc, new Date(2026, 11, 21))).toBe('banan-studio-2026-12-21.png');
  });
});
