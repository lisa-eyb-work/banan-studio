/**
 * A minimal PDF writer for image pages.
 *
 * Why not a library: every page we produce is a JPEG at 2x, and the PDF that wraps them is about
 * 120 lines of well-specified structure. A dependency would add more bytes than the export it
 * serves, and this way the whole thing is testable byte for byte.
 */
export interface PdfImagePage {
  /** JPEG bytes, complete with the SOI/EOI markers. */
  jpeg: Uint8Array;
  /** Pixel dimensions of the image. */
  width: number;
  height: number;
}

export interface PdfOptions {
  /** Pixels per inch used to convert the image size into points. */
  dpi?: number;
}

const encoder = new TextEncoder();

function ascii(text: string): Uint8Array {
  return encoder.encode(text);
}

function concat(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

const pointsPerInch = 72;

export function buildImagePdf(pages: PdfImagePage[], options: PdfOptions = {}): Uint8Array {
  if (pages.length === 0) throw new Error('pdf: no pages');
  const dpi = options.dpi && options.dpi > 0 ? options.dpi : 192;

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;

  const push = (part: Uint8Array): void => {
    chunks.push(part);
    length += part.length;
  };
  const startObject = (number: number): void => {
    offsets[number] = length;
    push(ascii(`${number} 0 obj\n`));
  };
  const endObject = (): void => {
    push(ascii('endobj\n'));
  };

  push(ascii('%PDF-1.4\n'));
  // A binary comment marks the file as binary for tools that sniff the first line.
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const pageObjectNumbers = pages.map((_, index) => 3 + index * 3);

  startObject(1);
  push(ascii('<< /Type /Catalog /Pages 2 0 R >>\n'));
  endObject();

  startObject(2);
  push(
    ascii(
      `<< /Type /Pages /Kids [${pageObjectNumbers.map((n) => `${n} 0 R`).join(' ')}] /Count ${pages.length} >>\n`,
    ),
  );
  endObject();

  pages.forEach((page, index) => {
    const pageNumber = pageObjectNumbers[index];
    const contentNumber = pageNumber + 1;
    const imageNumber = pageNumber + 2;
    const widthPt = (page.width / dpi) * pointsPerInch;
    const heightPt = (page.height / dpi) * pointsPerInch;

    startObject(pageNumber);
    push(
      ascii(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${widthPt.toFixed(2)} ${heightPt.toFixed(2)}] ` +
          `/Resources << /XObject << /Im0 ${imageNumber} 0 R >> >> /Contents ${contentNumber} 0 R >>\n`,
      ),
    );
    endObject();

    const content = `q\n${widthPt.toFixed(2)} 0 0 ${heightPt.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
    startObject(contentNumber);
    push(ascii(`<< /Length ${content.length} >>\nstream\n`));
    push(ascii(content));
    push(ascii('endstream\n'));
    endObject();

    startObject(imageNumber);
    push(
      ascii(
        `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} ` +
          `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>\n` +
          'stream\n',
      ),
    );
    push(page.jpeg);
    push(ascii('\nendstream\n'));
    endObject();
  });

  const xrefOffset = length;
  const objectCount = 3 + pages.length * 3;
  const lines = [`xref\n0 ${objectCount}\n`, '0000000000 65535 f \n'];
  for (let number = 1; number < objectCount; number += 1) {
    lines.push(`${String(offsets[number] ?? 0).padStart(10, '0')} 00000 n \n`);
  }
  push(ascii(lines.join('')));
  push(ascii(`trailer\n<< /Size ${objectCount} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`));

  return concat(chunks);
}

/** Reads the xref table back: object number → byte offset. Used by the tests and by no one else. */
export function readXref(pdf: Uint8Array): Map<number, number> {
  const text = new TextDecoder('latin1').decode(pdf);
  // 'startxref' also contains 'xref', so match the table's own line.
  const marker = text.lastIndexOf('\nxref\n');
  const entries = new Map<number, number>();
  if (marker < 0) return entries;
  // First line after the keyword is the "0 N" header, then one line per object.
  const block = text.slice(marker + '\nxref\n'.length).split('\n');
  let number = 0;
  for (const line of block.slice(1)) {
    const match = /^(\d{10}) (\d{5}) ([nf])/.exec(line);
    if (!match) break;
    if (match[3] === 'n') entries.set(number, Number(match[1]));
    number += 1;
  }
  return entries;
}
