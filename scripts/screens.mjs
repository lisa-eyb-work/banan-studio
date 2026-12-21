import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = new URL('../dist/', import.meta.url).pathname;
const PORT = 8792;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};

const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://127.0.0.1:${PORT}`);
  const rel = normalize(url.pathname).replace(/^(\.\.[/\\])+/, '');
  const candidates = [join(ROOT, rel), join(ROOT, 'index.html')];
  for (const path of candidates) {
    try {
      const body = await readFile(path);
      response.writeHead(200, {
        'content-type': MIME[extname(path)] ?? 'application/octet-stream',
      });
      response.end(body);
      return;
    } catch {
      // next candidate
    }
  }
  response.writeHead(404);
  response.end('not found');
});
await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--font-render-hinting=none',
    '--force-device-scale-factor=1',
  ],
});

const shots = [
  { name: 'desktop', width: 1280, height: 900, dpr: 1 },
  { name: 'phone', width: 390, height: 844, dpr: 2, mobile: true },
  { name: 'text-dialog', width: 1280, height: 900, dpr: 1, openText: true },
];

try {
  for (const shot of shots) {
    const page = await browser.newPage();
    await page.setBypassServiceWorker(true);
    await page.setViewport({
      width: shot.width,
      height: shot.height,
      deviceScaleFactor: shot.dpr,
      isMobile: Boolean(shot.mobile),
      hasTouch: Boolean(shot.mobile),
    });
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
    await page.waitForSelector('canvas', { timeout: 15000 });
    await new Promise((resolve) => setTimeout(resolve, 900));
    if (shot.openText) {
      const [button] = await page.$$('button');
      const buttons = await page.$$eval('button', (nodes) => nodes.map((node) => node.textContent));
      const index = buttons.findIndex((label) => label && label.trim() === 'نص');
      if (index >= 0) {
        const nodes = await page.$$('button');
        await nodes[index].click();
        await page.waitForSelector('.preview__canvas', { timeout: 15000 });
        await new Promise((resolve) => setTimeout(resolve, 2500));
      } else {
        console.log('text button not found', buttons.slice(0, 8));
      }
      void button;
    }
    const path = `/downloads/banan-${shot.name}.png`;
    await page.screenshot({ path });
    if (shot.name === 'desktop') {
      // Two close-ups at 2x so the numerals can be read without zooming a 1280 px screenshot.
      await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 2 });
      await new Promise((resolve) => setTimeout(resolve, 400));
      await page.screenshot({
        path: '/downloads/banan-status.png',
        clip: { x: 0, y: 858, width: 1280, height: 42 },
      });
      await page.screenshot({
        path: '/downloads/banan-palette.png',
        clip: { x: 0, y: 56, width: 300, height: 320 },
      });
    }
    console.log(`${shot.name}: ${path}${errors.length ? ' ERRORS: ' + errors.join(' | ') : ''}`);
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
