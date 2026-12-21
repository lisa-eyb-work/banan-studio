import type { Command } from './types';
import type { PatternDocument } from '../model/document';

export interface HistoryLimits {
  maxCommands: number;
  maxBytes: number;
}

export const DEFAULT_HISTORY_LIMITS: HistoryLimits = {
  maxCommands: 100,
  maxBytes: 64 * 1024 * 1024,
};

/**
 * Command history. Entries are commands, not snapshots: a stroke is a sparse diff, so 100
 * steps of a 200 x 200 pattern cost kilobytes rather than 8 MB.
 */
export class History {
  private readonly limits: HistoryLimits;
  private undoStack: Command[] = [];
  private redoStack: Command[] = [];
  private bytes = 0;
  private trimmed = 0;

  constructor(limits: HistoryLimits = DEFAULT_HISTORY_LIMITS) {
    this.limits = limits;
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  get undoLabel(): string | null {
    return this.undoStack[this.undoStack.length - 1]?.label ?? null;
  }

  get redoLabel(): string | null {
    return this.redoStack[this.redoStack.length - 1]?.label ?? null;
  }

  get depth(): number {
    return this.undoStack.length;
  }

  /** How many commands were dropped to stay inside the caps; the UI says so once (R-UNDO-2). */
  get trimmedCount(): number {
    return this.trimmed;
  }

  push(command: Command): void {
    this.undoStack.push(command);
    this.bytes += command.bytes;
    for (const dropped of this.redoStack) this.bytes -= dropped.bytes;
    this.redoStack = [];
    this.trim();
  }

  undo(doc: PatternDocument): Command | null {
    const command = this.undoStack.pop();
    if (!command) return null;
    command.invert(doc);
    this.redoStack.push(command);
    return command;
  }

  redo(doc: PatternDocument): Command | null {
    const command = this.redoStack.pop();
    if (!command) return null;
    command.apply(doc);
    this.undoStack.push(command);
    return command;
  }

  clear(): void {
    this.undoStack = [];
    this.redoStack = [];
    this.bytes = 0;
    this.trimmed = 0;
  }

  private trim(): void {
    while (
      this.undoStack.length > this.limits.maxCommands ||
      (this.bytes > this.limits.maxBytes && this.undoStack.length > 1)
    ) {
      const dropped = this.undoStack.shift();
      if (!dropped) break;
      this.bytes -= dropped.bytes;
      this.trimmed += 1;
    }
  }
}
