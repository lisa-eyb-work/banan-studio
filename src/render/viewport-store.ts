import { zoomAt, type Viewport } from './viewport';

/** The viewport is shared by the canvas and the zoom controls, so it lives in one place. */
let current: Viewport = { scale: 16, offsetX: 0, offsetY: 0 };
const listeners = new Set<() => void>();

export function getViewport(): Viewport {
  return current;
}

export function setViewport(next: Viewport): void {
  current = next;
  for (const listener of listeners) listener();
}

export function zoomBy(factor: number, px: number, py: number): void {
  setViewport(zoomAt(current, factor, px, py));
}

export function subscribeViewport(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
