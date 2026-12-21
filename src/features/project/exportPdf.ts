import { formatInt } from '../../core/cost/money';
import { EMPTY } from '../../core/model/cells';
import type { PatternDocument } from '../../core/model/document';
import { summariseKnots } from '../../core/model/knots';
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
 * The chart page: the pattern, scaled to fit an A4 page with a header. A page sized to the image
 * would be a 200 px sliver that no printer handles well.
 */
async function chartPage(doc: PatternDocument): Promise<PdfImagePage> {
  const size = imageSize(doc, IMAGE_DEFAULTS);
  const source = canvasOf(size.width, size.height);
  paintPattern(source.context, doc, IMAGE_DEFAULTS);

  const { canvas, context } = canvasOf(PAGE_WIDTH, PAGE_HEIGHT);
  page(context);
  let y = heading(context, doc.name, 120);
  y = line(
    context,
    `${t('pdf.chart')}  ·  ${formatInt(doc.width, doc.numerals)} × ${formatInt(doc.height, doc.numerals)}`,
    y,
    { size: 26, colour: MUTED },
  );

  const box = { x: 90, y: y + 40, width: PAGE_WIDTH - 180, height: PAGE_HEIGHT - y - 220 };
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
  return toJpeg(canvas);
}

/** The threads page: every colour with its verified code and how many knots it uses. */
async function threadsPage(doc: PatternDocument): Promise<PdfImagePage> {
  const { canvas, context } = canvasOf(PAGE_WIDTH, PAGE_HEIGHT);
  page(context);
  let y = heading(context, `${doc.name} — ${t('pdf.threads')}`, 120);
  y = line(context, t('pdf.threadsHint'), y, { size: 24, colour: MUTED });

  const counts = new Map<number, number>();
  for (let index = 0; index < doc.cells.length; index += 1) {
    const value = doc.cells[index];
    if (value === EMPTY) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  // Four columns, each right-aligned at its own edge so the RTL text stays on a line.
  const COLOUR_RIGHT = PAGE_WIDTH - 90;
  const NAME_RIGHT = COLOUR_RIGHT - 90;
  const CODE_RIGHT = NAME_RIGHT - 520;
  const COUNT_RIGHT = CODE_RIGHT - 200;

  context.font = `600 24px ${FONT}`;
  context.fillStyle = MUTED;
  context.fillText(t('pdf.colour'), COLOUR_RIGHT, y);
  context.fillText(t('pdf.name'), NAME_RIGHT, y);
  context.fillText(t('pdf.code'), CODE_RIGHT, y);
  context.fillText(t('pdf.count'), COUNT_RIGHT, y);
  y += 40;
  context.strokeStyle = BORDER;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(COUNT_RIGHT - 120, y - 26);
  context.lineTo(COLOUR_RIGHT, y - 26);
  context.stroke();

  doc.palette.forEach((entry, index) => {
    const count = counts.get(index) ?? 0;
    if (count === 0) return;
    context.fillStyle = entry.hex;
    context.fillRect(COLOUR_RIGHT - 56, y - 34, 56, 40);
    context.strokeStyle = BORDER;
    context.lineWidth = 2;
    context.strokeRect(COLOUR_RIGHT - 56, y - 34, 56, 40);
    context.font = `600 28px ${FONT}`;
    context.fillStyle = INK;
    context.fillText(entry.name, NAME_RIGHT, y);
    context.font = `400 26px ${FONT}`;
    context.fillStyle = MUTED;
    context.fillText(entry.code.trim() === '' ? '—' : entry.code, CODE_RIGHT, y);
    context.fillStyle = INK;
    context.fillText(formatInt(count, doc.numerals), COUNT_RIGHT, y);
    y += 62;
  });
  return toJpeg(canvas);
}

/** The product card: what the buyer gets, in one page they can print or attach to a listing. */
async function cardPage(doc: PatternDocument): Promise<PdfImagePage> {
  const { canvas, context } = canvasOf(PAGE_WIDTH, PAGE_HEIGHT);
  page(context);
  const summary = summariseKnots(doc);
  let y = 220;
  context.font = `700 56px ${FONT}`;
  context.fillStyle = INK;
  context.fillText(doc.name, PAGE_WIDTH - 90, y);
  y += 60;
  context.font = `400 30px ${FONT}`;
  context.fillStyle = MUTED;
  context.fillText(t('preview.title'), PAGE_WIDTH - 90, y);
  y += 90;

  const facts: Array<[string, string]> = [
    [
      t('preview.knots'),
      `${formatInt(summary.knots, doc.numerals)} (${formatInt(doc.width, doc.numerals)} × ${formatInt(doc.height, doc.numerals)})`,
    ],
    [t('knots.threads'), formatInt(summary.threadsUsed, doc.numerals)],
    [t('knots.colours'), formatInt(summary.coloursInPalette, doc.numerals)],
    [t('pdf.includes'), t('pdf.includesValue')],
  ];
  for (const [label, value] of facts) {
    context.font = `400 26px ${FONT}`;
    context.fillStyle = MUTED;
    context.fillText(label, PAGE_WIDTH - 90, y);
    context.font = `600 30px ${FONT}`;
    context.fillStyle = INK;
    context.fillText(value, PAGE_WIDTH - 460, y);
    y += 56;
  }

  context.strokeStyle = BORDER;
  context.beginPath();
  context.moveTo(90, PAGE_HEIGHT - 200);
  context.lineTo(PAGE_WIDTH - 90, PAGE_HEIGHT - 200);
  context.stroke();
  context.font = `400 24px ${FONT}`;
  context.fillStyle = MUTED;
  context.fillText(t('footer.madeBy'), PAGE_WIDTH - 90, PAGE_HEIGHT - 150);
  return toJpeg(canvas);
}

export async function buildPatternPdf(doc: PatternDocument): Promise<Blob> {
  await document.fonts?.ready;
  const pages = await Promise.all([chartPage(doc), threadsPage(doc), cardPage(doc)]);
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
