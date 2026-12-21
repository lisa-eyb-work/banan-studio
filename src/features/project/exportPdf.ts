import { formatInt } from '../../core/cost/money';
import type { PatternDocument } from '../../core/model/document';
import { colourShares, summariseKnots } from '../../core/model/knots';
import { IMAGE_DEFAULTS, imageSize, paintPattern } from '../../render/export-image';
import { buildImagePdf, type PdfImagePage } from '../../render/pdf';
import { t } from '../../lib/i18n';

const PAGE_WIDTH = 1240;
const PAGE_HEIGHT = 1754; // A4 at 150 dpi
const INK = '#2e2a26';
const MUTED = '#6b6357';
const BORDER = '#e3d9c6';
const CREAM = '#fbf7ee';
const FONT = 'Cairo, "Noto Naskh Arabic", sans-serif';

function canvasOf(
  width: number,
  height: number,
): {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas-unavailable');
  return { canvas, context };
}

async function toJpeg(canvas: HTMLCanvasElement): Promise<PdfImagePage> {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.92),
  );
  if (!blob) throw new Error('jpeg-encode-failed');
  const jpeg = new Uint8Array(await blob.arrayBuffer());
  return { jpeg, width: canvas.width, height: canvas.height };
}

function page(context: CanvasRenderingContext2D): void {
  context.fillStyle = CREAM;
  context.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  context.direction = 'rtl';
  context.textAlign = 'right';
  context.fillStyle = INK;
}

function heading(context: CanvasRenderingContext2D, text: string, y: number): number {
  context.font = `700 40px ${FONT}`;
  context.fillStyle = INK;
  context.fillText(text, PAGE_WIDTH - 90, y);
  return y + 24;
}

function line(
  context: CanvasRenderingContext2D,
  text: string,
  y: number,
  options: { size?: number; colour?: string; weight?: string } = {},
): number {
  context.font = `${options.weight ?? '400'} ${options.size ?? 28}px ${FONT}`;
  context.fillStyle = options.colour ?? INK;
  context.fillText(text, PAGE_WIDTH - 90, y);
  return y + (options.size ?? 28) + 14;
}

/**
 * Page 1: the chart, and the thread legend underneath it on the same page, so the person at the
 * table reads the pattern and its colours without turning a page.
 */
async function chartPage(doc: PatternDocument): Promise<PdfImagePage> {
  const size = imageSize(doc, IMAGE_DEFAULTS);
  const source = canvasOf(size.width, size.height);
  paintPattern(source.context, doc, IMAGE_DEFAULTS);

  const { canvas, context } = canvasOf(PAGE_WIDTH, PAGE_HEIGHT);
  page(context);
  let y = heading(context, doc.name, 110);
  y = line(
    context,
    `${t('pdf.chart')}  ·  ${formatInt(doc.width, doc.numerals)} × ${formatInt(doc.height, doc.numerals)}`,
    y,
    { size: 26, colour: MUTED },
  );

  const legendHeight = 360;
  const box = {
    x: 90,
    y: y + 30,
    width: PAGE_WIDTH - 180,
    height: PAGE_HEIGHT - y - legendHeight - 150,
  };
  const scale = Math.min(box.width / size.width, box.height / size.height);
  const drawWidth = size.width * scale;
  const drawHeight = size.height * scale;
  context.drawImage(
    source.canvas,
    box.x + (box.width - drawWidth) / 2,
    box.y + (box.height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );

  // Legend: the colours the chart uses, in the same order as the palette.
  const shares = colourShares(doc);
  let legendY = PAGE_HEIGHT - legendHeight + 20;
  context.strokeStyle = BORDER;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(90, legendY - 34);
  context.lineTo(PAGE_WIDTH - 90, legendY - 34);
  context.stroke();
  context.font = `600 26px ${FONT}`;
  context.fillStyle = MUTED;
  context.fillText(t('pdf.threads'), PAGE_WIDTH - 90, legendY);
  legendY += 46;

  const COLOUR_RIGHT = PAGE_WIDTH - 90;
  const NAME_RIGHT = COLOUR_RIGHT - 90;
  const CODE_RIGHT = NAME_RIGHT - 470;
  const COUNT_RIGHT = CODE_RIGHT - 190;
  for (const share of shares) {
    const entry = doc.palette[share.index];
    const count = share.count;
    context.fillStyle = entry.hex;
    context.fillRect(COLOUR_RIGHT - 56, legendY - 32, 56, 40);
    context.strokeStyle = BORDER;
    context.lineWidth = 2;
    context.strokeRect(COLOUR_RIGHT - 56, legendY - 32, 56, 40);
    context.font = `600 30px ${FONT}`;
    context.fillStyle = INK;
    context.fillText(entry.name, NAME_RIGHT, legendY);
    context.font = `400 28px ${FONT}`;
    context.fillStyle = MUTED;
    context.fillText(entry.code.trim() === '' ? '—' : entry.code, CODE_RIGHT, legendY);
    context.fillStyle = INK;
    context.fillText(formatInt(count, doc.numerals), COUNT_RIGHT, legendY);
    legendY += 66;
  }
  context.font = `400 24px ${FONT}`;
  context.fillStyle = MUTED;
  context.fillText(
    `${t('pdf.totalKnots')}: ${formatInt(
      shares.reduce((sum, share) => sum + share.count, 0),
      doc.numerals,
    )}`,
    NAME_RIGHT,
    legendY,
  );
  return toJpeg(canvas);
}

/**
 * Page 2: the details a buyer or a maker asks about — size, how the colours split, and how to care
 * for the finished piece.
 */
async function detailsPage(doc: PatternDocument): Promise<PdfImagePage> {
  const { canvas, context } = canvasOf(PAGE_WIDTH, PAGE_HEIGHT);
  page(context);
  const summary = summariseKnots(doc);
  const shares = colourShares(doc);
  const right = PAGE_WIDTH - 90;
  let y = heading(context, `${doc.name} — ${t('pdf.details')}`, 140);

  y = line(context, `${t('pdf.purpose')}: ${t('pdf.purposeValue')}`, y + 10, { size: 30 });
  y += 24;

  const facts: Array<[string, string]> = [
    [
      t('pdf.size'),
      `${formatInt(doc.width, doc.numerals)} × ${formatInt(doc.height, doc.numerals)}`,
    ],
    [t('preview.knots'), formatInt(summary.knots, doc.numerals)],
    [t('knots.threads'), formatInt(summary.threadsUsed, doc.numerals)],
    [t('knots.colours'), formatInt(summary.coloursInPalette, doc.numerals)],
    [t('pdf.gaps'), formatInt(summary.knots - summary.tied, doc.numerals)],
  ];
  for (const [label, value] of facts) {
    context.font = `400 28px ${FONT}`;
    context.fillStyle = MUTED;
    context.fillText(label, right, y);
    context.font = `600 30px ${FONT}`;
    context.fillStyle = INK;
    context.fillText(value, right - 260, y);
    y += 50;
  }

  y = divider(context, y + 26);
  y = line(context, t('pdf.share'), y + 8, { size: 30, weight: '600' });
  const total = Math.max(1, summary.tied);
  const barRight = right - 470;
  const barLeft = 120;
  for (const colour of shares) {
    const entry = doc.palette[colour.index];
    const share = colour.count / total;
    context.font = `600 30px ${FONT}`;
    context.fillStyle = INK;
    context.fillText(entry.name, right, y);
    context.font = `400 26px ${FONT}`;
    context.fillStyle = MUTED;
    context.fillText(entry.code.trim() === '' ? '—' : entry.code, right - 300, y);
    context.fillStyle = INK;
    context.fillText(`${formatInt(Math.round(share * 100), doc.numerals)}%`, right - 400, y);
    context.fillStyle = entry.hex;
    const width = (barRight - barLeft) * share;
    context.fillRect(barRight - width, y + 18, Math.max(8, width), 20);
    context.strokeStyle = MUTED;
    context.lineWidth = 1.5;
    context.strokeRect(barRight - width, y + 18, Math.max(8, width), 20);
    context.strokeStyle = BORDER;
    context.lineWidth = 2;
    context.strokeRect(barLeft, y + 18, barRight - barLeft, 20);
    y += 96;
  }

  y = divider(context, y + 6);
  y = line(context, t('pdf.care'), y + 8, { size: 30, weight: '600' });
  for (const rule of [t('pdf.care1'), t('pdf.care2'), t('pdf.care3')]) {
    y = line(context, `• ${rule}`, y, { size: 28, colour: MUTED });
  }

  y = divider(context, y + 18);
  y = line(context, t('pdf.tips'), y + 8, { size: 30, weight: '600' });
  for (const tip of [t('pdf.tip1'), t('pdf.tip2'), t('pdf.tip3')]) {
    y = line(context, `• ${tip}`, y, { size: 28, colour: MUTED });
  }

  y = divider(context, y + 18);
  y = line(context, t('pdf.notes'), y + 8, { size: 30, weight: '600' });
  context.strokeStyle = BORDER;
  context.lineWidth = 1.5;
  for (let index = 0; index < 3; index += 1) {
    const ruleY = y + index * 46 + 16;
    context.beginPath();
    context.moveTo(90, ruleY);
    context.lineTo(right, ruleY);
    context.stroke();
  }

  context.font = `400 22px ${FONT}`;
  context.fillStyle = MUTED;
  context.fillText(`${t('pdf.reference')}: ${doc.id}`, right, PAGE_HEIGHT - 110);
  return toJpeg(canvas);
}

function divider(context: CanvasRenderingContext2D, y: number): number {
  context.strokeStyle = BORDER;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(90, y);
  context.lineTo(PAGE_WIDTH - 90, y);
  context.stroke();
  return y + 44;
}

/** Page 3: the card that goes with the finished piece, or into a listing. */
async function cardPage(doc: PatternDocument): Promise<PdfImagePage> {
  const size = imageSize(doc, IMAGE_DEFAULTS);
  const source = canvasOf(size.width, size.height);
  paintPattern(source.context, doc, IMAGE_DEFAULTS);

  const { canvas, context } = canvasOf(PAGE_WIDTH, PAGE_HEIGHT);
  page(context);
  const summary = summariseKnots(doc);
  const right = PAGE_WIDTH - 140;

  context.strokeStyle = BORDER;
  context.lineWidth = 3;
  context.strokeRect(90, 120, PAGE_WIDTH - 180, PAGE_HEIGHT - 260);

  let y = 250;
  context.font = `700 64px ${FONT}`;
  context.fillStyle = INK;
  context.fillText(doc.name, right, y);
  y += 56;
  context.font = `400 30px ${FONT}`;
  context.fillStyle = MUTED;
  context.fillText(t('pdf.cardSubtitle'), right, y);

  // A small chart beside the facts so the card identifies the piece at a glance.
  const thumbWidth = 240;
  const thumbHeight = (thumbWidth * size.height) / size.width;
  context.drawImage(source.canvas, 150, 210, thumbWidth, Math.min(thumbHeight, 700));

  y += 90;
  const facts: Array<[string, string]> = [
    [
      t('preview.knots'),
      `${formatInt(summary.knots, doc.numerals)} (${formatInt(doc.width, doc.numerals)} × ${formatInt(doc.height, doc.numerals)})`,
    ],
    [t('knots.threads'), formatInt(summary.threadsUsed, doc.numerals)],
    [t('knots.colours'), formatInt(summary.coloursInPalette, doc.numerals)],
    [
      t('pdf.size'),
      `${formatInt(doc.width, doc.numerals)} × ${formatInt(doc.height, doc.numerals)} ${t('pdf.knotsUnit')}`,
    ],
    [t('pdf.includes'), t('pdf.includesValue')],
    [t('pdf.careShort'), t('pdf.careShortValue')],
  ];
  for (const [label, value] of facts) {
    context.font = `400 28px ${FONT}`;
    context.fillStyle = MUTED;
    context.fillText(label, right, y);
    context.font = `600 30px ${FONT}`;
    context.fillStyle = INK;
    context.fillText(value, right - 300, y);
    y += 64;
  }

  context.font = `400 24px ${FONT}`;
  context.fillStyle = MUTED;
  context.fillText(t('pdf.sizeNote'), right, y);
  y += 40;

  // Colour chips: the exact shades that make this piece.
  y += 30;
  context.font = `600 30px ${FONT}`;
  context.fillStyle = INK;
  context.fillText(t('knots.colours'), right, y);
  y += 40;
  let chipX = right;
  for (const entry of doc.palette) {
    context.fillStyle = entry.hex;
    context.fillRect(chipX - 60, y - 30, 60, 46);
    context.strokeStyle = BORDER;
    context.lineWidth = 2;
    context.strokeRect(chipX - 60, y - 30, 60, 46);
    context.font = `400 24px ${FONT}`;
    context.fillStyle = MUTED;
    context.fillText(entry.name, chipX - 80, y);
    chipX -= 40 + context.measureText(entry.name).width + 50;
  }

  y += 100;
  context.font = `400 26px ${FONT}`;
  context.fillStyle = MUTED;
  context.fillText(t('pdf.cardNote'), right, y);

  // Room to write the owner's name and the date by hand.
  y += 90;
  context.font = `600 30px ${FONT}`;
  context.fillStyle = INK;
  context.fillText(t('pdf.notes'), right, y);
  context.strokeStyle = BORDER;
  context.lineWidth = 1.5;
  for (let index = 0; index < 4; index += 1) {
    const ruleY = y + index * 60 + 30;
    context.beginPath();
    context.moveTo(150, ruleY);
    context.lineTo(right, ruleY);
    context.stroke();
  }

  context.strokeStyle = BORDER;
  context.beginPath();
  context.moveTo(140, PAGE_HEIGHT - 240);
  context.lineTo(right, PAGE_HEIGHT - 240);
  context.stroke();
  context.font = `600 28px ${FONT}`;
  context.fillStyle = INK;
  context.fillText(t('footer.madeBy'), right, PAGE_HEIGHT - 180);
  return toJpeg(canvas);
}

export async function buildPatternPdf(doc: PatternDocument): Promise<Blob> {
  await document.fonts?.ready;
  const pages = await Promise.all([chartPage(doc), detailsPage(doc), cardPage(doc)]);
  const bytes = buildImagePdf(pages, { dpi: 150 });
  // Copy into a plain ArrayBuffer: Blob refuses a view over a possibly-shared buffer.
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return new Blob([buffer], { type: 'application/pdf' });
}

export async function downloadPatternPdf(doc: PatternDocument): Promise<string> {
  const blob = await buildPatternPdf(doc);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${doc.name.trim() || 'banan'}.pdf`;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return anchor.download;
}
