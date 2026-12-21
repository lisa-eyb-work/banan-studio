import { describe, expect, it } from 'vitest';
import {
  formatInt,
  formatMoney,
  parseAmountToMinor,
  toWesternDigits,
} from '../../src/core/cost/money';

/** Reads a formatted number back as Western digits, so order can be asserted, not eyeballed. */
const backToWestern = (formatted: string): string =>
  toWesternDigits(formatted).replace(/[^0-9]/g, '');

describe('numerals', () => {
  it('formats two, three and four digits in Arabic-Indic without reordering them', () => {
    expect(backToWestern(formatInt(51, 'arabic'))).toBe('51');
    expect(backToWestern(formatInt(284, 'arabic'))).toBe('284');
    expect(backToWestern(formatInt(1234, 'arabic'))).toBe('1234');
    expect(formatInt(51, 'arabic')).toContain('٥');
  });

  it('formats Western digits when the project asks for them', () => {
    expect(formatInt(51, 'western')).toBe('51');
    expect(formatInt(1234, 'western')).toMatch(/1[,٬]?234/);
  });

  it('keeps a pair of values in the order they were given', () => {
    const pair = `${formatInt(51, 'arabic')} × ${formatInt(71, 'arabic')}`;
    const digits = backToWestern(pair);
    expect(digits.indexOf('51')).toBe(0);
    expect(digits.indexOf('71')).toBeGreaterThan(digits.indexOf('51'));
  });

  it('formats money in the project currency', () => {
    const formatted = formatMoney(18450, 'EGP', 'arabic');
    expect(backToWestern(formatted)).toContain('18450');
    expect(formatted.length).toBeGreaterThan(0);
  });

  it('parses Arabic-Indic input into integer minor units', () => {
    expect(parseAmountToMinor('١٢٫٥٠')).toBe(1250);
    expect(parseAmountToMinor('12.5')).toBe(1250);
    expect(parseAmountToMinor('١٢٣٤')).toBe(123400);
    expect(parseAmountToMinor('abc')).toBeNull();
  });
});
