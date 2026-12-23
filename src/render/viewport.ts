/**
 * Viewport maths, pure and testable.
 *
 * `scale` is pixels per bead; zoom is expressed as a percentage of a 16 px bead so the UI can
 * say 100% and mean "a bead you can see". There is no `ctx.scale` anywhere in the renderer:
 * the transform is applied by computing the visible cell range, which keeps culling honest
 * and keeps the grid lines crisp at every zoom.
 */
export interface Viewport {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export const BASE_BEAD_PX = 16;
export const MIN_SCALE = 1.6;
export const MAX_SCALE = 512;
/**
 * Pixels per bead at which the renderer can draw a bead instead of a coloured square. Below this a
 * bead is smaller than a pixel, so the chart draws cells — and a long piece opened fitted to the
 * screen shows a grid of squares, which is not what the piece looks like (Ahmed, 22 Dec).
 */
export const BEAD_SCALE = 6;
/** Staggered stitches need one more pixel before the disc reads as a bead. */
export const BEAD_SCALE_STAGGERED = 8;

export function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

export function zoomPercent(scale: number): number {
  return Math.round((scale / BASE_BEAD_PX) * 100);
}

export function zoomAt(viewport: Viewport, factor: number, px: number, py: number): Viewport {
  const nextScale = clampScale(viewport.scale * factor);
  const applied = nextScale / viewport.scale;
  return {
    scale: nextScale,
    offsetX: px - (px - viewport.offsetX) * applied,
    offsetY: py - (py - viewport.offsetY) * applied,
  };
}

/**
 * Zoom that starts from a gesture snapshot. A pinch must be computed from the scale and offsets
 * the gesture started with, never from the values it has already moved: anchoring an already
 * anchored view again multiplies the offset every frame and throws the pattern off the canvas.
 */
export function pinchViewport(start: Viewport, factor: number, px: number, py: number): Viewport {
  return zoomAt(start, factor, px, py);
}

/**
 * Keep the same point of the pattern at the centre when the canvas itself changes size — a phone
 * rotation, the keyboard opening, or the browser toolbar collapsing. Without this the pattern
 * keeps its old offsets and drifts towards a corner.
 */
export function shiftForResize(
  viewport: Viewport,
  deltaWidth: number,
  deltaHeight: number,
): Viewport {
  return {
    scale: viewport.scale,
    offsetX: viewport.offsetX + deltaWidth / 2,
    offsetY: viewport.offsetY + deltaHeight / 2,
  };
}

/**
 * Keep the pattern reachable: at least `keepVisible` pixels of it stay on the canvas, however far
 * the maker pans or zooms. Without this a pinch can leave a blank canvas with no way back.
 */
export function clampOffsets(
  viewport: Viewport,
  docWidth: number,
  docHeight: number,
  canvasWidth: number,
  canvasHeight: number,
  keepVisible = 48,
): Viewport {
  const patternWidth = Math.max(1, docWidth * viewport.scale);
  const patternHeight = Math.max(1, docHeight * viewport.scale);
  const minX = Math.min(keepVisible - patternWidth, canvasWidth - keepVisible);
  const maxX = Math.max(canvasWidth - keepVisible, keepVisible - patternWidth);
  const minY = Math.min(keepVisible - patternHeight, canvasHeight - keepVisible);
  const maxY = Math.max(canvasHeight - keepVisible, keepVisible - patternHeight);
  return {
    scale: viewport.scale,
    offsetX: Math.min(maxX, Math.max(minX, viewport.offsetX)),
    offsetY: Math.min(maxY, Math.max(minY, viewport.offsetY)),
  };
}

export function fitViewport(
  width: number,
  height: number,
  canvasWidth: number,
  canvasHeight: number,
  padding = 24,
  minScale = 0,
): Viewport {
  const usableWidth = Math.max(1, canvasWidth - padding * 2);
  const usableHeight = Math.max(1, canvasHeight - padding * 2);
  // A piece too long to fit at bead size opens at bead size instead of shrinking to squares: the
  // whole chart is one pinch away, and the piece itself is what the maker is looking at.
  const scale = clampScale(
    Math.max(
      Math.min(usableWidth / Math.max(1, width), usableHeight / Math.max(1, height)),
      minScale,
    ),
  );
  return {
    scale,
    offsetX: (canvasWidth - width * scale) / 2,
    offsetY: (canvasHeight - height * scale) / 2,
  };
}

export interface VisibleRange {
  firstCol: number;
  lastCol: number;
  firstRow: number;
  lastRow: number;
}

/** One cell of margin, so a partially visible row still paints its edge. */
export function visibleRange(
  viewport: Viewport,
  width: number,
  height: number,
  canvasWidth: number,
  canvasHeight: number,
): VisibleRange {
  const firstCol = Math.max(0, Math.floor((0 - viewport.offsetX) / viewport.scale) - 1);
  const lastCol = Math.min(
    width - 1,
    Math.ceil((canvasWidth - viewport.offsetX) / viewport.scale) + 1,
  );
  const firstRow = Math.max(0, Math.floor((0 - viewport.offsetY) / viewport.scale) - 1);
  const lastRow = Math.min(
    height - 1,
    Math.ceil((canvasHeight - viewport.offsetY) / viewport.scale) + 1,
  );
  return { firstCol, lastCol, firstRow, lastRow };
}

export function cellAtPoint(
  viewport: Viewport,
  x: number,
  y: number,
  width: number,
  height: number,
): { row: number; col: number } | null {
  const col = Math.floor((x - viewport.offsetX) / viewport.scale);
  const row = Math.floor((y - viewport.offsetY) / viewport.scale);
  if (col < 0 || row < 0 || col >= width || row >= height) return null;
  return { row, col };
}

export function cellToPixels(
  viewport: Viewport,
  col: number,
  row: number,
): { x: number; y: number } {
  return { x: viewport.offsetX + col * viewport.scale, y: viewport.offsetY + row * viewport.scale };
}
