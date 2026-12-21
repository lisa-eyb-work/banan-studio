import {
  downsample,
  jaccard,
  noiseRatio,
  thresholdMask,
  type BinaryMask,
  type CoverageGrid,
} from './mask';

/**
 * The readability guard: the product's promise that it will not hand back a chart nobody can
 * read. It is computed, not guessed — the requested width is compared against a four-times
 * wider reference of the same text, and a width that loses too much of the letterform is
 * refused with the smallest width that survives.
 */
export const GUARD = {
  /** The reference is rendered this many times wider, then averaged back onto the same lattice. */
  referenceFactor: 4,
  /** Below this Jaccard score the word has lost too much shape to be read. */
  passScore: 0.8,
  /** Share of specks that exist only at the requested width. */
  maxNoise: 0.05,
  /** A component smaller than this is a speck, not a stroke. */
  noiseComponent: 3,
  /** The widest pattern the editor allows, so the search always terminates. */
  maxWidth: 200,
} as const;

export interface GuardRaster {
  coverage: CoverageGrid;
}

export type GuardRasterizer = (widthBeads: number) => GuardRaster;

export interface WidthVerdict {
  width: number;
  score: number;
  noise: number;
  pass: boolean;
}

export interface GuardResult {
  requested: number;
  /** Null when even the widest allowed pattern fails; the UI then needs an explicit override. */
  minWidth: number | null;
  verdicts: WidthVerdict[];
  evaluations: number;
}

export function evaluateWidth(
  rasterize: GuardRasterizer,
  widthBeads: number,
  threshold: number,
): WidthVerdict {
  const requested = rasterize(widthBeads);
  const reference = rasterize(widthBeads * GUARD.referenceFactor);
  const mask: BinaryMask = thresholdMask(requested.coverage, threshold);
  const referenceMask = thresholdMask(
    downsample(reference.coverage, GUARD.referenceFactor),
    threshold,
  );
  const score = jaccard(mask, referenceMask);
  const noise = noiseRatio(mask, referenceMask, GUARD.noiseComponent);
  return {
    width: widthBeads,
    score,
    noise,
    pass: score >= GUARD.passScore && noise <= GUARD.maxNoise,
  };
}

/**
 * Smallest width at or above `requested` that passes. A binary search would be enough if the
 * score were monotonic; it is not perfectly (a single lucky cell can cross the line), so the
 * window around the answer is checked cell by cell and the first passing width wins.
 */
export interface SearchOptions {
  maxWidth?: number;
  /** Injectable for tests and for callers that score differently; defaults to the guard. */
  evaluate?: (width: number) => WidthVerdict;
}

export function findMinWidth(
  rasterize: GuardRasterizer,
  requested: number,
  threshold: number,
  options: SearchOptions = {},
): GuardResult {
  const maxWidth = options.maxWidth ?? GUARD.maxWidth;
  const score = options.evaluate ?? ((width: number) => evaluateWidth(rasterize, width, threshold));
  const verdicts: WidthVerdict[] = [];
  const record = (verdict: WidthVerdict): WidthVerdict => {
    verdicts.push(verdict);
    return verdict;
  };

  const first = record(score(requested));
  if (first.pass) return { requested, minWidth: requested, verdicts, evaluations: verdicts.length };

  let low = requested + 1;
  let high = maxWidth;
  let best: number | null = null;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const verdict = record(score(mid));
    if (verdict.pass) {
      best = mid;
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }

  if (best !== null) {
    for (let width = Math.max(requested + 1, best - 2); width < best; width += 1) {
      const verdict = record(score(width));
      if (verdict.pass) {
        best = width;
        break;
      }
    }
  }

  return { requested, minWidth: best, verdicts, evaluations: verdicts.length };
}
