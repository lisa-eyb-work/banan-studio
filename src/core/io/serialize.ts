import type { PatternDocument } from '../model/document';
import { encodeRow } from '../model/cells';
import type { ProjectFile } from './schema';

export const APP_NAME = 'banan-studio';

function encodeProgress(rows: Uint8Array): Array<[number, number]> {
  const runs: Array<[number, number]> = [];
  let row = 0;
  while (row < rows.length) {
    if (rows[row] !== 1) {
      row += 1;
      continue;
    }
    let length = 1;
    while (row + length < rows.length && rows[row + length] === 1) length += 1;
    runs.push([row, length]);
    row += length;
  }
  return runs;
}

/**
 * The file format is the contract with the user's future self: run-length encoded rows,
 * Western digits, and no derived value the loader can recompute.
 */
export function serialiseProject(doc: PatternDocument, appVersion = '0.0.0'): ProjectFile {
  const rows = [];
  for (let row = 0; row < doc.height; row += 1) {
    rows.push({
      offset: doc.rowOffsets[row] === 1 ? (1 as const) : (0 as const),
      count: doc.rowCounts[row] ?? doc.width,
      runs: encodeRow(doc.cells, doc.width, row),
    });
  }
  return {
    schemaVersion: 1,
    app: { name: APP_NAME, version: appVersion },
    project: {
      id: doc.id,
      name: doc.name,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      stitch: doc.stitch,
      width: doc.width,
      height: doc.height,
      beadMm: doc.beadMm,
      startSide: doc.startSide,
      firstRowAt: doc.firstRowAt,
      currency: doc.currency,
      wastePct: doc.wastePct,
      extraCostsMinor: doc.extraCostsMinor,
      numerals: doc.numerals,
    },
    beadTypes: doc.beadTypes.map((type) => ({ ...type })),
    palette: doc.palette.map((entry) => ({
      id: entry.id,
      code: entry.code,
      name: entry.name,
      hex: entry.hex,
      beadTypeId: entry.beadTypeId,
      symbol: entry.symbol,
    })),
    grid: { encoding: 'rle', rows },
    progress: { encoding: 'rle', rows: encodeProgress(doc.progress.rows) },
  };
}

export function serialiseProjectText(doc: PatternDocument, appVersion = '0.0.0'): string {
  return `${JSON.stringify(serialiseProject(doc, appVersion), null, 2)}\n`;
}
