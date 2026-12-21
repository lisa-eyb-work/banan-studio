import type { Viewport } from './viewport';
import { cellAtPoint } from './viewport';

export interface CellHit {
  row: number;
  col: number;
  index: number;
}

/** Pointer to cell, including the flat index the document uses. */
export function hitTest(
  viewport: Viewport,
  x: number,
  y: number,
  width: number,
  height: number,
): CellHit | null {
  const cell = cellAtPoint(viewport, x, y, width, height);
  if (!cell) return null;
  return { ...cell, index: cell.row * width + cell.col };
}

/** Bresenham between two cells, so a fast stroke leaves no gaps (R-TOOL-1). */
export function cellsBetween(
  from: { row: number; col: number },
  to: { row: number; col: number },
): Array<{ row: number; col: number }> {
  const points: Array<{ row: number; col: number }> = [];
  let x0 = from.col;
  let y0 = from.row;
  const x1 = to.col;
  const y1 = to.row;
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let error = dx - dy;
  for (;;) {
    points.push({ row: y0, col: x0 });
    if (x0 === x1 && y0 === y1) break;
    const e2 = error * 2;
    if (e2 > -dy) {
      error -= dy;
      x0 += sx;
    }
    if (e2 < dx) {
      error += dx;
      y0 += sy;
    }
  }
  return points;
}
