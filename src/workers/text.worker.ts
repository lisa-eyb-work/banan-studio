/// <reference lib="webworker" />
import { findMinWidth, type GuardRasterizer } from '../core/text/guard';
import { rasterizeText } from '../core/text/raster';
import type { BinaryMask } from '../core/text/mask';

/**
 * Text work runs here, never on the main thread: rasterising a 200 x 200 word and searching
 * for its minimum width is tens of milliseconds each, and the dialog must stay responsive
 * while the user keeps typing.
 */
export interface TextRequest {
  text: string;
  family: string;
  weight: number;
  widthBeads: number;
  pxPerBead: number;
  threshold: number;
  fontUrl: string;
}

export type TextResponse =
  | {
      kind: 'preview';
      mask: BinaryMask;
      width: number;
      height: number;
      minWidth: number | null;
      fontReady: boolean;
      score: number;
      ms: number;
    }
  | { kind: 'error'; message: string };

let fontPromise: Promise<boolean> | null = null;

/**
 * The font has to be registered in the worker's own FontFaceSet: a worker's canvas does not
 * see the page's fonts. The bytes are fetched rather than handed to `url()` because a relative
 * URL inside a worker resolves against the worker script, which is not where the fonts live.
 */
function ensureFont(url: string, family: string): Promise<boolean> {
  fontPromise ??= (async () => {
    const fonts = (self as unknown as { fonts?: FontFaceSet }).fonts;
    if (!fonts) return false;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`font ${url} -> ${response.status}`);
    const buffer = await response.arrayBuffer();
    const face = new FontFace(family, buffer, { weight: '200 1000' });
    await face.load();
    fonts.add(face);
    await fonts.ready;
    return true;
  })();
  return fontPromise;
}

self.onmessage = async (event: MessageEvent<TextRequest>) => {
  const request = event.data;
  try {
    const fontReady = await ensureFont(request.fontUrl, request.family);
    const started = performance.now();
    // The guard only has to resolve beads, not pixels: a coarse raster is enough to compare
    // shapes and keeps the search (up to a dozen evaluations) inside a few hundred ms.
    const guardPxPerBead = Math.min(request.pxPerBead, 4);
    const rasterize: GuardRasterizer = (widthBeads) => ({
      coverage: rasterizeText({ ...request, widthBeads, pxPerBead: guardPxPerBead }).coverage,
    });
    const guard = findMinWidth(rasterize, request.widthBeads, request.threshold);
    const result = rasterizeText(request);
    const response: TextResponse = {
      kind: 'preview',
      mask: result.mask,
      width: result.mask.width,
      height: result.mask.height,
      minWidth: guard.minWidth,
      fontReady,
      score: guard.verdicts[0]?.score ?? 0,
      ms: Math.round(performance.now() - started),
    };
    (self as unknown as Worker).postMessage(response);
  } catch (error) {
    const response: TextResponse = { kind: 'error', message: String(error) };
    (self as unknown as Worker).postMessage(response);
  }
};
