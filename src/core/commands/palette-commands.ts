import type { Command } from './types';
import type { BeadType, PaletteEntry, PatternDocument } from '../model/document';
import { EMPTY } from '../model/cells';

export class AddPaletteEntryCommand implements Command {
  readonly label = 'add bead';
  readonly bytes = 256;
  private readonly entry: PaletteEntry;
  private readonly at: number;

  constructor(entry: PaletteEntry, at?: number) {
    this.entry = entry;
    this.at = at ?? -1;
  }

  apply(doc: PatternDocument): void {
    if (this.at < 0 || this.at >= doc.palette.length) doc.palette.push(this.entry);
    else doc.palette.splice(this.at, 0, this.entry);
  }

  invert(doc: PatternDocument): void {
    const index = doc.palette.findIndex((candidate) => candidate.id === this.entry.id);
    if (index >= 0) doc.palette.splice(index, 1);
  }
}

/** Edits one entry; stores the previous values so invert is exact. */
export class EditPaletteEntryCommand implements Command {
  readonly label = 'edit bead';
  readonly bytes = 256;
  private readonly index: number;
  private readonly next: PaletteEntry;
  private previous: PaletteEntry | null = null;

  constructor(index: number, next: PaletteEntry) {
    this.index = index;
    this.next = next;
  }

  apply(doc: PatternDocument): void {
    this.previous = doc.palette[this.index] ?? null;
    doc.palette[this.index] = this.next;
  }

  invert(doc: PatternDocument): void {
    if (this.previous) doc.palette[this.index] = this.previous;
  }
}

/**
 * Removes an entry and remaps the cells that used it. Removing a colour still in the
 * pattern is refused at the UI layer; this command exists for the confirmed path.
 */
export class RemovePaletteEntryCommand implements Command {
  readonly label = 'remove bead';
  readonly bytes = 512;
  private readonly index: number;
  private previousEntry: PaletteEntry | null = null;
  private previousCells: Uint16Array | null = null;

  constructor(index: number) {
    this.index = index;
  }

  apply(doc: PatternDocument): void {
    this.previousEntry = doc.palette[this.index] ?? null;
    this.previousCells = doc.cells;
    const next = new Uint16Array(doc.cells.length);
    for (let i = 0; i < doc.cells.length; i += 1) {
      const value = doc.cells[i];
      if (value === EMPTY || value === this.index) next[i] = EMPTY;
      else if (value > this.index) next[i] = value - 1;
      else next[i] = value;
    }
    doc.palette.splice(this.index, 1);
    doc.cells = next;
  }

  invert(doc: PatternDocument): void {
    if (this.previousEntry) doc.palette.splice(this.index, 0, this.previousEntry);
    if (this.previousCells) doc.cells = this.previousCells;
  }
}

export class ReplaceColorCommand implements Command {
  readonly label = 'replace colour';
  readonly bytes = 256;
  private readonly from: number;
  private readonly to: number;
  private indices: Uint32Array = new Uint32Array(0);

  constructor(from: number, to: number) {
    this.from = from;
    this.to = to;
  }

  apply(doc: PatternDocument): void {
    const list: number[] = [];
    for (let i = 0; i < doc.cells.length; i += 1) {
      if (doc.cells[i] === this.from) {
        list.push(i);
        doc.cells[i] = this.to;
      }
    }
    this.indices = Uint32Array.from(list);
  }

  invert(doc: PatternDocument): void {
    for (let i = 0; i < this.indices.length; i += 1) doc.cells[this.indices[i]] = this.from;
  }
}

export class AddBeadTypeCommand implements Command {
  readonly label = 'add bead type';
  readonly bytes = 256;
  private readonly beadType: BeadType;

  constructor(beadType: BeadType) {
    this.beadType = beadType;
  }

  apply(doc: PatternDocument): void {
    doc.beadTypes.push(this.beadType);
  }

  invert(doc: PatternDocument): void {
    const index = doc.beadTypes.findIndex((candidate) => candidate.id === this.beadType.id);
    if (index >= 0) doc.beadTypes.splice(index, 1);
  }
}

export class EditBeadTypeCommand implements Command {
  readonly label = 'edit bead type';
  readonly bytes = 256;
  private readonly index: number;
  private readonly next: BeadType;
  private previous: BeadType | null = null;

  constructor(index: number, next: BeadType) {
    this.index = index;
    this.next = next;
  }

  apply(doc: PatternDocument): void {
    this.previous = doc.beadTypes[this.index] ?? null;
    doc.beadTypes[this.index] = this.next;
  }

  invert(doc: PatternDocument): void {
    if (this.previous) doc.beadTypes[this.index] = this.previous;
  }
}

/** Document-level settings that are not cells: name, currency, waste, numerals, row order. */
export class SettingsCommand implements Command {
  readonly label: string;
  readonly bytes = 64;
  private readonly patch: Partial<PatternDocument>;
  private previous: Record<string, unknown> = {};

  constructor(label: string, patch: Partial<PatternDocument>) {
    this.label = label;
    this.patch = patch;
  }

  apply(doc: PatternDocument): void {
    const previous: Record<string, unknown> = {};
    for (const key of Object.keys(this.patch)) {
      previous[key] = (doc as unknown as Record<string, unknown>)[key];
    }
    this.previous = previous;
    Object.assign(doc, this.patch);
  }

  invert(doc: PatternDocument): void {
    Object.assign(doc, this.previous);
  }
}
