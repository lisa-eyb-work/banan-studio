import { describe, expect, it } from 'vitest';
import { createDocument } from '../../src/core/model/document';
import { createPaletteEntry } from '../../src/core/model/palette';
import { firstOpenRow, rowGuide, rowsDone } from '../../src/core/model/guide';
import { RowProgressCommand } from '../../src/core/commands/progress-commands';
import { DocumentStore } from '../../src/core/commands/document-store';
import { EMPTY } from '../../src/core/model/cells';

function doc(width = 5, height = 4) {
  const created = createDocument({ name: 'g', width, height, stitch: 'knots' });
  created.palette = [
    createPaletteEntry({ code: '3866', name: 'أبيض', hex: '#F4EEE0', beadTypeId: null }, 0),
    createPaletteEntry({ code: '347', name: 'أحمر', hex: '#A6494D', beadTypeId: null }, 1),
  ];
  created.cells.fill(0);
  return created;
}

describe('row guide', () => {
  it('holds one knot fewer than there are threads, because a knot joins two threads', () => {
    const guide = rowGuide(doc(5, 4), 0);
    expect(guide.knots).toHaveLength(4);
    expect(guide.row).toBe(0);
  });

  it('numbers knots in the direction the row is knotted', () => {
    const guide = rowGuide(doc(5, 4), 0);
    expect(guide.direction).toBe('ltr');
    expect(guide.knots.map((knot) => knot.position)).toEqual([1, 2, 3, 4]);
    const reversed = rowGuide(doc(5, 4), 1);
    expect(reversed.direction).toBe('rtl');
    expect(reversed.knots.map((knot) => knot.position)).toEqual([1, 2, 3, 4]);
    expect(reversed.knots[0].col).toBe(3);
    expect(reversed.knots[3].col).toBe(0);
  });

  it('reads each knot colour from the palette and reports a gap, not a colour', () => {
    const pattern = doc(5, 4);
    pattern.cells[0] = 1;
    pattern.cells[1] = EMPTY;
    const guide = rowGuide(pattern, 0);
    expect(guide.knots[0].hex).toBe('#A6494D');
    expect(guide.knots[0].code).toBe('347');
    expect(guide.knots[1].colour).toBe(EMPTY);
    expect(guide.knots[1].hex).toBeNull();
    expect(guide.gaps).toBe(1);
  });

  it('counts the threads a row needs, ignoring undecided knots', () => {
    const pattern = doc(5, 4);
    pattern.cells.set([1, 1, EMPTY, 0], 0);
    expect(rowGuide(pattern, 0).threads).toBe(2);
    pattern.cells.fill(EMPTY);
    expect(rowGuide(pattern, 0).threads).toBe(0);
  });

  it('marks the knot where the working thread changes', () => {
    const pattern = doc(5, 4);
    pattern.cells.set([1, 1, 0, 0], 0);
    const guide = rowGuide(pattern, 0);
    expect(guide.knots.map((knot) => knot.colourChange)).toEqual([true, false, true, false]);
  });

  it('clamps a row outside the pattern instead of returning nonsense', () => {
    expect(rowGuide(doc(5, 4), 99).row).toBe(3);
    expect(rowGuide(doc(5, 4), -4).row).toBe(0);
  });
});

describe('progress', () => {
  it('opens on the first unfinished row and finishes when every row is done', () => {
    const pattern = doc(5, 4);
    expect(firstOpenRow(pattern)).toBe(0);
    pattern.progress.rows[0] = 1;
    expect(firstOpenRow(pattern)).toBe(1);
    pattern.progress.rows.fill(1);
    expect(firstOpenRow(pattern)).toBe(-1);
    expect(rowsDone(pattern)).toBe(4);
  });

  it('undoes a finished row', () => {
    const store = new DocumentStore(doc(5, 4));
    store.apply(new RowProgressCommand(2, true));
    expect(store.doc.progress.rows[2]).toBe(1);
    expect(rowsDone(store.doc)).toBe(1);
    store.undo();
    expect(store.doc.progress.rows[2]).toBe(0);
    store.redo();
    expect(store.doc.progress.rows[2]).toBe(1);
  });
});
