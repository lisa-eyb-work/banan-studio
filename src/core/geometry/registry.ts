import type { PatternDocument, StitchId } from '../model/document';
import type { StitchGeometry, StitchIssue } from './stitch';
import { loom } from './loom';
import { knots } from './knots';

/**
 * Peyote and brick are seams, not features, in this build.
 *
 * The row rules from PRD v1.1 §13.3-§13.5 are recorded here so the data model and the word
 * chart can be written against them, but no geometry is implemented: staggered lattices,
 * turn beads and brick support checks land in Phase 4 behind this same interface, and
 * adding them must not change any caller.
 */
function pending(id: 'peyote' | 'brick', labelKey: StitchGeometry['labelKey']): StitchGeometry {
  const notYet = (): never => {
    throw new Error(`stitch "${id}" is not implemented in this build`);
  };
  return {
    id,
    labelKey,
    available: false,
    cellOrigin: notYet,
    rowOffset: notYet,
    rowBeadCount: notYet,
    neighbours: notYet,
    validate: notYet,
  };
}

export const stitchRegistry: Record<StitchId, StitchGeometry> = {
  loom,
  peyote: pending('peyote', 'stitch.peyote'),
  brick: pending('brick', 'stitch.brick'),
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
