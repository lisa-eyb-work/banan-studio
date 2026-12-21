import { describe, expect, it } from 'vitest';
import { buildImagePdf, readXref } from '../../src/render/pdf';

/** A tiny but structurally valid JPEG header + payload + EOI, enough to be embedded. */
function fakeJpeg(size = 32): Uint8Array {
  const bytes = new Uint8Array(size);
  bytes.set([0xff, 0xd8, 0xff, 0xe0], 0);
  for (let i = 4; i < size - 2; i += 1) bytes[i] = i % 251;
  bytes.set([0xff, 0xd9], size - 2);
  return bytes;
}

const text = (pdf: Uint8Array): string => new TextDecoder('latin1').decode(pdf);

describe('image PDF', () => {
  it('writes a header, a catalog and one page per image', () => {
    const pdf = buildImagePdf([
      { jpeg: fakeJpeg(), width: 800, height: 600 },
      { jpeg: fakeJpeg(48), width: 800, height: 600 },
    ]);
    const body = text(pdf);
    expect(body.startsWith('%PDF-1.4')).toBe(true);
    expect(body).toContain('/Type /Catalog');
    expect(body).toContain('/Count 2');
    expect(body.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(body.match(/\/Type \/Page /g)).toHaveLength(2);
    expect(body.match(/DCTDecode/g)).toHaveLength(2);
  });

  it('points every xref entry at the object it names', () => {
    const pdf = buildImagePdf([{ jpeg: fakeJpeg(), width: 400, height: 400 }]);
    const entries = readXref(pdf);
    expect(entries.size).toBeGreaterThanOrEqual(5);
    for (const [number, offset] of entries) {
      const at = text(pdf.slice(offset, offset + 24));
      expect(at.startsWith(`${number} 0 obj`)).toBe(true);
    }
  });

  it('keeps the JPEG bytes intact inside the image stream', () => {
    const jpeg = fakeJpeg(64);
    const pdf = buildImagePdf([{ jpeg, width: 10, height: 10 }]);
    const marker = text(pdf).indexOf('/DCTDecode');
    const streamStart = text(pdf).indexOf('stream\n', marker) + 'stream\n'.length;
    expect(Array.from(pdf.slice(streamStart, streamStart + jpeg.length))).toEqual(Array.from(jpeg));
  });

  it('sizes the page from the image and the dpi', () => {
    const pdf = buildImagePdf([{ jpeg: fakeJpeg(), width: 1920, height: 960 }], { dpi: 192 });
    // 1920 px at 192 dpi = 10 in = 720 pt; 960 px = 5 in = 360 pt.
    expect(text(pdf)).toContain('/MediaBox [0 0 720.00 360.00]');
  });

  it('refuses to build an empty document', () => {
    expect(() => buildImagePdf([])).toThrow(/no pages/);
  });
});
