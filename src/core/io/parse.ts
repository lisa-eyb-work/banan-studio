import { EMPTY, isValidCellValue, runsWidth } from '../model/cells';
import { LIMITS, createDocument, type PatternDocument } from '../model/document';
import { createPaletteEntry } from '../model/palette';
import { ImportFailure, type ImportError } from './errors';
import { migrate } from './migrate';
import { projectFileSchema } from './schema';

type ProjectFile = ReturnType<typeof projectFileSchema.parse>;

/** Never parse 20 MB of JSON just to reject it. */
export function parseProjectText(input: string): PatternDocument {
  if (input.length > LIMITS.maxFileBytes) {
    throw new ImportFailure([{ code: 'too-large', field: 'file' }]);
  }
  let raw: unknown;
  try {
    raw = JSON.parse(input);
  } catch {
    throw new ImportFailure([{ code: 'not-json', field: 'file' }]);
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new ImportFailure([{ code: 'invalid-field', field: 'file' }]);
  }
  const migrated = migrate(raw as Record<string, unknown>);
  const result = projectFileSchema.safeParse(migrated);
  if (!result.success) {
    const errors: ImportError[] = result.error.issues.slice(0, 8).map((issue) => ({
      code: 'invalid-field',
      field: issue.path.join('.') || 'file',
      detail: issue.message,
    }));
    throw new ImportFailure(errors);
  }
  return documentFromFile(result.data);
}

function documentFromFile(file: ProjectFile): PatternDocument {
  const errors: ImportError[] = [];
  const { project } = file;
  if (file.grid.rows.length !== project.height) {
    errors.push({ code: 'rows-count-mismatch', field: 'grid.rows' });
  }
  const palette = file.palette.map((entry, index) =>
    createPaletteEntry(
      {
        id: entry.id,
        code: entry.code,
        name: entry.name,
        hex: entry.hex,
        beadTypeId: entry.beadTypeId ?? null,
        symbol: entry.symbol,
      },
      index,
    ),
  );
  const beadTypeIds = new Set(file.beadTypes.map((type) => type.id));
  palette.forEach((entry, index) => {
    if (entry.beadTypeId && !beadTypeIds.has(entry.beadTypeId)) {
      errors.push({ code: 'unknown-bead-type', field: `palette.${index}.beadTypeId` });
    }
  });

  const doc = createDocument({
    id: project.id,
    name: project.name,
    width: project.width,
    height: project.height,
    stitch: project.stitch,
    beadMm: project.beadMm,
    currency: project.currency,
    numerals: project.numerals ?? 'arabic',
    now: project.createdAt,
  });
  doc.createdAt = project.createdAt;
  doc.updatedAt = project.updatedAt;
  doc.startSide = project.startSide;
  doc.firstRowAt = project.firstRowAt ?? 'bottom';
  doc.wastePct = project.wastePct;
  doc.extraCostsMinor = project.extraCostsMinor;
  doc.palette = palette;
  doc.beadTypes = file.beadTypes.map((type) => ({ ...type }));

  file.grid.rows.forEach((row, rowIndex) => {
    if (row.count > project.width) {
      errors.push({ code: 'runs-width-mismatch', field: `grid.rows.${rowIndex}.count` });
      return;
    }
    if (runsWidth(row.runs) !== row.count) {
      errors.push({ code: 'runs-width-mismatch', field: `grid.rows.${rowIndex}.runs` });
      return;
    }
    doc.rowOffsets[rowIndex] = row.offset;
    doc.rowCounts[rowIndex] = row.count;
    let col = 0;
    for (const [value, length] of row.runs) {
      for (let k = 0; k < length; k += 1, col += 1) {
        if (col >= project.width) break;
        if (!isValidCellValue(value, palette.length)) {
          errors.push({ code: 'invalid-cell-value', field: `grid.rows.${rowIndex}.runs` });
          return;
        }
        doc.cells[rowIndex * project.width + col] = value;
      }
    }
    for (; col < project.width; col += 1) doc.cells[rowIndex * project.width + col] = EMPTY;
  });

  if (file.progress) {
    for (const [start, length] of file.progress.rows) {
      for (let row = start; row < start + length && row < doc.height; row += 1) {
        doc.progress.rows[row] = 1;
      }
    }
  }

  if (errors.length > 0) throw new ImportFailure(errors);
  return doc;
}
