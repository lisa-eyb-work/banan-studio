import type { PatternDocument } from '../core/model/document';
import { EMPTY } from '../core/model/cells';
import { craftOf } from '../core/model/document';
import { needsOutline } from '../core/model/palette';
import { isStaggered } from '../core/geometry/staggered';
import { visibleRange, type Viewport } from './viewport';

export interface RendererTheme {
  canvas: string;
  grid: string;
  ink: string;
  muted: string;
  selection: string;
  background: string;
}

export interface OverlayState {
  pointer: { row: number; col: number } | null;
  selection: { firstRow: number; lastRow: number; firstCol: number; lastCol: number } | null;
  showGrid: boolean;
}

/**
 * Two canvases: cells on one, everything that changes on pointer move on the other.
 *
 * Cells are painted row by row in runs of identical colour, straight from the typed array,
 * which cuts draw calls by 5-20x on a real pattern. The transform is applied by arithmetic,
 * never by `ctx.scale`, so a 1 px separator stays 1 px at any zoom and the pixels stay
 * deterministic for visual regression.
 */
export class PatternRenderer {
  private readonly grid: CanvasRenderingContext2D;
  private readonly overlay: CanvasRenderingContext2D;
  private doc: PatternDocument | null = null;
  private viewport: Viewport = { scale: 16, offsetX: 0, offsetY: 0 };
  private theme: RendererTheme;
  private width = 0;
  private height = 0;
  private dpr = 1;

  constructor(
    private readonly gridCanvas: HTMLCanvasElement,
    private readonly overlayCanvas: HTMLCanvasElement,
    theme: RendererTheme,
  ) {
    const gridContext = gridCanvas.getContext('2d');
    const overlayContext = overlayCanvas.getContext('2d');
    if (!gridContext || !overlayContext) throw new Error('canvas 2d context unavailable');
    this.grid = gridContext;
    this.overlay = overlayContext;
    this.theme = theme;
  }

  setTheme(theme: RendererTheme): void {
    this.theme = theme;
    this.draw();
  }

  resize(cssWidth: number, cssHeight: number, dpr: number): void {
    this.width = cssWidth;
    this.height = cssHeight;
    this.dpr = dpr;
    for (const canvas of [this.gridCanvas, this.overlayCanvas]) {
      canvas.width = Math.max(1, Math.round(cssWidth * dpr));
      canvas.height = Math.max(1, Math.round(cssHeight * dpr));
      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;
    }
    this.draw();
  }

  setDocument(doc: PatternDocument, draw = true): void {
    this.doc = doc;
    if (draw) this.draw();
  }

  setViewport(viewport: Viewport, draw = true): void {
    this.viewport = viewport;
    if (draw) this.draw();
  }

  getViewport(): Viewport {
    return this.viewport;
  }

  getSize(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  draw(overlayState?: OverlayState): void {
    const ctx = this.grid;
    // Clear the whole backing store in device pixels, not the CSS box: if the element grew or the
    // ratio changed between two frames, a smaller clear leaves the old picture showing below the
    // new one, which on a phone looks like a second, smeared copy of the piece.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.gridCanvas.width, this.gridCanvas.height);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = this.theme.background;
    ctx.fillRect(0, 0, this.width, this.height);
    if (!this.doc) return;
    const doc = this.doc;
    const { scale, offsetX, offsetY } = this.viewport;
    const range = visibleRange(this.viewport, doc.width, doc.height, this.width, this.height);

    // The piece itself, so the edge of the pattern reads as a sheet of paper.
    ctx.fillStyle = this.theme.canvas;
    const sheetWidth = doc.width * scale + (isStaggered(doc.stitch) ? scale / 2 : 0);
    ctx.fillRect(offsetX, offsetY, sheetWidth, doc.height * scale);

    const separators = scale >= 6;
    // Knots read as tied knots, not pixels: a disc per cell with a rim, drawn only when the
    // zoom makes the shape legible (below that a knot is smaller than a pixel).
    if (craftOf(doc) === 'knots' && scale >= 6) {
      for (let row = range.firstRow; row <= range.lastRow; row += 1) {
        for (let col = range.firstCol; col <= range.lastCol; col += 1) {
          const value = doc.cells[row * doc.width + col];
          if (value === EMPTY) continue;
          const entry = doc.palette[value];
          if (!entry) continue;
          const cx = offsetX + col * scale + scale / 2;
          const cy = offsetY + row * scale + scale / 2;
          ctx.beginPath();
          ctx.arc(cx, cy, scale * 0.44, 0, Math.PI * 2);
          ctx.fillStyle = entry.hex;
          ctx.fill();
          ctx.lineWidth = Math.max(1, scale * 0.06);
          ctx.strokeStyle = 'rgba(46, 42, 38, 0.18)';
          ctx.stroke();
          if (scale >= 10) {
            ctx.beginPath();
            ctx.arc(cx - scale * 0.12, cy - scale * 0.12, scale * 0.16, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
            ctx.fill();
          }
        }
      }
      if (overlayState) this.drawOverlay(overlayState, range);
      return;
    }
    // Peyote and brick sit on a staggered lattice: every odd row is half a bead to the right.
    // Drawing them on the square grid would show a chart the hands cannot follow.
    if (isStaggered(doc.stitch)) {
      const half = scale / 2;
      for (let row = range.firstRow; row <= range.lastRow; row += 1) {
        const shift = (doc.rowOffsets[row] ?? row % 2) * half;
        const y = offsetY + row * scale;
        for (let col = range.firstCol; col <= range.lastCol; col += 1) {
          const value = doc.cells[row * doc.width + col];
          if (value === EMPTY) continue;
          const entry = doc.palette[value];
          if (!entry) continue;
          const x = offsetX + col * scale + shift;
          ctx.fillStyle = entry.hex;
          if (scale >= 8) {
            const cx = x + scale / 2;
            const cy = y + scale / 2;
            ctx.beginPath();
            ctx.arc(cx, cy, scale * 0.46, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = Math.max(1, scale * 0.05);
            ctx.strokeStyle = 'rgba(46, 42, 38, 0.16)';
            ctx.stroke();
          } else if (separators) {
            ctx.fillRect(x + 0.5, y + 0.5, scale - 1, scale - 1);
          } else {
            ctx.fillRect(x, y, scale + 0.5, scale + 0.5);
          }
        }
      }
      if (overlayState) this.drawOverlay(overlayState, range);
      return;
    }
    for (let row = range.firstRow; row <= range.lastRow; row += 1) {
      const y = offsetY + row * scale;
      let col = range.firstCol;
      while (col <= range.lastCol) {
        const value = doc.cells[row * doc.width + col];
        let run = 1;
        while (col + run <= range.lastCol && doc.cells[row * doc.width + col + run] === value)
          run += 1;
        if (value !== EMPTY) {
          const entry = doc.palette[value];
          if (entry) {
            const x = offsetX + col * scale;
            const w = run * scale;
            ctx.fillStyle = entry.hex;
            if (separators) {
              ctx.fillRect(x + 0.5, y + 0.5, w - 1, scale - 1);
            } else {
              ctx.fillRect(x, y, w + 0.5, scale + 0.5);
            }
            if (separators && needsOutline(entry.hex)) {
              ctx.strokeStyle = 'rgba(46, 42, 38, 0.35)';
              ctx.lineWidth = 1;
              ctx.strokeRect(x + 0.5, y + 0.5, w - 1, scale - 1);
            }
          }
        }
        col += run;
      }
    }

    if (overlayState) this.drawOverlay(overlayState, range);
  }

  private drawOverlay(state: OverlayState, range: ReturnType<typeof visibleRange>): void {
    const ctx = this.overlay;
    const doc = this.doc;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    if (!doc) return;
    const { scale, offsetX, offsetY } = this.viewport;
    const pieceWidth = doc.width * scale;
    const pieceHeight = doc.height * scale;

    if (state.showGrid && scale >= 6) {
      ctx.strokeStyle = this.theme.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (isStaggered(doc.stitch)) {
        // A staggered piece has no straight vertical columns: each row is half a bead to the side
        // of the one above it. The guides follow the beads row by row, so no line cuts through a
        // bead and the maker still sees how many beads each row holds.
        const half = scale / 2;
        const sheetWidth = doc.width * scale + half;
        for (let row = range.firstRow; row <= range.lastRow; row += 1) {
          const shift = (doc.rowOffsets[row] ?? row % 2) * half;
          const y = offsetY + row * scale;
          for (let col = range.firstCol; col <= range.lastCol + 1; col += 1) {
            const x = Math.round(offsetX + col * scale + shift) + 0.5;
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + scale);
          }
        }
        for (let row = range.firstRow; row <= range.lastRow + 1; row += 1) {
          const y = Math.round(offsetY + row * scale) + 0.5;
          ctx.moveTo(offsetX, y);
          ctx.lineTo(offsetX + sheetWidth, y);
        }
      } else {
        for (let col = range.firstCol; col <= range.lastCol + 1; col += 1) {
          const x = Math.round(offsetX + col * scale) + 0.5;
          ctx.moveTo(x, offsetY);
          ctx.lineTo(x, offsetY + pieceHeight);
        }
        for (let row = range.firstRow; row <= range.lastRow + 1; row += 1) {
          const y = Math.round(offsetY + row * scale) + 0.5;
          ctx.moveTo(offsetX, y);
          ctx.lineTo(offsetX + pieceWidth, y);
        }
      }
      ctx.stroke();
    }

    if (scale >= 14) {
      ctx.fillStyle = this.theme.muted;
      ctx.font = `500 ${Math.min(13, Math.max(9, scale * 0.34))}px "Cairo", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      for (let col = range.firstCol; col <= range.lastCol; col += 1) {
        if ((col + 1) % 5 !== 0) continue;
        ctx.fillText(String(col + 1), offsetX + col * scale + scale / 2, offsetY - 4);
      }
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let row = range.firstRow; row <= range.lastRow; row += 1) {
        if ((row + 1) % 5 !== 0) continue;
        ctx.fillText(String(row + 1), offsetX - 6, offsetY + row * scale + scale / 2);
      }
    }

    if (state.selection) {
      const { firstRow, lastRow, firstCol, lastCol } = state.selection;
      ctx.strokeStyle = this.theme.selection;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(
        offsetX + firstCol * scale,
        offsetY + firstRow * scale,
        (lastCol - firstCol + 1) * scale,
        (lastRow - firstRow + 1) * scale,
      );
      ctx.setLineDash([]);
    }

    if (state.pointer) {
      ctx.strokeStyle = this.theme.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(
        offsetX + state.pointer.col * scale,
        offsetY + state.pointer.row * scale,
        scale,
        scale,
      );
    }
  }
}
