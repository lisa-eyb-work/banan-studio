import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = new URL('../dist/', import.meta.url).pathname;
const PORT = 8795;
const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://127.0.0.1:${PORT}`);
  const rel = normalize(url.pathname).replace(/^(\.\.[/\\])+/, '');
  for (const path of [join(ROOT, rel), join(ROOT, 'index.html')]) {
    try {
      const body = await readFile(path);
      const type =
        extname(path) === '.js'
          ? 'text/javascript'
          : extname(path) === '.css'
            ? 'text/css'
            : extname(path) === '.woff2'
              ? 'font/woff2'
              : 'text/html; charset=utf-8';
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
page.on('console', (m) => console.log('console:', m.type(), m.text().slice(0, 300)));
page.on('pageerror', (e) => console.log('pageerror:', String(e).slice(0, 300)));
page.on('workercreated', (w) => {
  console.log('worker created', w.url());
  w.on('console', (m) => console.log('worker console:', m.text().slice(0, 200)));
});
page.on('workerdestroyed', () => console.log('worker destroyed'));
await page.setViewport({ width: 1280, height: 900 });
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 800));
const buttons = await page.$$eval('button', (n) => n.map((b) => b.textContent));
const idx = buttons.findIndex((l) => l && l.trim() === 'نص');
const nodes = await page.$$('button');
await nodes[idx].click();
await new Promise((r) => setTimeout(r, 6000));
const state = await page.evaluate(() => ({
  status: document.querySelector('.preview__status')?.textContent ?? null,
  meta: document.querySelector('.preview__meta')?.textContent ?? null,
  guard: document.querySelector('.guard')?.textContent ?? null,
  canvas: (() => {
    const c = document.querySelector('.preview__canvas');
    return c ? `${c.width}x${c.height}` : null;
  })(),
}));
console.log('state', JSON.stringify(state));
await browser.close();
server.close();
