import type { Command } from './types';
import type { PatternDocument } from '../model/document';

/**
 * A sparse cell diff. Drags produce one of these on pointer-up, so a 300-cell stroke is one
 * undo step and one allocation, not 300.
 */
export class CellPatchCommand implements Command {
  readonly label: string;
  readonly bytes: number;
  private readonly indices: Uint32Array;
  private readonly before: Uint16Array;
  private readonly after: Uint16Array;

  constructor(label: string, indices: Uint32Array, before: Uint16Array, after: Uint16Array) {
    if (indices.length !== before.length || indices.length !== after.length) {
      throw new Error('cell patch arrays must be the same length');
    }
    this.label = label;
    this.indices = indices;
    this.before = before;
    this.after = after;
    this.bytes = indices.length * 8;
  }

  get changedCells(): number {
    return this.indices.length;
  }

  get isEmpty(): boolean {
    return this.indices.length === 0;
  }

  apply(doc: PatternDocument): void {
    const { cells } = doc;
    for (let i = 0; i < this.indices.length; i += 1) cells[this.indices[i]] = this.after[i];
  }

  invert(doc: PatternDocument): void {
    const { cells } = doc;
    for (let i = 0; i < this.indices.length; i += 1) cells[this.indices[i]] = this.before[i];
  }
}

/** Builds a patch from "the cells I want" without the caller tracking before-values by hand. */
export class CellPatchBuilder {
  private readonly indices: number[] = [];
  private readonly before: number[] = [];
  private readonly after: number[] = [];

  set(cells: Uint16Array, index: number, value: number): void {
    const current = cells[index];
    if (current === value) return;
    this.indices.push(index);
    this.before.push(current);
    this.after.push(value);
  }

  get size(): number {
    return this.indices.length;
  }

  build(label: string): CellPatchCommand {
    return new CellPatchCommand(
      label,
      Uint32Array.from(this.indices),
      Uint16Array.from(this.before),
      Uint16Array.from(this.after),
    );
  }
}

export class CompositeCommand implements Command {
  readonly label: string;
  private readonly parts: Command[];

  constructor(label: string, parts: Command[]) {
    this.label = label;
    this.parts = parts;
  }

  get bytes(): number {
    return this.parts.reduce((total, part) => total + part.bytes, 0);
  }

  apply(doc: PatternDocument): void {
    for (const part of this.parts) part.apply(doc);
  }

  invert(doc: PatternDocument): void {
    for (let i = this.parts.length - 1; i >= 0; i -= 1) this.parts[i].invert(doc);
  }
}
