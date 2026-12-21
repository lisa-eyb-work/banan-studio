import { readFile, writeFile } from 'node:fs/promises';
import { encodePng } from '/tmp/banan/scripts/png.mjs';
const m = JSON.parse(await readFile('/tmp/banan/tests/fixtures/text/banan-mask.json', 'utf8'));
const cell = 24;
const W = m.width * cell,
  H = m.height * cell;
const rgba = Buffer.alloc(W * H * 4, 255);
for (let gy = 0; gy < m.height; gy++)
  for (let gx = 0; gx < m.width; gx++) {
    if (!m.data[gy * m.width + gx]) continue;
    for (let y = gy * cell; y < (gy + 1) * cell; y++)
      for (let x = gx * cell; x < (gx + 1) * cell; x++) {
        const i = (y * W + x) * 4;
        rgba[i] = 0x33;
        rgba[i + 1] = 0x53;
        rgba[i + 2] = 0x8c;
      }
  }
await writeFile('/downloads/banan-word.png', encodePng(W, H, rgba));
console.log('ok');
