import { coverageFromAlpha, thresholdMask, type BinaryMask, type CoverageGrid } from './mask';
import { normaliseText } from './normalize';

/**
 * Rasterise text once, at high resolution, with the browser's own shaper.
 *
 * The whole Arabic pipeline rests on this: `fillText` performs cursive joining, contextual
 * letterforms and bidi ordering, so we never place a letter ourselves and never apply
 * letter-spacing (it would break the joins). One `fillText` per line, `direction = 'rtl'`,
 * an explicit `textAlign`, and a canvas large enough that a bead is a real block of pixels.
 */
export interface RasterOptions {
  text: string;
  family: string;
  weight?: number;
  widthBeads: number;
  /** Pixels per bead used for the mask; 12 is the default (PRD §12.2). */
  pxPerBead?: number;
  threshold?: number;
  lineHeightRatio?: number;
  maxPixels?: number;
}

export interface RasterResult {
  mask: BinaryMask;
  coverage: CoverageGrid;
  pxPerBead: number;
  fontSizePx: number;
  lines: string[];
  /** True when the raster had to shrink k to stay under the canvas cap. */
  reducedResolution: boolean;
}

const MAX_CANVAS_SIDE = 4096;

function makeCanvas(width: number, height: number): OffscreenCanvas | HTMLCanvasElement {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

export function fontString(family: string, weight: number, sizePx: number): string {
  return `${weight} ${sizePx}px "${family}", serif`;
}

export function rasterizeText(options: RasterOptions): RasterResult {
  const normalised = normaliseText(options.text, { stripDiacritics: false, stripTatweel: false });
  const lines = normalised.lines.length > 0 ? normalised.lines : [''];
  const lineHeightRatio = options.lineHeightRatio ?? 1.55;
  const threshold = options.threshold ?? 0.35;
  const weight = options.weight ?? 700;
  const maxPixels = options.maxPixels ?? MAX_CANVAS_SIDE;

  // Measure at a fixed reference size, then scale: font metrics are linear in size.
  const measureCanvas = makeCanvas(8, 8);
  const measureCtx = measureCanvas.getContext('2d') as
    CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!measureCtx) throw new Error('canvas 2d context unavailable');
  const REF = 100;
  measureCtx.font = fontString(options.family, weight, REF);
  measureCtx.direction = 'rtl';
  measureCtx.textAlign = 'center';
  measureCtx.textBaseline = 'alphabetic';
  let widest = 0;
  let inkShift = 0;
  for (const line of lines) {
    const metrics = measureCtx.measureText(line);
    // Ink box, not advance width: Arabic side bearings are asymmetric, so fitting the advance
    // width clips the tail of the last letter at the edge of the grid.
    const left = metrics.actualBoundingBoxLeft || 0;
    const right = metrics.actualBoundingBoxRight || 0;
    const ink = left + right;
    const width = ink > 0 ? ink : metrics.width;
    if (width > widest) {
      widest = width;
      // Draw off-centre by exactly the asymmetry, so the ink lands centred on the canvas.
      inkShift = (left - right) / 2;
    }
  }
  if (widest <= 0) widest = REF;

  let pxPerBead = options.pxPerBead ?? 12;
  // One bead of margin on every side: dots above and below sit outside the em box, and a
  // mask whose ink touches its own edge means a letter was cut, which the product must never
  // produce. The margin is part of the word box the user asks for.
  const padBeads = 1;
  const fitWidth = Math.max(1, (options.widthBeads - padBeads * 2) * pxPerBead * 0.98);
  let fontSizePx = (fitWidth / widest) * REF;

  // Height of the text block in beads, from real font metrics, not a guess.
  const metrics = measureCtx.measureText('بنان');
  const ascentRatio = (metrics.actualBoundingBoxAscent || REF * 0.8) / REF;
  const descentRatio = (metrics.actualBoundingBoxDescent || REF * 0.25) / REF;
  const blockHeightPx =
    (ascentRatio + descentRatio) * fontSizePx + (lines.length - 1) * lineHeightRatio * fontSizePx;
  let heightBeads = Math.max(1, Math.ceil(blockHeightPx / pxPerBead) + padBeads * 2);

  let widthPxFinal = Math.round(options.widthBeads * pxPerBead);
  let heightPxFinal = Math.round(heightBeads * pxPerBead);
  let reducedResolution = false;
  while (Math.max(widthPxFinal, heightPxFinal) > maxPixels && pxPerBead > 1) {
    pxPerBead -= 1;
    reducedResolution = true;
    fontSizePx = ((options.widthBeads * pxPerBead * 0.94) / widest) * REF;
    widthPxFinal = Math.round(options.widthBeads * pxPerBead);
    heightPxFinal = Math.round(heightBeads * pxPerBead);
  }

  let canvas = makeCanvas(widthPxFinal, heightPxFinal);
  const paint = (
    context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    size: number,
  ): void => {
    context.clearRect(0, 0, widthPxFinal, heightPxFinal);
    context.font = fontString(options.family, weight, size);
    context.direction = 'rtl';
    context.textAlign = 'center';
    context.textBaseline = 'alphabetic';
    context.fillStyle = '#000';
    const lineStep = lineHeightRatio * size;
    const ascent = padBeads * pxPerBead + ascentRatio * size;
    const drawX = widthPxFinal / 2 + inkShift * (size / REF);
    lines.forEach((line, index) => {
      context.fillText(line, drawX, ascent + index * lineStep);
    });
  };

  const readAlpha = (
    context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  ): Uint8Array => {
    const image = context.getImageData(0, 0, widthPxFinal, heightPxFinal);
    const alpha = new Uint8Array(widthPxFinal * heightPxFinal);
    for (let i = 0; i < alpha.length; i += 1) alpha[i] = image.data[i * 4 + 3];
    return alpha;
  };

  const touchesEdge = (alpha: Uint8Array): boolean => {
    for (let x = 0; x < widthPxFinal; x += 1) {
      if (alpha[x] > 8 || alpha[(heightPxFinal - 1) * widthPxFinal + x] > 8) return true;
    }
    for (let y = 0; y < heightPxFinal; y += 1) {
      if (alpha[y * widthPxFinal] > 8 || alpha[y * widthPxFinal + widthPxFinal - 1] > 8)
        return true;
    }
    return false;
  };

  let ctx = canvas.getContext('2d', { willReadFrequently: true }) as
    CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) throw new Error('canvas 2d context unavailable');
  paint(ctx, fontSizePx);
  let alpha = readAlpha(ctx);
  // Measure the result, do not trust the metric: if any ink reaches an edge, shrink and
  // redraw. Clipping a letter's tail is the one failure the product cannot ship silently.
  for (let attempt = 0; attempt < 4 && touchesEdge(alpha); attempt += 1) {
    fontSizePx *= 0.94;
    heightBeads = Math.max(
      1,
      Math.ceil(
        ((ascentRatio + descentRatio) * fontSizePx +
          (lines.length - 1) * lineHeightRatio * fontSizePx) /
          pxPerBead,
      ),
    );
    heightPxFinal = Math.round(heightBeads * pxPerBead);
    canvas = makeCanvas(widthPxFinal, heightPxFinal);
    ctx = canvas.getContext('2d', { willReadFrequently: true }) as
      CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
    if (!ctx) throw new Error('canvas 2d context unavailable');
    paint(ctx, fontSizePx);
    alpha = readAlpha(ctx);
  }

  const coverage = coverageFromAlpha(
    alpha,
    widthPxFinal,
    heightPxFinal,
    options.widthBeads,
    heightBeads,
  );
  return {
    mask: thresholdMask(coverage, threshold),
    coverage,
    pxPerBead,
    fontSizePx,
    lines,
    reducedResolution,
  };
}
