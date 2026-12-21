import { z } from 'zod';
import { LIMITS } from '../model/document';

/**
 * Strict on purpose: unknown keys are rejected, not ignored. A file that carries fields
 * this build does not understand is either from a newer version or hand-edited, and
 * silently dropping the difference is how a user loses work.
 */
// eslint-disable-next-line no-control-regex -- the point is to reject control characters.
const CONTROL_CHARS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

const text = (max: number) =>
  z
    .string()
    .max(max)
    .refine((value) => !CONTROL_CHARS.test(value), { message: 'control-characters' });

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, { message: 'hex-colour' });
const isoCurrency = z.string().regex(/^[A-Z]{3}$/, { message: 'iso-currency' });

const beadTypeSchema = z.strictObject({
  id: text(120),
  label: text(200),
  sizeMm: z.number().finite().min(0.5).max(20),
  priceBasis: z.enum(['per_bead', 'per_pack']),
  unitPriceMinor: z.number().int().min(0).max(1_000_000_000),
  packSize: z.number().int().min(1).max(1_000_000),
  currency: isoCurrency,
});

const paletteEntrySchema = z.strictObject({
  id: text(120).optional(),
  code: text(200),
  name: text(200),
  hex: hexColor,
  beadTypeId: text(120).nullable().optional(),
  symbol: text(4).optional(),
});

const gridRowSchema = z.strictObject({
  offset: z.union([z.literal(0), z.literal(1)]),
  count: z.number().int().min(1).max(LIMITS.maxWidth),
  runs: z
    .array(
      z.tuple([z.number().int().min(0).max(65_535), z.number().int().min(1).max(LIMITS.maxWidth)]),
    )
    .max(LIMITS.maxWidth),
});

const progressSchema = z.strictObject({
  encoding: z.literal('rle'),
  /** Runs of finished rows: `[firstRow, runLength]`. */
  rows: z
    .array(
      z.tuple([
        z.number().int().min(0).max(LIMITS.maxHeight),
        z.number().int().min(1).max(LIMITS.maxHeight),
      ]),
    )
    .max(LIMITS.maxHeight),
});

export const projectFileSchema = z.strictObject({
  schemaVersion: z.number().int().min(1).max(1000),
  app: z.strictObject({ name: text(60), version: text(40) }).optional(),
  project: z.strictObject({
    id: text(120),
    name: text(LIMITS.maxNameLength),
    createdAt: z.string().min(1).max(40),
    updatedAt: z.string().min(1).max(40),
    stitch: z.enum(['loom', 'peyote', 'brick', 'knots']),
    width: z.number().int().min(LIMITS.minWidth).max(LIMITS.maxWidth),
    height: z.number().int().min(LIMITS.minHeight).max(LIMITS.maxHeight),
    beadMm: z.number().finite().min(0.5).max(20),
    startSide: z.enum(['right', 'left']),
    firstRowAt: z.enum(['bottom', 'top']).optional(),
    currency: isoCurrency,
    wastePct: z.number().int().min(0).max(100),
    extraCostsMinor: z.number().int().min(0).max(1_000_000_000),
    numerals: z.enum(['arabic', 'western']).optional(),
  }),
  beadTypes: z.array(beadTypeSchema).max(64),
  palette: z.array(paletteEntrySchema).max(LIMITS.maxPalette),
  grid: z.strictObject({
    encoding: z.literal('rle'),
    rows: z.array(gridRowSchema).max(LIMITS.maxHeight),
  }),
  progress: progressSchema.optional(),
});

export type ProjectFile = z.infer<typeof projectFileSchema>;
