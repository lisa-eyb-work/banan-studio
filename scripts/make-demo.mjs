import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import puppeteer from 'puppeteer-core';
import { patternPng } from './png.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const PORT = 8791;
const WIDTH = 51;
const HEIGHT = 71;
const WORD_WIDTH = 41;

// The demo palette is the logo's own watercolour set: cream paper, indigo ink, turquoise
// frame, and the rose/orange/mint accents used for the small motifs.
const PALETTE = [
  { code: 'A', name: 'ورق كريمي', hex: '#F4EEE0' },
  { code: 'B', name: 'نيلي', hex: '#33538C' },
  { code: 'C', name: 'تركواز', hex: '#1F9699' },
  { code: 'D', name: 'وردي', hex: '#D5687B' },
  { code: 'E', name: 'برتقالي', hex: '#DA8944' },
  { code: 'F', name: 'نعناعي', hex: '#69BEA2' },
  { code: 'G', name: 'نيلي فاتح', hex: '#5C77A8' },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};

async function serve() {
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, `http://127.0.0.1:${PORT}`);
    const rel = normalize(url.pathname).replace(/^(\.\.[/\\])+/, '');
    const candidates = [join(ROOT, rel), join(ROOT, 'public', rel)];
    for (const path of candidates) {
      try {
        const body = await readFile(path);
        response.writeHead(200, {
          'content-type': MIME[extname(path)] ?? 'application/octet-stream',
        });
        response.end(body);
        return;
      } catch {
        // try the next root
      }
    }
    response.writeHead(404);
    response.end('not found');
  });
  await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));
  return server;
}

function compose(mask) {
  const cells = new Uint16Array(WIDTH * HEIGHT).fill(0xffff);
  const set = (col, row, index) => {
    if (col < 0 || row < 0 || col >= WIDTH || row >= HEIGHT) return;
    cells[row * WIDTH + col] = index;
  };

  // Ground: warm ivory over the whole piece, so the chart reads as a finished object.
  for (let row = 0; row < HEIGHT; row += 1)
    for (let col = 0; col < WIDTH; col += 1) set(col, row, 0);

  // Frame: one turquoise ring, a cream breathing space, then a dashed orange rule.
  for (let row = 0; row < HEIGHT; row += 1) {
    for (let col = 0; col < WIDTH; col += 1) {
      const edge = Math.min(row, col, HEIGHT - 1 - row, WIDTH - 1 - col);
      if (edge === 0) set(col, row, 2);
      else if (edge === 3) set(col, row, (col + row) % 3 === 0 ? 4 : 0);
    }
  }

  // Small motifs, stamped as beads: hearts, stars and leaves from the logo.
  const stamp = (pattern, col, row, index) => {
    pattern.forEach((line, dy) => {
      [...line].forEach((mark, dx) => {
        if (mark === 'X') set(col + dx, row + dy, index);
      });
    });
  };
  const HEART = ['.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..'];
  const STAR = ['..X..', '.XXX.', 'XXXXX', '.XXX.', '..X..'];
  const LEAF = ['..XX', '.XXX', 'XXXX', 'XXX.', '.X..'];

  stamp(HEART, 7, 9, 3);
  stamp(HEART, 39, 9, 3);
  stamp(HEART, 7, 56, 3);
  stamp(HEART, 39, 56, 3);
  stamp(STAR, 13, 5, 4);
  stamp(STAR, 24, 5, 4);
  stamp(STAR, 35, 5, 4);
  stamp(STAR, 13, 63, 4);
  stamp(STAR, 24, 63, 4);
  stamp(STAR, 35, 63, 4);
  stamp(LEAF, 4, 31, 5);
  stamp(LEAF, 45, 31, 5);
  stamp(LEAF, 4, 40, 5);
  stamp(LEAF, 45, 40, 5);

  // The word: 37 beads wide, centred on the piece, in ink with a gold one-cell outline.
  const wordWidth = mask.width;
  const wordHeight = mask.height;
  const startCol = Math.round((WIDTH - wordWidth) / 2);
  const startRow = Math.round(35 - wordHeight / 2);
  const at = (col, row) => {
    const x = col - startCol;
    const y = row - startRow;
    if (x < 0 || y < 0 || x >= wordWidth || y >= wordHeight) return 0;
    return mask.data[y * wordWidth + x];
  };
  for (let row = startRow - 1; row <= startRow + wordHeight; row += 1) {
    for (let col = startCol - 1; col <= startCol + wordWidth; col += 1) {
      if (at(col, row) === 1) {
        set(col, row, 1);
      } else {
        // A one-cell halo under the word: at this bead count the joins are one cell wide, and
        // the halo is what keeps the word readable on the chart (R-TXT-6 outline).
        let near = 0;
        for (let dy = -1; dy <= 1 && near === 0; dy += 1)
          for (let dx = -1; dx <= 1 && near === 0; dx += 1)
            if (at(col + dx, row + dy) === 1) near = 1;
        if (near === 1) set(col, row, 6);
      }
    }
  }

  return cells;
}

function toRuns(cells, row) {
  const runs = [];
  let value = cells[row * WIDTH];
  let length = 1;
  for (let col = 1; col < WIDTH; col += 1) {
    const next = cells[row * WIDTH + col];
    if (next === value) length += 1;
    else {
      runs.push([value, length]);
      value = next;
      length = 1;
    }
  }
  runs.push([value, length]);
  return runs;
}

const server = await serve();
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${PORT}/scripts/demo.html`, { waitUntil: 'networkidle0' });
  await page.waitForFunction('window.__ready === true || window.__error', { timeout: 20000 });
  const error = await page.evaluate('window.__error ?? null');
  if (error) throw new Error(error);
  /* global window */
  const mask = await page.evaluate((request) => window.bananRasterize(request), {
    text: 'بنان',
    family: 'Cairo',
    weight: 900,
    widthBeads: WORD_WIDTH,
    pxPerBead: 12,
    threshold: 0.3,
  });
  const cells = compose(mask);
  const rows = [];
  for (let row = 0; row < HEIGHT; row += 1)
    rows.push({ offset: 0, count: WIDTH, runs: toRuns(cells, row) });
  const project = {
    schemaVersion: 1,
    app: { name: 'banan-studio', version: '0.3.0' },
    project: {
      id: 'demo-banan',
      name: 'بنان',
      createdAt: '2026-12-21T00:00:00.000Z',
      updatedAt: '2026-12-21T00:00:00.000Z',
      stitch: 'loom',
      width: WIDTH,
      height: HEIGHT,
      beadMm: 1.6,
      startSide: 'right',
      firstRowAt: 'bottom',
      currency: 'EGP',
      wastePct: 10,
      extraCostsMinor: 0,
      numerals: 'arabic',
    },
    beadTypes: [
      {
        id: 'demo-bt1',
        label: 'خرز زجاجي ١١/٠',
        sizeMm: 1.6,
        priceBasis: 'per_pack',
        unitPriceMinor: 4500,
        packSize: 500,
        currency: 'EGP',
      },
    ],
    palette: PALETTE.map((entry, index) => ({
      id: `demo-p${index}`,
      code: entry.code,
      name: entry.name,
      hex: entry.hex,
      beadTypeId: 'demo-bt1',
      symbol: String.fromCharCode(65 + index),
    })),
    grid: { encoding: 'rle', rows },
    progress: { encoding: 'rle', rows: [[0, 12]] },
  };
  // The mask is also a test fixture: orientation and clipping are checked in CI without a browser.
  await mkdir(join(ROOT, 'tests/fixtures/text'), { recursive: true });
  await writeFile(
    join(ROOT, 'tests/fixtures/text/banan-mask.json'),
    `${JSON.stringify({ text: 'بنان', font: 'Cairo', weight: 900, widthBeads: WORD_WIDTH, threshold: 0.3, width: mask.width, height: mask.height, data: mask.data }, null, 2)}\n`,
  );
  await mkdir(join(ROOT, 'src/data'), { recursive: true });
  await writeFile(
    join(ROOT, 'src/data/demo-pattern.json'),
    `${JSON.stringify(project, null, 2)}\n`,
  );
  const png = patternPng({ width: WIDTH, height: HEIGHT, cells, palette: PALETTE }, { cell: 10 });
  await writeFile(join(ROOT, '.demo/preview.png'), png);
  await writeFile('/downloads/demo-preview.png', png);
  console.log(
    `word mask ${mask.width}x${mask.height} at k=${mask.pxPerBead}, fontSize=${mask.fontSizePx.toFixed(1)}px`,
  );
  console.log('wrote src/data/demo-pattern.json and .demo/preview.png');
} finally {
  await browser.close();
  server.close();
}
