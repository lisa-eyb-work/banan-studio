import { EMPTY, MAX_PALETTE_ENTRIES, createCells } from './cells';

export type StitchId = 'loom' | 'peyote' | 'brick' | 'knots';
/** What the grid means. Beads and knots share one engine; the craft decides how it reads. */
export type CraftId = 'beads' | 'knots';
export const DEFAULT_CRAFT: CraftId = 'knots';
export const CRAFT_STITCH: Record<CraftId, StitchId> = { beads: 'loom', knots: 'knots' };
export const CRAFT_LABEL: Record<CraftId, 'craft.beads' | 'craft.knots'> = {
  beads: 'craft.beads',
  knots: 'craft.knots',
};
export function craftOf(doc: Pick<PatternDocument, 'stitch'>): CraftId {
  return doc.stitch === 'knots' ? 'knots' : 'beads';
}
export type StartSide = 'right' | 'left';
export type FirstRowAt = 'bottom' | 'top';
/** R-SET-2a: the project owns its numeral style; JSON and file names always use Western digits. */
export type NumeralStyle = 'arabic' | 'western';
export type PriceBasis = 'per_bead' | 'per_pack';

export interface PaletteEntry {
  id: string;
  /** Free text the user owns, e.g. a shop's colour code. Never a supplier catalogue id. */
  code: string;
  name: string;
  hex: string;
  beadTypeId: string | null;
  symbol: string;
}

export interface BeadType {
  id: string;
  label: string;
  sizeMm: number;
  priceBasis: PriceBasis;
  /** Integer minor units (piastres/cents). Money never becomes a float. */
  unitPriceMinor: number;
  packSize: number;
  currency: string;
}

export interface PatternDocument {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  stitch: StitchId;
  width: number;
  height: number;
  beadMm: number;
  cells: Uint16Array;
  palette: PaletteEntry[];
  beadTypes: BeadType[];
  rowOffsets: Uint8Array;
  rowCounts: Uint16Array;
  startSide: StartSide;
  firstRowAt: FirstRowAt;
  currency: string;
  wastePct: number;
  extraCostsMinor: number;
  numerals: NumeralStyle;
  /** 1 = row finished. Per-bead progress lands with weaving mode (Phase 5). */
  progress: { rows: Uint8Array };
  schemaVersion: 1;
}

export const LIMITS = {
  minWidth: 1,
  maxWidth: 1000,
  minHeight: 1,
  maxHeight: 2000,
  maxPalette: MAX_PALETTE_ENTRIES,
  maxNameLength: 200,
  maxFileBytes: 20 * 1024 * 1024,
} as const;

export interface NewDocumentOptions {
  name: string;
  width: number;
  height: number;
  stitch?: StitchId;
  beadMm?: number;
  currency?: string;
  numerals?: NumeralStyle;
  id?: string;
  now?: string;
}

export function newId(prefix = ''): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  if (uuid) return `${prefix}${uuid.replace(/-/g, '').slice(0, 12)}`;
  return `${prefix}${Math.random().toString(36).slice(2, 14)}`;
}

/**
 * Row layout is data, not geometry: it says how many beads a row holds and whether it sits
 * half a bead over. Peyote and brick add their own geometry in Phase 4; until then only
 * loom is offered, but the fields exist so adding them stays additive.
 */
export function rowLayout(
  stitch: StitchId,
  width: number,
  height: number,
): { rowOffsets: Uint8Array; rowCounts: Uint16Array } {
  const rowOffsets = new Uint8Array(height);
  const rowCounts = new Uint16Array(height);
  for (let row = 0; row < height; row += 1) {
    rowOffsets[row] = stitch === 'loom' ? 0 : row % 2;
    rowCounts[row] = width;
  }
  return { rowOffsets, rowCounts };
}

export function createDocument(options: NewDocumentOptions): PatternDocument {
  const width = clampInt(options.width, LIMITS.minWidth, LIMITS.maxWidth);
  const height = clampInt(options.height, LIMITS.minHeight, LIMITS.maxHeight);
  const stitch = options.stitch ?? CRAFT_STITCH[DEFAULT_CRAFT];
  const now = options.now ?? new Date().toISOString();
  const { rowOffsets, rowCounts } = rowLayout(stitch, width, height);
  return {
    id: options.id ?? newId(),
    name: options.name.slice(0, LIMITS.maxNameLength),
    createdAt: now,
    updatedAt: now,
    stitch,
    width,
    height,
    beadMm: options.beadMm ?? 1.6,
    cells: createCells(width, height),
    palette: [],
    beadTypes: [],
    rowOffsets,
    rowCounts,
    startSide: 'right',
    firstRowAt: 'bottom',
    currency: options.currency ?? 'EGP',
    wastePct: 0,
    extraCostsMinor: 0,
    numerals: options.numerals ?? 'arabic',
    progress: { rows: new Uint8Array(height) },
    schemaVersion: 1,
  };
}

export function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function paletteEntryAt(doc: PatternDocument, index: number): PaletteEntry | undefined {
  if (!Number.isInteger(index) || index < 0 || index >= doc.palette.length) return undefined;
  return doc.palette[index];
}

export function beadTypeById(doc: PatternDocument, id: string | null): BeadType | undefined {
  if (!id) return undefined;
  return doc.beadTypes.find((type) => type.id === id);
}

/** Every invariant a command must leave intact; run in tests and in development builds. */
export function validateInvariants(doc: PatternDocument): string[] {
  const problems: string[] = [];
  if (doc.cells.length !== doc.width * doc.height) {
    problems.push(`cells length ${doc.cells.length} != ${doc.width}x${doc.height}`);
  }
  if (doc.palette.length > LIMITS.maxPalette) problems.push('palette exceeds 512 entries');
  if (doc.rowCounts.length !== doc.height) problems.push('rowCounts length != height');
  if (doc.rowOffsets.length !== doc.height) problems.push('rowOffsets length != height');
  if (doc.progress.rows.length !== doc.height) problems.push('progress length != height');
  if (doc.width < LIMITS.minWidth || doc.width > LIMITS.maxWidth)
    problems.push('width out of range');
  if (doc.height < LIMITS.minHeight || doc.height > LIMITS.maxHeight)
    problems.push('height out of range');
  const beadTypeIds = new Set(doc.beadTypes.map((type) => type.id));
  for (const entry of doc.palette) {
    if (entry.beadTypeId && !beadTypeIds.has(entry.beadTypeId)) {
      problems.push(`palette entry ${entry.id} points at a missing bead type`);
    }
  }
  for (let i = 0; i < doc.cells.length; i += 1) {
    const value = doc.cells[i];
    if (value !== EMPTY && value >= doc.palette.length) {
      problems.push(`cell ${i} points at palette index ${value} outside ${doc.palette.length}`);
      break;
    }
  }
  return problems;
}

export function cloneDocument(doc: PatternDocument): PatternDocument {
  const cells = new Uint16Array(doc.cells.length);
  cells.set(doc.cells);
  return {
    ...doc,
    cells,
    palette: doc.palette.map((entry) => ({ ...entry })),
    beadTypes: doc.beadTypes.map((type) => ({ ...type })),
    rowOffsets: new Uint8Array(doc.rowOffsets),
    rowCounts: new Uint16Array(doc.rowCounts),
    progress: { rows: new Uint8Array(doc.progress.rows) },
  };
}

/** Physical size of the piece; the cost panel and every export state it in cm and inches. */
export function patternSizeMm(doc: PatternDocument): { widthMm: number; heightMm: number } {
  let widest = doc.width;
  for (let row = 0; row < doc.rowCounts.length; row += 1)
    widest = Math.max(widest, doc.rowCounts[row]);
  return { widthMm: widest * doc.beadMm, heightMm: doc.height * doc.beadMm };
}
