import type { NumeralStyle } from '../model/document';

/**
 * Money is an integer number of minor units (piastres, cents) from input to total.
 * Nothing in this module divides into a float: a price typed as 12.50 is stored as 1250,
 * and a per-pack price is split with integer half-up rounding only for display.
 */
export const MINOR_UNITS_PER_MAJOR = 100;

const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function toWesternDigits(input: string): string {
  let out = '';
  for (const char of input) {
    const index = ARABIC_INDIC_DIGITS.indexOf(char);
    out += index >= 0 ? String(index) : char;
  }
  return out;
}

export function toArabicIndicDigits(input: string): string {
  let out = '';
  for (const char of input) {
    const code = char.charCodeAt(0);
    out += code >= 48 && code <= 57 ? ARABIC_INDIC_DIGITS[code - 48] : char;
  }
  return out;
}

/** Integer half-up division for non-negative integers: round(n / d). */
export function roundHalfUpDiv(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  if (numerator <= 0) return 0;
  return Math.floor((2 * numerator + denominator) / (2 * denominator));
}

/**
 * Parses what a person types into integer minor units. Accepts Arabic-Indic digits and the
 * Arabic decimal separator, because the keyboard in Egypt produces both. Returns null when
 * the text is not a number, so the field can say so instead of guessing.
 */
export function parseAmountToMinor(input: string): number | null {
  const text = toWesternDigits(input)
    .replace(/[\s\u00a0\u200f\u200e]/g, '')
    .replace(/[٬,]/g, '.')
    .replace(/٫/g, '.');
  if (text === '' || text === '.') return null;
  if (!/^\d*\.?\d*$/.test(text)) return null;
  const [whole = '0', fraction = ''] = text.split('.');
  if (whole === '' && fraction === '') return null;
  const major = whole === '' ? 0 : Number(whole);
  if (!Number.isFinite(major)) return null;
  const cents = Number((fraction + '00').slice(0, 2));
  if (!Number.isFinite(cents)) return null;
  const rounded = fraction.length > 2 ? (Number(fraction[2]) >= 5 ? cents + 1 : cents) : cents;
  return major * MINOR_UNITS_PER_MAJOR + rounded;
}

export function formatMinorAsInput(minor: number): string {
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(Math.round(minor));
  const major = Math.floor(abs / MINOR_UNITS_PER_MAJOR);
  const cents = abs % MINOR_UNITS_PER_MAJOR;
  return `${sign}${major}.${String(cents).padStart(2, '0')}`;
}

export function localeFor(numerals: NumeralStyle): string {
  return numerals === 'arabic' ? 'ar-EG' : 'en-EG';
}

/** Display only: the number that reaches a total is always an integer. */
export function formatMoney(minor: number, currency: string, numerals: NumeralStyle): string {
  const major = minor / MINOR_UNITS_PER_MAJOR;
  try {
    return new Intl.NumberFormat(localeFor(numerals), {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${formatMinorAsInput(minor)} ${currency}`;
  }
}

export function formatInt(value: number, numerals: NumeralStyle): string {
  try {
    return new Intl.NumberFormat(localeFor(numerals), { maximumFractionDigits: 0 }).format(value);
  } catch {
    return String(value);
  }
}

/** Percent with no decimals, so a share reads as "٤٢٪" rather than a long float. */
export function formatPercent(ratio: number, numerals: NumeralStyle): string {
  const value = Math.round(ratio * 100);
  try {
    return new Intl.NumberFormat(localeFor(numerals), {
      style: 'percent',
      maximumFractionDigits: 0,
    }).format(value / 100);
  } catch {
    return `${value}%`;
  }
}
