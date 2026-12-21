import { useSyncExternalStore } from 'react';
import { documentStore } from './document';

/** React reads the document through the store's version counter, never by copying cells. */
export function useDocumentVersion(): number {
  return useSyncExternalStore(
    documentStore.subscribe,
    documentStore.getSnapshot,
    documentStore.getSnapshot,
  );
}
