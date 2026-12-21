import { describe, expect, it } from 'vitest';
import { ImportFailure } from '../../src/core/io/errors';
import { projectFileName, readProjectFile } from '../../src/core/persistence/transfer';
import { LIMITS, createDocument } from '../../src/core/model/document';
import { serialiseProjectText } from '../../src/core/io/serialize';

function fakeFile(text: string, size = text.length): File {
  return { size, text: async () => text } as unknown as File;
}

describe('project files', () => {
  it('names the file from the project, with a date and the .banan.json suffix', () => {
    const doc = createDocument({ name: 'Banan Studio', width: 10, height: 10 });
    expect(projectFileName(doc, new Date(2026, 11, 21))).toBe('banan-studio-2026-12-21.banan.json');
  });

  it('falls back to a plain name when the project name has no latin letters', () => {
    const doc = createDocument({ name: 'بنان', width: 10, height: 10 });
    expect(projectFileName(doc, new Date(2026, 0, 5))).toBe('banan-2026-01-05.banan.json');
  });

  it('refuses a file over the size cap without reading it', async () => {
    let read = false;
    const file = {
      size: LIMITS.maxFileBytes + 1,
      text: async () => {
        read = true;
        return '{}';
      },
    } as unknown as File;
    await expect(readProjectFile(file)).rejects.toBeInstanceOf(ImportFailure);
    expect(read).toBe(false);
  });

  it('round-trips a project through the file format', async () => {
    const doc = createDocument({ name: 'Round trip', width: 12, height: 9 });
    const parsed = await readProjectFile(fakeFile(serialiseProjectText(doc)));
    expect(parsed.width).toBe(12);
    expect(parsed.height).toBe(9);
    expect(parsed.name).toBe('Round trip');
  });

  it('rejects a file that is not a project', async () => {
    await expect(readProjectFile(fakeFile('{"hello":1}'))).rejects.toBeInstanceOf(ImportFailure);
  });
});
