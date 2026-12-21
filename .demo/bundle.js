// src/core/text/mask.ts
function coverageFromAlpha(alpha, pixelWidth, pixelHeight, cellsWide, cellsHigh) {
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
function thresholdMask(grid, threshold) {
  const cut = Math.round(Math.max(0, Math.min(1, threshold)) * 255);
  const data = new Uint8Array(grid.data.length);
  for (let i = 0; i < grid.data.length; i += 1) data[i] = grid.data[i] >= cut ? 1 : 0;
  return { width: grid.width, height: grid.height, data };
}

// src/core/text/normalize.ts
var TATWEEL = "\u0640";
var DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;
var MAX_LINES = 3;
function normaliseText(input, options = {}) {
  const maxLines = options.maxLines ?? MAX_LINES;
  let text = input.normalize("NFC");
  const hadDiacritics = DIACRITICS.test(text);
  DIACRITICS.lastIndex = 0;
  const hadTatweel = text.includes(TATWEEL);
  if (options.stripDiacritics) text = text.replace(DIACRITICS, "");
  if (options.stripTatweel) text = text.split(TATWEEL).join("");
  text = text.replace(/[ \t\u00a0]+/g, " ").replace(/\r\n?/g, "\n");
  const allLines = text.split("\n").map((line) => line.trim());
  const kept = allLines.slice(0, maxLines);
  return {
    text: kept.join("\n"),
    lines: kept,
    hadDiacritics,
    hadTatweel,
    truncatedLines: allLines.length > maxLines,
    empty: kept.every((line) => line.length === 0)
  };
}

// src/core/text/raster.ts
var MAX_CANVAS_SIDE = 4096;
function makeCanvas(width, height) {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}
function fontString(family, weight, sizePx) {
  return `${weight} ${sizePx}px "${family}", serif`;
}
function rasterizeText(options) {
  const normalised = normaliseText(options.text, { stripDiacritics: false, stripTatweel: false });
  const lines = normalised.lines.length > 0 ? normalised.lines : [""];
  const lineHeightRatio = options.lineHeightRatio ?? 1.55;
  const threshold = options.threshold ?? 0.35;
  const weight = options.weight ?? 700;
  const maxPixels = options.maxPixels ?? MAX_CANVAS_SIDE;
  const measureCanvas = makeCanvas(8, 8);
  const measureCtx = measureCanvas.getContext("2d");
  if (!measureCtx) throw new Error("canvas 2d context unavailable");
  const REF = 100;
  measureCtx.font = fontString(options.family, weight, REF);
  measureCtx.direction = "rtl";
  measureCtx.textAlign = "center";
  measureCtx.textBaseline = "alphabetic";
  let widest = 0;
  let inkShift = 0;
  for (const line of lines) {
    const metrics2 = measureCtx.measureText(line);
    const left = metrics2.actualBoundingBoxLeft || 0;
    const right = metrics2.actualBoundingBoxRight || 0;
    const ink = left + right;
    const width = ink > 0 ? ink : metrics2.width;
    if (width > widest) {
      widest = width;
      inkShift = (left - right) / 2;
    }
  }
  if (widest <= 0) widest = REF;
  let pxPerBead = options.pxPerBead ?? 12;
  const widthPx = options.widthBeads * pxPerBead;
  const padBeads = 1;
  const fitWidth = Math.max(1, (options.widthBeads - padBeads * 2) * pxPerBead * 0.98);
  let fontSizePx = fitWidth / widest * REF;
  const metrics = measureCtx.measureText("\u0628\u0646\u0627\u0646");
  const ascentRatio = (metrics.actualBoundingBoxAscent || REF * 0.8) / REF;
  const descentRatio = (metrics.actualBoundingBoxDescent || REF * 0.25) / REF;
  const blockHeightPx = (ascentRatio + descentRatio) * fontSizePx + (lines.length - 1) * lineHeightRatio * fontSizePx;
  let heightBeads = Math.max(1, Math.ceil(blockHeightPx / pxPerBead) + padBeads * 2);
  let widthPxFinal = Math.round(options.widthBeads * pxPerBead);
  let heightPxFinal = Math.round(heightBeads * pxPerBead);
  let reducedResolution = false;
  while (Math.max(widthPxFinal, heightPxFinal) > maxPixels && pxPerBead > 1) {
    pxPerBead -= 1;
    reducedResolution = true;
    fontSizePx = options.widthBeads * pxPerBead * 0.94 / widest * REF;
    widthPxFinal = Math.round(options.widthBeads * pxPerBead);
    heightPxFinal = Math.round(heightBeads * pxPerBead);
  }
  let canvas = makeCanvas(widthPxFinal, heightPxFinal);
  const paint = (context, size) => {
    context.clearRect(0, 0, widthPxFinal, heightPxFinal);
    context.font = fontString(options.family, weight, size);
    context.direction = "rtl";
    context.textAlign = "center";
    context.textBaseline = "alphabetic";
    context.fillStyle = "#000";
    const lineStep = lineHeightRatio * size;
    const ascent = padBeads * pxPerBead + ascentRatio * size;
    const drawX = widthPxFinal / 2 + inkShift * (size / REF);
    lines.forEach((line, index) => {
      context.fillText(line, drawX, ascent + index * lineStep);
    });
  };
  const readAlpha = (context) => {
    const image = context.getImageData(0, 0, widthPxFinal, heightPxFinal);
    const alpha2 = new Uint8Array(widthPxFinal * heightPxFinal);
    for (let i = 0; i < alpha2.length; i += 1) alpha2[i] = image.data[i * 4 + 3];
    return alpha2;
  };
  const touchesEdge = (alpha2) => {
    for (let x = 0; x < widthPxFinal; x += 1) {
      if (alpha2[x] > 8 || alpha2[(heightPxFinal - 1) * widthPxFinal + x] > 8) return true;
    }
    for (let y = 0; y < heightPxFinal; y += 1) {
      if (alpha2[y * widthPxFinal] > 8 || alpha2[y * widthPxFinal + widthPxFinal - 1] > 8)
        return true;
    }
    return false;
  };
  let ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("canvas 2d context unavailable");
  paint(ctx, fontSizePx);
  let alpha = readAlpha(ctx);
  for (let attempt = 0; attempt < 4 && touchesEdge(alpha); attempt += 1) {
    fontSizePx *= 0.94;
    heightBeads = Math.max(
      1,
      Math.ceil(
        ((ascentRatio + descentRatio) * fontSizePx + (lines.length - 1) * lineHeightRatio * fontSizePx) / pxPerBead
      )
    );
    heightPxFinal = Math.round(heightBeads * pxPerBead);
    canvas = makeCanvas(widthPxFinal, heightPxFinal);
    ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("canvas 2d context unavailable");
    paint(ctx, fontSizePx);
    alpha = readAlpha(ctx);
  }
  const coverage = coverageFromAlpha(
    alpha,
    widthPxFinal,
    heightPxFinal,
    options.widthBeads,
    heightBeads
  );
  return {
    mask: thresholdMask(coverage, threshold),
    coverage,
    pxPerBead,
    fontSizePx,
    lines,
    reducedResolution
  };
}

// scripts/demo-entry.ts
window.bananRasterize = (request) => {
  const result = rasterizeText(request);
  return {
    width: result.mask.width,
    height: result.mask.height,
    data: Array.from(result.mask.data),
    pxPerBead: result.pxPerBead,
    fontSizePx: result.fontSizePx
  };
};
