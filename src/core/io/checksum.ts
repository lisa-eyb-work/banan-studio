/** 32-bit FNV-1a over a string: cheap corruption detection for stored records (R-... §11.4). */
export function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

export function checksumOf(serialised: string): string {
  return fnv1a(serialised).toString(16).padStart(8, '0');
}
