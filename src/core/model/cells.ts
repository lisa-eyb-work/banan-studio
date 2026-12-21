/**
 * Cell storage.
 *
 * A pattern is a `Uint16Array` of palette indices, row-major, with `EMPTY` marking a cell
 * that holds no bead. 16 bits keeps a 1000 x 2000 pattern at 4 MB and lets the renderer
 * paint a row in runs instead of per cell.
 */
export const EMPTY = 0xffff;
export const MAX_PALETTE_ENTRIES = 512;

export function createCells(width: number, height: number): Uint16Array {
  const cells = new Uint16Array(width * height);
  cells.fill(EMPTY);
  return cells;
}

export function indexOf(width: number, col: number, row: number): number {
  return row * width + col;
}

export function isInside(width: number, height: number, col: number, row: number): boolean {
  return col >= 0 && col < width && row >= 0 && row < height;
}

export function countFilled(cells: Uint16Array): number {
  let n = 0;
  for (let i = 0; i < cells.length; i += 1) if (cells[i] !== EMPTY) n += 1;
  return n;
}

/** Bead count per palette index, sized to the palette so a colour with zero beads reads as zero. */
export function countByColor(cells: Uint16Array, paletteLength: number): Uint32Array {
  const counts = new Uint32Array(paletteLength);
  for (let i = 0; i < cells.length; i += 1) {
    const value = cells[i];
    if (value !== EMPTY && value < paletteLength) counts[value] += 1;
  }
  return counts;
}

export function paletteIndexesInUse(cells: Uint16Array): Set<number> {
  const used = new Set<number>();
  for (let i = 0; i < cells.length; i += 1) {
    const value = cells[i];
    if (value !== EMPTY) used.add(value);
  }
  return used;
}

/** One row as `[paletteIndex, runLength]` pairs; empty cells are runs of `EMPTY`. */
export function encodeRow(cells: Uint16Array, width: number, row: number): Array<[number, number]> {
  const runs: Array<[number, number]> = [];
  const start = row * width;
  let value = cells[start];
  let length = 1;
  for (let col = 1; col < width; col += 1) {
    const next = cells[start + col];
    if (next === value) {
      length += 1;
    } else {
      runs.push([value, length]);
      value = next;
      length = 1;
    }
  }
  runs.push([value, length]);
  return runs;
}

export function decodeRow(
  runs: ReadonlyArray<readonly [number, number]>,
  width: number,
): Uint16Array {
  const row = new Uint16Array(width);
  let col = 0;
  for (const [value, length] of runs) {
    for (let k = 0; k < length && col < width; k += 1, col += 1) row[col] = value;
  }
  if (col < width) row.fill(EMPTY, col);
  return row;
}

export function runsWidth(runs: ReadonlyArray<readonly [number, number]>): number {
  let total = 0;
  for (const [, length] of runs) total += length;
  return total;
}

export function copyCells(cells: Uint16Array): Uint16Array {
  const copy = new Uint16Array(cells.length);
  copy.set(cells);
  return copy;
}

export function isValidCellValue(value: number, paletteLength: number): boolean {
  return value === EMPTY || (Number.isInteger(value) && value >= 0 && value < paletteLength);
}
