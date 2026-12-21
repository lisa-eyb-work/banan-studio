import type { PatternDocument, StitchId } from '../model/document';

export interface StitchIssue {
  row: number;
  col: number;
  code: 'unsupported-row' | 'missing-support' | 'count-jump' | 'turn-bead';
  message: string;
}

export interface StitchGeometry {
  readonly id: StitchId;
  readonly labelKey: 'stitch.loom' | 'stitch.peyote' | 'stitch.brick' | 'stitch.knots';
  /** False for stitches whose geometry is not shipped yet; the UI must not offer them. */
  readonly available: boolean;
  /** Half-bead lattice origin of a cell. */
  cellOrigin(row: number, col: number): { x: number; y: number };
  rowOffset(row: number): 0 | 1;
  rowBeadCount(row: number, doc: Pick<PatternDocument, 'width' | 'rowCounts'>): number;
  neighbours(row: number, col: number): ReadonlyArray<readonly [number, number]>;
  validate(doc: PatternDocument): StitchIssue[];
}
