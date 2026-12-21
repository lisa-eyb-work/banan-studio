import { ar, type MessageKey } from './ar';

export type { MessageKey };
export const t = (key: MessageKey): string => ar[key];

/** Fills `{name}` placeholders; the catalogue owns the wording, the caller owns the values. */
export function tFill(key: MessageKey, values: Record<string, string | number>): string {
  let text: string = ar[key];
  for (const [name, value] of Object.entries(values)) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}
