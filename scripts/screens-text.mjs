import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = new URL('../dist/', import.meta.url).pathname;
const PORT = 8796;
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
const labels = await page.$$eval('button', (n) => n.map((b) => b.textContent?.trim()));
const index = labels.findIndex((l) => l === 'نص');
const nodes = await page.$$('button');
await nodes[index].click();
await page.waitForSelector('.preview__canvas');
await new Promise((r) => setTimeout(r, 2500));
await page.screenshot({ path: '/downloads/banan-text-dialog.png' });

// Now ask for a width the guard should refuse.
await page.evaluate(() => {
  const input = document.querySelector('.field__number');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(input, '18');
  input.dispatchEvent(new Event('input', { bubbles: true }));
});
await new Promise((r) => setTimeout(r, 6000));
const state = await page.evaluate(() => ({
  guard: document.querySelector('.guard')?.textContent ?? null,
  disabled: document.querySelector('.primary-button[disabled]') !== null,
}));
console.log(JSON.stringify(state));
await page.screenshot({ path: '/downloads/banan-text-guard.png' });
await browser.close();
server.close();
