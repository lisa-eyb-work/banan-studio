import { EMPTY } from '../core/model/cells';
import type { PatternDocument } from '../core/model/document';

/**
 * The bracelet preview: the pattern wrapped around a cylinder, the way the finished band sits on
 * a wrist. Everything is computed from the document on every paint, so an edit shows up as soon
 * as the store changes; nothing here is a cached image.
 */
export interface CylinderColumn {
  /** Index of the row this strip carries: rows run around the wrist, not up the band. */
  row: number;
  angle: number;
  x: number;
  width: number;
  facing: number;
}

export interface CylinderLayout {
  columns: CylinderColumn[];
  centreX: number;
  top: number;
  bottom: number;
  radius: number;
  /** Height of one knot along the band, i.e. across the wrist. */
  knotHeight: number;
}

export interface CylinderOptions {
  width: number;
  height: number;
  /** How far around the band the view goes, in radians, either side of centre. */
  spread?: number;
  padding?: number;
}

/**
 * A bracelet is a band whose length wraps the wrist: the pattern's rows run around the
 * circumference and its knots stack across the height of the band. So rows are placed by the
 * sine of their angle and squeezed by its cosine, and knots are simply stacked vertically.
 */
export function cylinderLayout(doc: PatternDocument, options: CylinderOptions): CylinderLayout {
  const spread = Math.min(options.spread ?? 1.2, Math.PI * 0.49);
  const padding = options.padding ?? 16;
  const usableWidth = Math.max(60, options.width - padding * 2);
  const usableHeight = Math.max(60, options.height - padding * 2);
  const rows = Math.max(1, doc.height);
  const knotsTall = Math.max(1, doc.width);

  // Knots are square on the wrist, so the band's proportions are fixed by the pattern. Pick the
  // largest knot that fits both the band height and the visible arc, then derive the cylinder.
  const knotByHeight = usableHeight / knotsTall;
  const knotByWidth = (usableWidth * Math.PI) / (rows * Math.sin(spread));
  const knotHeight = Math.max(1, Math.min(knotByHeight, knotByWidth));
  const radius = (rows * knotHeight) / (Math.PI * 2);
  const centreX = options.width / 2;
  const step = (spread * 2) / rows;

  const columns: CylinderColumn[] = [];
  for (let row = 0; row < doc.height; row += 1) {
    const angle = -spread + step * (row + 0.5);
    const facing = Math.cos(angle);
    columns.push({
      row,
      angle,
      x: centreX + radius * Math.sin(angle),
      width: Math.max(1, radius * step * facing),
      facing,
    });
  }

  const bandTop = (options.height - knotHeight * knotsTall) / 2;
  return {
    columns,
    centreX,
    top: bandTop,
    bottom: bandTop + knotHeight * knotsTall,
    radius,
    knotHeight,
  };
}

/** A flat strip: rows across, knots down, no shading. */
export function flatLayout(doc: PatternDocument, options: CylinderOptions): CylinderLayout {
  const padding = options.padding ?? 16;
  const usableWidth = Math.max(60, options.width - padding * 2);
  const usableHeight = Math.max(60, options.height - padding * 2);
  const knotHeight = Math.max(
    1,
    Math.min(usableWidth / Math.max(1, doc.height), usableHeight / Math.max(1, doc.width)),
  );
  const columnWidth = knotHeight;
  const columns: CylinderColumn[] = [];
  for (let row = 0; row < doc.height; row += 1) {
    columns.push({
      row,
      angle: 0,
      x: (options.width - stripWidthFor(doc, columnWidth)) / 2 + columnWidth * (row + 0.5),
      width: columnWidth,
      facing: 1,
    });
  }
  const stripWidth = columnWidth * Math.max(1, doc.height);
  const stripHeight = knotHeight * Math.max(1, doc.width);
  return {
    columns,
    centreX: options.width / 2,
    top: (options.height - stripHeight) / 2,
    bottom: (options.height - stripHeight) / 2 + stripHeight,
    radius: stripWidth / 2,
    knotHeight,
  };
}

export interface BraceletPaintOptions extends CylinderOptions {
  /** Flat strip instead of a wrapped band. */
  flat?: boolean;
  background: string;
  rowLines?: boolean;
  rowLineColour?: string;
  /** Draw the two rims that make the band read as a cylinder. */
  rims?: boolean;
}

function stripWidthFor(doc: PatternDocument, columnWidth: number): number {
  return columnWidth * Math.max(1, doc.height);
}

export function paintBracelet(
  ctx: CanvasRenderingContext2D,
  doc: PatternDocument,
  options: BraceletPaintOptions,
): CylinderLayout {
  const layout = options.flat ? flatLayout(doc, options) : cylinderLayout(doc, options);
  ctx.clearRect(0, 0, options.width, options.height);
  ctx.fillStyle = options.background;
  ctx.fillRect(0, 0, options.width, options.height);

  // Back to front: the silhouette edges sit behind the middle of the band.
  const ordered = [...layout.columns].sort((a, b) => a.facing - b.facing);

  for (const column of ordered) {
    const x = column.x - column.width / 2;
    for (let col = 0; col < doc.width; col += 1) {
      const value = doc.cells[column.row * doc.width + col];
      if (value === EMPTY) continue;
      const entry = doc.palette[value];
      if (!entry) continue;
      const y = layout.top + col * layout.knotHeight;
      ctx.globalAlpha = 0.6 + 0.4 * column.facing;
      ctx.fillStyle = entry.hex;
      ctx.fillRect(x, y, column.width + 0.6, layout.knotHeight + 0.6);
    }
  }
  ctx.globalAlpha = 1;

  if (!options.flat) {
    const shade = ctx.createLinearGradient(
      layout.centreX - layout.radius,
      0,
      layout.centreX + layout.radius,
      0,
    );
    shade.addColorStop(0, 'rgba(46, 42, 38, 0.36)');
    shade.addColorStop(0.3, 'rgba(46, 42, 38, 0.02)');
    shade.addColorStop(0.7, 'rgba(46, 42, 38, 0.02)');
    shade.addColorStop(1, 'rgba(46, 42, 38, 0.36)');
    ctx.fillStyle = shade;
    // Shade only the band itself: a full-width rect leaves grey bars beside the silhouette.
    const left = Math.min(...layout.columns.map((column) => column.x - column.width / 2));
    const right = Math.max(...layout.columns.map((column) => column.x + column.width / 2));
    ctx.fillRect(left, layout.top, right - left, layout.bottom - layout.top);
  }

  if (options.rims !== false) {
    // The band's own edges decide the rim: an ellipse wider than the band reads as a loose line.
    const halfWidth = Math.max(
      ...layout.columns.map((column) => Math.abs(column.x - layout.centreX) + column.width / 2),
    );
    const rimRy = Math.max(3, halfWidth * 0.14);
    for (const y of [layout.top, layout.bottom]) {
      // A filled edge, not two loose arcs: the band's rim reads as one rolled ellipse.
      const edge = ctx.createLinearGradient(0, y - rimRy, 0, y + rimRy);
      edge.addColorStop(0, 'rgba(46, 42, 38, 0.22)');
      edge.addColorStop(0.5, 'rgba(46, 42, 38, 0.10)');
      edge.addColorStop(1, 'rgba(46, 42, 38, 0.02)');
      ctx.beginPath();
      ctx.ellipse(layout.centreX, y, halfWidth, rimRy, 0, 0, Math.PI * 2);
      ctx.fillStyle = edge;
      ctx.fill();
      ctx.strokeStyle = 'rgba(46, 42, 38, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  return layout;
}
