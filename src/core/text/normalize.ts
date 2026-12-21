/**
 * Text normalisation for the pattern engine.
 *
 * Arabic shaping is done by the browser (Canvas fillText), so nothing here touches
 * letterforms. What this module owns is the part a shaping engine will not do for us:
 * which characters survive into the raster, and how many lines are allowed.
 */
export const TATWEEL = '\u0640';

/** Harakat, tanween, shadda, sukun, superscript alef, Quranic marks. */
const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;

export const MAX_LINES = 3;

export interface NormaliseOptions {
  stripTatweel?: boolean;
  stripDiacritics?: boolean;
  maxLines?: number;
}

export interface NormalisedText {
  text: string;
  lines: string[];
  hadDiacritics: boolean;
  hadTatweel: boolean;
  truncatedLines: boolean;
  empty: boolean;
}

export function normaliseText(input: string, options: NormaliseOptions = {}): NormalisedText {
  const maxLines = options.maxLines ?? MAX_LINES;
  let text = input.normalize('NFC');
  const hadDiacritics = DIACRITICS.test(text);
  DIACRITICS.lastIndex = 0;
  const hadTatweel = text.includes(TATWEEL);
  if (options.stripDiacritics) text = text.replace(DIACRITICS, '');
  if (options.stripTatweel) text = text.split(TATWEEL).join('');
  text = text.replace(/[ \t\u00a0]+/g, ' ').replace(/\r\n?/g, '\n');
  const allLines = text.split('\n').map((line) => line.trim());
  const kept = allLines.slice(0, maxLines);
  return {
    text: kept.join('\n'),
    lines: kept,
    hadDiacritics,
    hadTatweel,
    truncatedLines: allLines.length > maxLines,
    empty: kept.every((line) => line.length === 0),
  };
}

export function hasArabic(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text);
}
