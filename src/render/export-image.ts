import { EMPTY } from '../core/model/cells';
import type { PatternDocument } from '../core/model/document';

export interface ImageOptions {
  /** Pixels per bead at 1x. The renderer multiplies by `scale` for retina exports. */
  beadPx: number;
  scale: number;
  marginPx: number;
  grid: boolean;
  background: string;
  gridColour: string;
}

export const IMAGE_DEFAULTS: ImageOptions = {
  beadPx: 12,
  scale: 2,
  marginPx: 24,
  grid: false,
  background: '#ffffff',
  gridColour: '#ece5d6',
};

export interface ImageSize {
  width: number;
  height: number;
  bead: number;
  margin: number;
}

/** Pure maths so the pixel size can be tested without a canvas. */
export function imageSize(doc: PatternDocument, options: ImageOptions): ImageSize {
  const bead = Math.max(1, Math.round(options.beadPx * options.scale));
  const margin = Math.max(0, Math.round(options.marginPx * options.scale));
  return {
    width: doc.width * bead + margin * 2,
    height: doc.height * bead + margin * 2,
    bead,
    margin,
  };
}

export function paintPattern(
  context: CanvasRenderingContext2D,
  doc: PatternDocument,
  options: ImageOptions,
): ImageSize {
  const size = imageSize(doc, options);
  context.fillStyle = options.background;
  context.fillRect(0, 0, size.width, size.height);

  for (let row = 0; row < doc.height; row += 1) {
    for (let col = 0; col < doc.width; col += 1) {
      const value = doc.cells[row * doc.width + col];
      if (value === EMPTY) continue;
      const entry = doc.palette[value];
      if (!entry) continue;
      context.fillStyle = entry.hex;
      context.fillRect(
        size.margin + col * size.bead,
        size.margin + row * size.bead,
        size.bead,
        size.bead,
      );
    }
  }

  if (options.grid && size.bead >= 6) {
    context.strokeStyle = options.gridColour;
    context.lineWidth = Math.max(1, Math.round(options.scale / 2));
    context.beginPath();
    for (let col = 0; col <= doc.width; col += 1) {
      const x = size.margin + col * size.bead + 0.5;
      context.moveTo(x, size.margin);
      context.lineTo(x, size.margin + doc.height * size.bead);
    }
    for (let row = 0; row <= doc.height; row += 1) {
      const y = size.margin + row * size.bead + 0.5;
      context.moveTo(size.margin, y);
      context.lineTo(size.margin + doc.width * size.bead, y);
    }
    context.stroke();
  }

  return size;
}

export function imageFileName(doc: PatternDocument, now = new Date()): string {
  const latin = doc.name
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase()
    .slice(0, 40);
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
  return `${latin.length > 0 ? latin : 'banan'}-${stamp}.png`;
}
