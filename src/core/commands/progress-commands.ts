import type { Command } from './types';
import type { PatternDocument } from '../model/document';

/** Marks one row of a pattern finished or unfinished, so undo takes it back like any edit. */
export class RowProgressCommand implements Command {
  readonly label = 'row progress';
  readonly bytes = 16;
  private readonly row: number;
  private readonly next: number;
  private previous: number | null = null;

  constructor(row: number, done: boolean) {
    this.row = row;
    this.next = done ? 1 : 0;
  }

  apply(doc: PatternDocument): void {
    if (this.row < 0 || this.row >= doc.progress.rows.length) return;
    this.previous = doc.progress.rows[this.row] ?? 0;
    doc.progress.rows[this.row] = this.next;
  }

  invert(doc: PatternDocument): void {
    if (this.previous === null) return;
    if (this.row < 0 || this.row >= doc.progress.rows.length) return;
    doc.progress.rows[this.row] = this.previous;
  }
}
