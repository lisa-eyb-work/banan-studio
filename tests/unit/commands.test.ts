import { describe, expect, it } from 'vitest';
import { assert, property, array, tuple, integer } from 'fast-check';
import { createDocument } from '../../src/core/model/document';
import { DocumentStore } from '../../src/core/commands/document-store';
import { CellPatchBuilder, CellPatchCommand } from '../../src/core/commands/cell-commands';
import { History } from '../../src/core/commands/history';
import type { Command } from '../../src/core/commands/types';

function paint(store: DocumentStore, index: number, value: number): void {
  const builder = new CellPatchBuilder();
  builder.set(store.doc.cells, index, value);
  store.apply(builder.build('paint'));
}

describe('commands and history', () => {
  it('undo restores the exact previous cell value', () => {
    const store = new DocumentStore(createDocument({ name: 't', width: 4, height: 4 }), {
      checkInvariants: true,
    });
    paint(store, 5, 0);
    expect(store.doc.cells[5]).toBe(0);
    store.undo();
    expect(store.doc.cells[5]).toBe(0xffff);
    store.redo();
    expect(store.doc.cells[5]).toBe(0);
  });

  it('coalesces a drag into one undo step', () => {
    const store = new DocumentStore(createDocument({ name: 't', width: 8, height: 8 }));
    const builder = new CellPatchBuilder();
    for (let i = 0; i < 20; i += 1) builder.set(store.doc.cells, i, 0);
    store.apply(builder.build('stroke'));
    expect(store.history.depth).toBe(1);
    store.undo();
    expect(store.doc.cells.every((value) => value === 0xffff)).toBe(true);
  });

  it('drops the oldest commands beyond the cap and reports it', () => {
    const history = new History({ maxCommands: 3, maxBytes: 1_000_000 });
    for (let i = 0; i < 5; i += 1) {
      history.push({
        label: `c${i}`,
        bytes: 8,
        apply: () => undefined,
        invert: () => undefined,
      } satisfies Command);
    }
    expect(history.depth).toBe(3);
    expect(history.trimmedCount).toBe(2);
  });

  it('undo/redo round-trips to an identical document (property)', () => {
    const doc = createDocument({ name: 'p', width: 12, height: 9 });
    const store = new DocumentStore(doc, { checkInvariants: true });
    const before = Array.from(store.doc.cells);
    assert(
      property(
        array(tuple(integer({ min: 0, max: 107 }), integer({ min: 0, max: 4 })), {
          minLength: 1,
          maxLength: 30,
        }),
        (edits) => {
          const builder = new CellPatchBuilder();
          for (const [index, value] of edits) builder.set(store.doc.cells, index, value);
          store.apply(builder.build('edits'));
          store.undo();
          expect(Array.from(store.doc.cells)).toEqual(before);
          store.redo();
          store.undo();
          expect(Array.from(store.doc.cells)).toEqual(before);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('never applies an empty patch to the history', () => {
    const store = new DocumentStore(createDocument({ name: 't', width: 2, height: 2 }));
    paint(store, 0, 3);
    paint(store, 0, 3);
    expect(store.history.depth).toBe(1);
    const patch = new CellPatchCommand(
      'x',
      new Uint32Array([0]),
      new Uint16Array([1]),
      new Uint16Array([2]),
    );
    expect(patch.changedCells).toBe(1);
  });
});
