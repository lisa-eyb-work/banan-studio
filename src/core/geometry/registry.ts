import type { PatternDocument, StitchId } from '../model/document';
import type { StitchGeometry, StitchIssue } from './stitch';
import { loom } from './loom';
import { knots } from './knots';
import { brick, peyote } from './staggered';

/**
 * Four stitches, one interface. Peyote and brick stagger their rows by half a bead; the loom and
 * knots do not. Callers only ever see `StitchGeometry`, so adding a stitch never changes them.
 */
export const stitchRegistry: Record<StitchId, StitchGeometry> = {
  loom,
  peyote,
  brick,
  knots,
};

export function stitchFor(doc: PatternDocument): StitchGeometry {
  return stitchRegistry[doc.stitch];
}

export function availableStitches(): StitchGeometry[] {
  return Object.values(stitchRegistry).filter((stitch) => stitch.available);
}

export function validateStitch(doc: PatternDocument): StitchIssue[] {
  const stitch = stitchFor(doc);
  if (!stitch.available) {
    return [
      {
        row: 0,
        col: 0,
        code: 'unsupported-row',
        message: `stitch "${doc.stitch}" is not available in this build`,
      },
    ];
  }
  return stitch.validate(doc);
}
