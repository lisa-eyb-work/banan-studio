import { serialiseProjectText } from '../io/serialize';
import { parseProjectText } from '../io/parse';
import type { PatternDocument } from '../model/document';
import { getLastProjectId, getProject, putProject, setLastProjectId } from './idb';

/** One project for now: the app opens where the user left off. */
const CURRENT_ID = 'current';

export interface LoadedProject {
  doc: PatternDocument;
  savedAt: number;
}

export async function loadCurrentProject(): Promise<LoadedProject | null> {
  const id = (await getLastProjectId()) ?? CURRENT_ID;
  const record = await getProject(id);
  if (!record) return null;
  try {
    return { doc: parseProjectText(record.text), savedAt: record.updatedAt };
  } catch {
    // A saved project that no longer parses must never block the editor: the demo opens instead.
    return null;
  }
}

export async function saveCurrentProject(doc: PatternDocument): Promise<number> {
  const text = serialiseProjectText(doc);
  const updatedAt = Date.now();
  await putProject({ id: CURRENT_ID, name: doc.name, text, updatedAt });
  await setLastProjectId(CURRENT_ID);
  return updatedAt;
}

/**
 * Saves a moment after the last change, so a long drag writes once.
 * Returns a stop function that flushes nothing: the caller owns the document.
 */
export function startAutosave(
  subscribe: (listener: () => void) => () => void,
  getDoc: () => PatternDocument,
  options: {
    delayMs?: number;
    onSaved?: (at: number) => void;
    onError?: (error: unknown) => void;
  } = {},
): () => void {
  const delay = options.delayMs ?? 700;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;

  const flush = (): void => {
    timer = null;
    if (disposed) return;
    void saveCurrentProject(getDoc()).then(
      (at) => options.onSaved?.(at),
      (error) => options.onError?.(error),
    );
  };

  const unsubscribe = subscribe(() => {
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(flush, delay);
  });

  return () => {
    disposed = true;
    if (timer !== null) clearTimeout(timer);
    unsubscribe();
  };
}
