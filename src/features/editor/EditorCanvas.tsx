import type { ReactElement } from 'react';
import { useCallback, useEffect, useRef } from 'react';
import { isStaggered } from '../../core/geometry/staggered';
import type { StitchId } from '../../core/model/document';
import { EMPTY } from '../../core/model/cells';
import { CellPatchBuilder } from '../../core/commands/cell-commands';
import { documentStore } from '../../app/document';
import { useDocumentVersion } from '../../app/useDocument';
import { useUi } from '../../app/store';
import { PatternRenderer, type RendererTheme } from '../../render/renderer';
import { hitTest, cellsBetween } from '../../render/hit-test';
import {
  BEAD_SCALE,
  BEAD_SCALE_STAGGERED,
  clampOffsets,
  fitViewport,
  pinchViewport,
  shiftForResize,
  zoomAt,
  type Viewport,
} from '../../render/viewport';
import { getViewport, setViewport, subscribeViewport } from '../../render/viewport-store';

/** The zoom a bead needs before it can be drawn as a bead rather than a cell. */
function beadScale(doc: { stitch: StitchId }): number {
  return isStaggered(doc.stitch) ? BEAD_SCALE_STAGGERED : BEAD_SCALE;
}

const THEME: RendererTheme = {
  canvas: '#ffffff',
  grid: '#ece5d6',
  ink: '#2e2a26',
  muted: '#6b6357',
  selection: '#1f9699',
  background: '#f4eee0',
};

/** Fill guard: a full-canvas flood on a huge pattern is a mistake, not an intention (R-TOOL-4). */
const FLOOD_LIMIT = 400_000;

export function EditorCanvas(): ReactElement {
  const gridRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<PatternRenderer | null>(null);
  const viewportRef = useRef<Viewport>(getViewport());
  const paintingRef = useRef<{
    builder: CellPatchBuilder;
    last: { row: number; col: number };
  } | null>(null);
  const panRef = useRef<{ x: number; y: number; offsetX: number; offsetY: number } | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<{
    distance: number;
    start: Viewport;
    centerX: number;
    centerY: number;
  } | null>(null);
  /** Once the user zooms or pans, a resize must not yank the view back. */
  const viewAdjustedRef = useRef(false);
  /** The document the view was fitted to; a new project always starts fitted. */
  const fittedDocRef = useRef(documentStore.doc);
  const refitRef = useRef<(() => void) | null>(null);
  const version = useDocumentVersion();
  const tool = useUi((state) => state.tool);
  const activeColor = useUi((state) => state.activeColor);
  const showGrid = useUi((state) => state.showGrid);
  const setStatus = useUi((state) => state.setStatus);
  const setActiveColor = useUi((state) => state.setActiveColor);
  const setTool = useUi((state) => state.setTool);

  // One paint per frame, never one per touch event. A finger drag fires move events faster than
  // the canvas can be painted, and painting synchronously inside the handler meant several full
  // repaints per frame: on a phone that tears the canvas, and the piece appears to smear.
  const frameRef = useRef(0);
  const repaint = useCallback(() => {
    if (frameRef.current !== 0) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0;
      const renderer = rendererRef.current;
      if (!renderer) return;
      renderer.setDocument(documentStore.doc, false);
      renderer.setViewport(viewportRef.current, false);
      renderer.draw({
        pointer: useUi.getState().status
          ? { row: useUi.getState().status!.row, col: useUi.getState().status!.col }
          : null,
        selection: null,
        showGrid: useUi.getState().showGrid,
      });
    });
  }, []);

  useEffect(() => {
    const grid = gridRef.current;
    const overlay = overlayRef.current;
    if (!grid || !overlay) return;
    const renderer = new PatternRenderer(grid, overlay, THEME);
    rendererRef.current = renderer;
    const host = grid.parentElement as HTMLElement;
    let lastSize = { width: 0, height: 0 };
    const applySize = (): void => {
      const rect = host.getBoundingClientRect();
      renderer.resize(rect.width, rect.height, window.devicePixelRatio || 1);
      const doc = documentStore.doc;
      if (!viewAdjustedRef.current) {
        viewportRef.current = fitViewport(
          doc.width,
          doc.height,
          rect.width,
          rect.height,
          20,
          beadScale(doc),
        );
        setViewport(viewportRef.current);
      } else if (lastSize.width > 0) {
        // The canvas changed size under a view the maker set: keep the same point of the pattern
        // in the middle instead of leaving it where the old canvas put it.
        const shifted = shiftForResize(
          viewportRef.current,
          rect.width - lastSize.width,
          rect.height - lastSize.height,
        );
        viewportRef.current = clampOffsets(shifted, doc.width, doc.height, rect.width, rect.height);
        setViewport(viewportRef.current);
      }
      lastSize = { width: rect.width, height: rect.height };
      repaint();
    };
    refitRef.current = (): void => {
      const rect = host.getBoundingClientRect();
      const doc = documentStore.doc;
      viewportRef.current = fitViewport(
        doc.width,
        doc.height,
        rect.width,
        rect.height,
        20,
        beadScale(doc),
      );
      setViewport(viewportRef.current);
      viewAdjustedRef.current = false;
      repaint();
    };
    applySize();
    const observer = new ResizeObserver(applySize);
    observer.observe(host);
    const unsubscribe = subscribeViewport(() => {
      viewportRef.current = getViewport();
      repaint();
    });
    return () => {
      observer.disconnect();
      unsubscribe();
      if (frameRef.current !== 0) cancelAnimationFrame(frameRef.current);
    };
  }, [repaint]);

  useEffect(() => {
    // Opening a product or importing a file replaces the document: the old zoom means nothing
    // for a new size, so the view fits the piece the maker just opened.
    if (fittedDocRef.current !== documentStore.doc) {
      fittedDocRef.current = documentStore.doc;
      refitRef.current?.();
      return;
    }
    repaint();
  }, [version, showGrid, repaint]);

  const paintAt = (row: number, col: number): void => {
    const doc = documentStore.doc;
    const painting = paintingRef.current;
    if (!painting) return;
    const value = tool === 'eraser' ? EMPTY : activeColor;
    for (const cell of cellsBetween(painting.last, { row, col })) {
      if (cell.row < 0 || cell.col < 0 || cell.row >= doc.height || cell.col >= doc.width) continue;
      painting.builder.set(doc.cells, cell.row * doc.width + cell.col, value);
    }
    painting.last = { row, col };
    const patch = painting.builder.build(tool === 'eraser' ? 'erase' : 'draw');
    // Live paint: apply the patch now, commit the same command to history on pointer-up.
    patch.apply(doc);
    repaint();
  };

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>): void => {
    const canvas = event.currentTarget;
    canvas.setPointerCapture(event.pointerId);
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    pointersRef.current.set(event.pointerId, { x, y });
    if (pointersRef.current.size === 2) {
      const [a, b] = Array.from(pointersRef.current.values());
      pinchRef.current = {
        distance: Math.hypot(a.x - b.x, a.y - b.y),
        start: { ...viewportRef.current },
        centerX: (a.x + b.x) / 2,
        centerY: (a.y + b.y) / 2,
      };
      // A pinch begins: undo whatever the first finger painted before the second arrived, so a
      // two-finger gesture never leaves stray knots and never leaves unpushed cells behind.
      const stray = paintingRef.current;
      paintingRef.current = null;
      if (stray && stray.builder.size > 0) {
        stray.builder.build('pinch').invert(documentStore.doc);
        documentStore.touch();
      }
      return;
    }
    if (event.button === 1 || event.button === 2 || tool === 'pan' || event.shiftKey) {
      panRef.current = {
        x,
        y,
        offsetX: viewportRef.current.offsetX,
        offsetY: viewportRef.current.offsetY,
      };
      return;
    }
    const hit = hitTest(
      viewportRef.current,
      x,
      y,
      documentStore.doc.width,
      documentStore.doc.height,
    );
    if (!hit) return;
    if (tool === 'eyedropper') {
      const value = documentStore.doc.cells[hit.index];
      if (value !== EMPTY) setActiveColor(value);
      setTool('pencil');
      return;
    }
    if (tool === 'fill') {
      floodFill(hit.row, hit.col, activeColor);
      return;
    }
    paintingRef.current = { builder: new CellPatchBuilder(), last: { row: hit.row, col: hit.col } };
    paintAt(hit.row, hit.col);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (pointersRef.current.has(event.pointerId))
      pointersRef.current.set(event.pointerId, { x, y });
    if (pinchRef.current && pointersRef.current.size === 2) {
      const [a, b] = Array.from(pointersRef.current.values());
      const pinch = pinchRef.current;
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const factor = distance / Math.max(1, pinch.distance);
      // Anchor on the live midpoint and always from the gesture's start, so the knot under the
      // fingers stays under the fingers.
      const centerX = (a.x + b.x) / 2;
      const centerY = (a.y + b.y) / 2;
      const host = gridRef.current?.parentElement;
      const rect = host?.getBoundingClientRect();
      viewAdjustedRef.current = true;
      const next = pinchViewport(pinch.start, factor, centerX, centerY);
      viewportRef.current = rect
        ? clampOffsets(
            next,
            documentStore.doc.width,
            documentStore.doc.height,
            rect.width,
            rect.height,
          )
        : next;
      setViewport(viewportRef.current);
      repaint();
      return;
    }
    if (panRef.current) {
      viewAdjustedRef.current = true;
      const rect = gridRef.current?.parentElement?.getBoundingClientRect();
      const next: Viewport = {
        ...viewportRef.current,
        offsetX: panRef.current.offsetX + (x - panRef.current.x),
        offsetY: panRef.current.offsetY + (y - panRef.current.y),
      };
      viewportRef.current = rect
        ? clampOffsets(
            next,
            documentStore.doc.width,
            documentStore.doc.height,
            rect.width,
            rect.height,
          )
        : next;
      setViewport(viewportRef.current);
      repaint();
      return;
    }
    const hit = hitTest(
      viewportRef.current,
      x,
      y,
      documentStore.doc.width,
      documentStore.doc.height,
    );
    setStatus(hit ? { row: hit.row, col: hit.col, index: hit.index } : null);
    if (paintingRef.current && hit) paintAt(hit.row, hit.col);
    else repaint();
  };

  const endPointer = (event: React.PointerEvent<HTMLCanvasElement>): void => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    panRef.current = null;
    const painting = paintingRef.current;
    paintingRef.current = null;
    if (painting) {
      const command = painting.builder.build(tool === 'eraser' ? 'erase' : 'draw');
      if (!command.isEmpty) {
        // The cells are already painted; commit the command without applying it twice.
        documentStore.history.push(command);
        documentStore.touch();
      }
    }
  };

  const floodFill = (row: number, col: number, value: number): void => {
    const doc = documentStore.doc;
    const target = doc.cells[row * doc.width + col];
    if (target === value) return;
    const builder = new CellPatchBuilder();
    const stack: number[] = [row * doc.width + col];
    const seen = new Uint8Array(doc.cells.length);
    let visited = 0;
    while (stack.length > 0) {
      const index = stack.pop() as number;
      if (seen[index] === 1) continue;
      seen[index] = 1;
      if (doc.cells[index] !== target) continue;
      visited += 1;
      if (visited > FLOOD_LIMIT) return;
      builder.set(doc.cells, index, value);
      const r = Math.floor(index / doc.width);
      const c = index % doc.width;
      if (r > 0) stack.push(index - doc.width);
      if (r < doc.height - 1) stack.push(index + doc.width);
      if (c > 0) stack.push(index - 1);
      if (c < doc.width - 1) stack.push(index + 1);
    }
    const command = builder.build('fill');
    if (!command.isEmpty) documentStore.apply(command);
  };

  const onWheel = (event: React.WheelEvent<HTMLCanvasElement>): void => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    viewAdjustedRef.current = true;
    const next = zoomAt(
      viewportRef.current,
      event.deltaY < 0 ? 1.1 : 1 / 1.1,
      event.clientX - rect.left,
      event.clientY - rect.top,
    );
    viewportRef.current = clampOffsets(
      next,
      documentStore.doc.width,
      documentStore.doc.height,
      rect.width,
      rect.height,
    );
    setViewport(viewportRef.current);
    repaint();
  };

  return (
    <div className="canvas-host">
      <canvas ref={gridRef} className="canvas-layer" />
      <canvas
        ref={overlayRef}
        className="canvas-layer canvas-layer--overlay"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onWheel={onWheel}
        onContextMenu={(event) => event.preventDefault()}
        aria-label="شبكة الباترن"
        role="img"
      />
    </div>
  );
}
