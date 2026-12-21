/**
 * Builds the knot-bracelet demo: a 17-knot-wide, 87-row alpha bracelet with three threads,
 * the same diamond chain the reference product shows. Written as a real project file so it
 * opens through the same import path every user file takes.
 */
import { writeFileSync } from 'node:fs';

const WIDTH = 17;
const HEIGHT = 87;

// Thread palette: the two working colours plus the background thread.
const PALETTE = [
  { id: 'knot-p0', code: '3866', name: 'بيج كريمي', hex: '#FAF6F0', symbol: 'A' },
  { id: 'knot-p1', code: '347', name: 'سالمون غامق', hex: '#BF2D2D', symbol: 'B' },
  { id: 'knot-p2', code: '820', name: 'أزرق ملكي غامق', hex: '#0E365C', symbol: 'C' },
];

const BACKGROUND = 0;
const RED = 1;
const NAVY = 2;

const cells = new Uint16Array(WIDTH * HEIGHT).fill(BACKGROUND);

const at = (row, col) => row * WIDTH + col;
const set = (row, col, value) => {
  if (row < 0 || row >= HEIGHT || col < 0 || col >= WIDTH) return;
  cells[at(row, col)] = value;
};

// Edge cords: two knots of navy down each side, the way an alpha bracelet is bordered.
for (let row = 0; row < HEIGHT; row += 1) {
  set(row, 0, NAVY);
  set(row, 1, NAVY);
  set(row, WIDTH - 1, NAVY);
  set(row, WIDTH - 2, NAVY);
}

// A diamond chain: six diamonds, each 14 rows tall, centred on the width.
const centre = (WIDTH - 1) / 2;
for (let index = 0; index < 6; index += 1) {
  const top = 4 + index * 14;
  for (let row = 0; row < 14; row += 1) {
    const y = top + row;
    const half = row <= 7 ? row : 14 - row;
    for (let col = 0; col <= half; col += 1) {
      set(y, centre - col, RED);
      set(y, centre + col, RED);
    }
  }
}

// Every row is knotted edge to edge: an alpha bracelet has no gaps.
const rows = [];
for (let row = 0; row < HEIGHT; row += 1) {
  const runs = [];
  let current = cells[at(row, 0)];
  let length = 1;
  for (let col = 1; col < WIDTH; col += 1) {
    const value = cells[at(row, col)];
    if (value === current) {
      length += 1;
    } else {
      runs.push([current, length]);
      current = value;
      length = 1;
    }
  }
  runs.push([current, length]);
  rows.push({ offset: 0, count: WIDTH, runs });
}

const file = {
  schemaVersion: 1,
  app: { name: 'banan-studio', version: '0.4.0' },
  project: {
    id: 'demo-bracelet',
    name: 'بنان',
    createdAt: '2026-12-21T00:00:00.000Z',
    updatedAt: '2026-12-21T00:00:00.000Z',
    stitch: 'knots',
    width: WIDTH,
    height: HEIGHT,
    beadMm: 1.2,
    startSide: 'right',
    firstRowAt: 'bottom',
    currency: 'EGP',
    wastePct: 0,
    extraCostsMinor: 0,
    numerals: 'arabic',
  },
  beadTypes: [],
  palette: PALETTE,
  grid: { encoding: 'rle', rows },
};

writeFileSync('/tmp/banan/src/data/bracelet-pattern.json', JSON.stringify(file, null, 2) + '\n');
console.log('bracelet demo written', WIDTH, 'x', HEIGHT);
