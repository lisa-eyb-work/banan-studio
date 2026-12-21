/* global document, window */
/** Close-up of the bracelet's top and bottom edges, so the rim can be judged without guessing. */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const PORT = 4191;
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  cwd: '/tmp/banan',
  stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 3500));

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox'],
});
const page = await browser.newPage();
await page.setBypassServiceWorker(true);
await page.setViewport({
  width: 390,
  height: 844,
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
});
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 500));

await page.evaluate(() => {
  const open = [...document.querySelectorAll('button')].find((b) =>
    (b.textContent ?? '').includes('المزيد'),
  );
  open?.click();
});
await new Promise((r) => setTimeout(r, 400));
await page.evaluate(() => {
  const item = [...document.querySelectorAll('button')].find((b) =>
    (b.textContent ?? '').includes('معاينة السوار'),
  );
  item?.click();
});
await new Promise((r) => setTimeout(r, 900));

const box = await page.evaluate(() => {
  const canvas = document.querySelector('.preview__stage canvas');
  const rect = canvas?.getBoundingClientRect();
  return rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null;
});
if (!box) throw new Error('no preview canvas');

// The band is centred in the canvas; crop the middle third around each edge.
const bandTop = await page.evaluate(() => {
  const canvas = document.querySelector('.preview__stage canvas');
  const data = canvas?.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height);
  if (!data) return 0;
  const { width, height } = data;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 4) {
      const i = (y * width + x) * 4;
      const [r, g, b] = [data.data[i], data.data[i + 1], data.data[i + 2]];
      // The band's navy rim is far darker than the cream backdrop.
      if (r < 120 && g < 120 && b < 160) return y / (window.devicePixelRatio || 1);
    }
  }
  return 0;
});

const clipFor = (top) => ({
  x: box.x + 8,
  y: Math.max(0, box.y + top - 22),
  width: box.width - 16,
  height: 70,
});

await page.screenshot({ path: '/downloads/rim-top.png', clip: clipFor(bandTop) });
await page.screenshot({ path: '/downloads/rim-bottom.png', clip: clipFor(box.height * 0.62) });
await page.screenshot({ path: '/downloads/banan-preview-phone.png' });
console.log('bandTop', bandTop, 'canvas', box.width, box.height);

await browser.close();
server.kill('SIGKILL');
