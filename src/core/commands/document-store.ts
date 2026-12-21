import type { Command } from './types';
import type { PatternDocument } from '../model/document';
import { cloneDocument, validateInvariants } from '../model/document';
import { History, type HistoryLimits } from './history';

export type StoreListener = () => void;

export interface DocumentStoreOptions {
  history?: HistoryLimits;
  /** On in development and in tests: a command that breaks an invariant is a bug, not a warning. */
  checkInvariants?: boolean;
}

/**
 * Holds the pattern document and the only path that mutates it. React reads it through
 * `useSyncExternalStore`; the renderer reads `doc` directly and repaints on notify.
 */
export class DocumentStore {
  doc: PatternDocument;
  readonly history: History;
  private listeners = new Set<StoreListener>();
  private version = 0;
  private readonly checkInvariants: boolean;

  constructor(doc: PatternDocument, options: DocumentStoreOptions = {}) {
    this.doc = doc;
    this.history = new History(options.history);
    this.checkInvariants = options.checkInvariants ?? false;
  }

  subscribe = (listener: StoreListener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): number => this.version;

  getDoc = (): PatternDocument => this.doc;

  apply(command: Command): void {
    if (command.isEmpty) return;
    command.apply(this.doc);
    this.history.push(command);
    this.afterMutation();
  }

  undo(): boolean {
    if (!this.history.canUndo) return false;
    this.history.undo(this.doc);
    this.afterMutation();
    return true;
  }

  redo(): boolean {
    if (!this.history.canRedo) return false;
    this.history.redo(this.doc);
    this.afterMutation();
    return true;
  }

  /** Opening or creating a project replaces the document and clears history (R-PRJ-4). */
  replaceDocument(doc: PatternDocument): void {
    this.doc = doc;
    this.history.clear();
    this.afterMutation();
  }

  /** Marks the document changed without a command, for progress ticks and settings ticks. */
  touch(): void {
    this.afterMutation();
  }

  private afterMutation(): void {
    this.doc.updatedAt = new Date().toISOString();
    if (this.checkInvariants) {
      const problems = validateInvariants(this.doc);
      if (problems.length > 0) console.error('document invariant violated', problems);
    }
    this.version += 1;
    for (const listener of this.listeners) listener();
  }

  /** Snapshot for export and for the autosave writer, so a later mutation cannot reach it. */
  snapshot(): PatternDocument {
    return cloneDocument(this.doc);
  }
}
