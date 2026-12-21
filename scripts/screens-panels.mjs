/* global document */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = new URL('../dist/', import.meta.url).pathname;
const PORT = 8797;
const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://127.0.0.1:${PORT}`);
  const rel = normalize(url.pathname).replace(/^(\.\.[/\\])+/, '');
  for (const path of [join(ROOT, rel), join(ROOT, 'index.html')]) {
    try {
      const body = await readFile(path);
      const type =
        {
          '.js': 'text/javascript',
          '.css': 'text/css',
          '.woff2': 'font/woff2',
          '.png': 'image/png',
          '.webp': 'image/webp',
          '.json': 'application/json',
          '.webmanifest': 'application/manifest+json',
        }[extname(path)] ?? 'text/html; charset=utf-8';
      response.writeHead(200, { 'content-type': type });
      response.end(body);
      return;
    } catch {
      /* next */
    }
  }
  response.writeHead(404);
  response.end();
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox'],
});
const page = await browser.newPage();
await page.setBypassServiceWorker(true);
await page.setViewport({ width: 1280, height: 900 });
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 700));

// Cost tab
const tabs = await page.$$('.tab');
await tabs[1].click();
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: '/downloads/banan-cost.png' });
console.log('cost', await page.evaluate(() => document.querySelector('.cost-total')?.textContent));

// Bead editor
await tabs[0].click();
await new Promise((r) => setTimeout(r, 300));
const edits = await page.$$('.swatch__edit');
await edits[0].click();
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: '/downloads/banan-bead.png' });
// Mobile: palette and cost as bottom sheets
const phone = await browser.newPage();
await phone.setBypassServiceWorker(true);
await phone.setViewport({
  width: 390,
  height: 844,
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await phone.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 800));
const toolButtons = await phone.$$('.tool--sheet');
if (toolButtons[0]) {
  await toolButtons[0].click();
  await new Promise((r) => setTimeout(r, 600));
  await phone.screenshot({ path: '/downloads/banan-phone-palette.png' });
}
await browser.close();
server.close();
