import { ImportFailure } from '../io/errors';
import { parseProjectText } from '../io/parse';
import { serialiseProjectText } from '../io/serialize';
import { LIMITS, type PatternDocument } from '../model/document';

/** A file name a shop, a phone gallery and a mail client all accept. */
export function projectFileName(doc: PatternDocument, now = new Date()): string {
  const latin = doc.name
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase()
    .slice(0, 40);
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
  return `${latin.length > 0 ? latin : 'banan'}-${stamp}.banan.json`;
}

export function projectFileText(doc: PatternDocument): string {
  return serialiseProjectText(doc);
}

/** Reads a picked file into a document, refusing anything oversized before it is read. */
export async function readProjectFile(file: File): Promise<PatternDocument> {
  if (file.size > LIMITS.maxFileBytes) {
    throw new ImportFailure([{ code: 'too-large', field: 'file' }]);
  }
  const text = await file.text();
  return parseProjectText(text);
}

/** Saves the project as a file through the browser's own download path. */
export function downloadProject(doc: PatternDocument, now = new Date()): string {
  const text = projectFileText(doc);
  const name = projectFileName(doc, now);
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Give the browser a tick to start the download before the URL is revoked.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return name;
}
