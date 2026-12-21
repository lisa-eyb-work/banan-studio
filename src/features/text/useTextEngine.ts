import { useCallback, useEffect, useRef, useState } from 'react';
import { findMinWidth, type GuardRasterizer } from '../../core/text/guard';
import { rasterizeText } from '../../core/text/raster';
import type { BinaryMask } from '../../core/text/mask';

export interface TextRequest {
  text: string;
  family: string;
  weight: number;
  widthBeads: number;
  pxPerBead: number;
  threshold: number;
  fontUrl: string;
}

export interface TextResult {
  mask: BinaryMask;
  width: number;
  height: number;
  minWidth: number | null;
  ms: number;
}

/**
 * Text engine driver.
 *
 * The rasteriser and the guard live in `core/text` and are pure enough to run anywhere; this
 * hook owns the debounce and the "still computing" state. It runs on the main thread today:
 * the worker path (`workers/text.worker.ts`) needs a font registered inside the worker's own
 * FontFaceSet, and until that is proven on every target browser the dialog stays honest about
 * where the work happens rather than shipping a spinner that never resolves.
 */
export function useTextEngine(): {
  result: TextResult | null;
  pending: boolean;
  error: string | null;
  request: (request: TextRequest) => void;
} {
  const [result, setResult] = useState<TextResult | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const generationRef = useRef(0);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const request = useCallback((payload: TextRequest) => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setPending(true);
    const generation = generationRef.current + 1;
    generationRef.current = generation;
    timerRef.current = window.setTimeout(() => {
      try {
        const started = performance.now();
        // The guard compares shapes, so it only needs to resolve beads, not pixels.
        const guardPx = Math.min(payload.pxPerBead, 4);
        const rasterize: GuardRasterizer = (widthBeads) => ({
          coverage: rasterizeText({ ...payload, widthBeads, pxPerBead: guardPx }).coverage,
        });
        // Bound the search: a word that needs more than this many extra beads is refused
        // anyway, and an unbounded search from a tiny width is the slowest case in the app.
        const maxWidth = Math.min(200, Math.max(60, payload.widthBeads + 60));
        const guard = findMinWidth(rasterize, payload.widthBeads, payload.threshold, { maxWidth });
        const rendered = rasterizeText(payload);
        if (generationRef.current !== generation) return;
        setResult({
          mask: rendered.mask,
          width: rendered.mask.width,
          height: rendered.mask.height,
          minWidth: guard.minWidth,
          ms: Math.round(performance.now() - started),
        });
        setError(null);
      } catch (cause) {
        setError(String(cause));
      } finally {
        if (generationRef.current === generation) setPending(false);
      }
    }, 250);
  }, []);

  return { result, pending, error, request };
}
