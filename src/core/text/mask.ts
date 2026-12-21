/**
 * Coverage masks: the bridge between a rasterised glyph image and the bead grid.
 *
 * Everything here is pure and allocation-explicit so it can be unit-tested in Node and
 * reused by the worker, the guard and the demo generator.
 */
export interface CoverageGrid {
  width: number;
  height: number;
  /** 0-255 coverage per cell, row-major. */
  data: Uint8Array;
}

export interface BinaryMask {
  width: number;
  height: number;
  /** 1 = bead, 0 = empty, row-major. */
  data: Uint8Array;
}

/**
 * Average the alpha channel over each `pxPerBead` square. Averaging, not sampling, is what
 * keeps a thin stroke visible at small bead counts.
 */
export function coverageFromAlpha(
  alpha: Uint8ClampedArray | Uint8Array,
  pixelWidth: number,
  pixelHeight: number,
  cellsWide: number,
  cellsHigh: number,
): CoverageGrid {
  const data = new Uint8Array(cellsWide * cellsHigh);
  const stepX = pixelWidth / cellsWide;
  const stepY = pixelHeight / cellsHigh;
  for (let row = 0; row < cellsHigh; row += 1) {
    const y0 = Math.floor(row * stepY);
    const y1 = Math.min(pixelHeight, Math.max(y0 + 1, Math.floor((row + 1) * stepY)));
    for (let col = 0; col < cellsWide; col += 1) {
      const x0 = Math.floor(col * stepX);
      const x1 = Math.min(pixelWidth, Math.max(x0 + 1, Math.floor((col + 1) * stepX)));
      let sum = 0;
      let count = 0;
      for (let y = y0; y < y1; y += 1) {
        const base = y * pixelWidth;
        for (let x = x0; x < x1; x += 1) {
          sum += alpha[base + x];
          count += 1;
        }
      }
      data[row * cellsWide + col] = count === 0 ? 0 : Math.round(sum / count);
    }
  }
  return { width: cellsWide, height: cellsHigh, data };
}

export function thresholdMask(grid: CoverageGrid, threshold: number): BinaryMask {
  const cut = Math.round(Math.max(0, Math.min(1, threshold)) * 255);
  const data = new Uint8Array(grid.data.length);
  for (let i = 0; i < grid.data.length; i += 1) data[i] = grid.data[i] >= cut ? 1 : 0;
  return { width: grid.width, height: grid.height, data };
}

/** 8-neighbour dilation: the one-cell outline (R-TXT-6). */
export function dilate(mask: BinaryMask): BinaryMask {
  const { width, height, data } = mask;
  const out = new Uint8Array(data.length);
  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      let hit = 0;
      for (let dy = -1; dy <= 1 && hit === 0; dy += 1) {
        for (let dx = -1; dx <= 1 && hit === 0; dx += 1) {
          const y = row + dy;
          const x = col + dx;
          if (y < 0 || x < 0 || y >= height || x >= width) continue;
          if (data[y * width + x] === 1) hit = 1;
        }
      }
      out[row * width + col] = hit;
    }
  }
  return { width, height, data: out };
}

/** Removes cells with no neighbour at all: the specks that read as noise, not as letter. */
export function removeIsolated(mask: BinaryMask): BinaryMask {
  const { width, height, data } = mask;
  const out = new Uint8Array(data.length);
  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      const index = row * width + col;
      if (data[index] !== 1) continue;
      let neighbours = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          const y = row + dy;
          const x = col + dx;
          if (y < 0 || x < 0 || y >= height || x >= width) continue;
          if (data[y * width + x] === 1) neighbours += 1;
        }
      }
      out[index] = neighbours === 0 ? 0 : 1;
    }
  }
  return { width, height, data: out };
}

/** Averages a coverage grid down by an integer factor; used for the 4x guard reference. */
export function downsample(grid: CoverageGrid, factor: number): CoverageGrid {
  const width = Math.max(1, Math.floor(grid.width / factor));
  const height = Math.max(1, Math.floor(grid.height / factor));
  const data = new Uint8Array(width * height);
  for (let row = 0; row < height; row += 1) {
    for (let col = 0; col < width; col += 1) {
      let sum = 0;
      for (let dy = 0; dy < factor; dy += 1) {
        const y = row * factor + dy;
        if (y >= grid.height) break;
        for (let dx = 0; dx < factor; dx += 1) {
          const x = col * factor + dx;
          if (x >= grid.width) break;
          sum += grid.data[y * grid.width + x];
        }
      }
      data[row * width + col] = Math.round(sum / (factor * factor));
    }
  }
  return { width, height, data };
}

export function countOn(mask: BinaryMask): number {
  let n = 0;
  for (let i = 0; i < mask.data.length; i += 1) if (mask.data[i] === 1) n += 1;
  return n;
}

/** Intersection over union of two masks on the same lattice (PRD §12.5 step 3). */
export function jaccard(a: BinaryMask, b: BinaryMask): number {
  const length = Math.min(a.data.length, b.data.length);
  let intersection = 0;
  let union = 0;
  for (let i = 0; i < length; i += 1) {
    const left = a.data[i] === 1;
    const right = b.data[i] === 1;
    if (left && right) intersection += 1;
    if (left || right) union += 1;
  }
  return union === 0 ? 1 : intersection / union;
}

export interface Component {
  size: number;
  cells: number[];
}

/** 8-connected components, so a detached diacritic counts as its own component. */
export function connectedComponents(mask: BinaryMask): Component[] {
  const { width, height, data } = mask;
  const seen = new Uint8Array(data.length);
  const components: Component[] = [];
  for (let start = 0; start < data.length; start += 1) {
    if (data[start] !== 1 || seen[start] === 1) continue;
    const stack = [start];
    seen[start] = 1;
    const cells: number[] = [];
    while (stack.length > 0) {
      const index = stack.pop() as number;
      cells.push(index);
      const row = Math.floor(index / width);
      const col = index % width;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          const y = row + dy;
          const x = col + dx;
          if (y < 0 || x < 0 || y >= height || x >= width) continue;
          const neighbour = y * width + x;
          if (data[neighbour] === 1 && seen[neighbour] === 0) {
            seen[neighbour] = 1;
            stack.push(neighbour);
          }
        }
      }
    }
    components.push({ size: cells.length, cells });
  }
  return components;
}

/**
 * Cells that form a component too small to be a stroke and that the reference mask does not
 * have either: the guard subtracts these from the score (PRD §12.5 step 4).
 */
export function noiseRatio(mask: BinaryMask, reference: BinaryMask, minComponent = 3): number {
  const on = countOn(mask);
  if (on === 0) return 0;
  let noise = 0;
  for (const component of connectedComponents(mask)) {
    if (component.size >= minComponent) continue;
    const absent = component.cells.every((index) => reference.data[index] !== 1);
    if (absent) noise += component.size;
  }
  return noise / on;
}
