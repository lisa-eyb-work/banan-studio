import { MAX_PALETTE_ENTRIES } from './cells';
import { newId, type PaletteEntry } from './document';

/**
 * Symbols are what the chart and the word chart print for a colour, so they must stay
 * stable while editing: assigned once, never recomputed from position.
 */
export function symbolForIndex(index: number): string {
  const letter = String.fromCharCode(65 + (index % 26));
  const cycle = Math.floor(index / 26);
  return cycle === 0 ? letter : `${letter}${cycle}`;
}

export function createPaletteEntry(
  input: Omit<PaletteEntry, 'id' | 'symbol'> & { id?: string; symbol?: string },
  index: number,
): PaletteEntry {
  return {
    id: input.id ?? newId('p'),
    code: input.code.slice(0, 200),
    name: input.name.slice(0, 200),
    hex: normaliseHex(input.hex),
    beadTypeId: input.beadTypeId ?? null,
    symbol: input.symbol ?? symbolForIndex(index),
  };
}

export function normaliseHex(hex: string): string {
  const value = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(value)) return value.toUpperCase();
  if (/^[0-9a-fA-F]{6}$/.test(value)) return `#${value.toUpperCase()}`;
  if (/^#[0-9a-fA-F]{3}$/.test(value)) {
    const [, r, g, b] = value;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return '#000000';
}

/** Two bead codes may look identical on screen; that is allowed but worth flagging. */
export function duplicateHexGroups(palette: readonly PaletteEntry[]): Map<string, number[]> {
  const groups = new Map<string, number[]>();
  palette.forEach((entry, index) => {
    const key = entry.hex.toUpperCase();
    const list = groups.get(key);
    if (list) list.push(index);
    else groups.set(key, [index]);
  });
  for (const [key, list] of groups) if (list.length < 2) groups.delete(key);
  return groups;
}

export function canAddEntry(palette: readonly PaletteEntry[]): boolean {
  return palette.length < MAX_PALETTE_ENTRIES;
}

export interface StarterColor {
  code: string;
  name: string;
  hex: string;
}

/**
 * Twelve neutral seed-bead colours with no brand codes and no prices: the user's own shop
 * and price stay theirs, and nothing in the app implies a supplier relationship.
 */
export const STARTER_COLORS: readonly StarterColor[] = [
  { code: '١', name: 'عاجي', hex: '#FAF6EC' },
  { code: '٢', name: 'كريمي', hex: '#F1E8D6' },
  { code: '٣', name: 'رملي', hex: '#E2D3B8' },
  { code: '٤', name: 'جملي', hex: '#C9B18C' },
  { code: '٥', name: 'نحاسي', hex: '#B07A4F' },
  { code: '٦', name: 'طيني', hex: '#9C5F45' },
  { code: '٧', name: 'زيتوني', hex: '#7C7B52' },
  { code: '٨', name: 'مريمي', hex: '#9FB09A' },
  { code: '٩', name: 'فيروزي', hex: '#2F6E63' },
  { code: '١٠', name: 'أزرق رمادي', hex: '#5A6A75' },
  { code: '١١', name: 'فحمي', hex: '#33322E' },
  { code: '١٢', name: 'أسود', hex: '#151512' },
];

export function starterPalette(): PaletteEntry[] {
  return STARTER_COLORS.map((color, index) =>
    createPaletteEntry(
      { code: color.code, name: color.name, hex: color.hex, beadTypeId: null },
      index,
    ),
  );
}

/** Relative luminance, used for the "too light to see on a white chart" outline (R-PAL-8). */
export function relativeLuminance(hex: string): number {
  const value = normaliseHex(hex);
  const channel = (offset: number): number => {
    const srgb = parseInt(value.slice(offset, offset + 2), 16) / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function needsOutline(hex: string): boolean {
  return relativeLuminance(hex) > 0.82;
}
