import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = new URL('../dist/', import.meta.url).pathname;
const PORT = 8794;
const server = createServer(async (request, response) => {
  const url = new URL(request.url, `http://127.0.0.1:${PORT}`);
  const rel = normalize(url.pathname).replace(/^(\.\.[/\\])+/, '');
  for (const path of [join(ROOT, rel), join(ROOT, 'index.html')]) {
    try {
      const body = await readFile(path);
      response.writeHead(200, {
        'content-type':
          extname(path) === '.js'
            ? 'text/javascript'
            : extname(path) === '.css'
              ? 'text/css'
              : 'text/html; charset=utf-8',
      });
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
await page.setViewport({ width: 1280, height: 900 });
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 800));
const info = await page.evaluate(() => {
  const counts = Array.from(document.querySelectorAll('.swatch__count')).map((el) => ({
    text: el.textContent,
    codes: Array.from(el.textContent).map((c) => c.codePointAt(0).toString(16)),
    dir: getComputedStyle(el.querySelector('span')).direction,
    bidi: getComputedStyle(el.querySelector('span')).unicodeBidi,
  }));
  const status = document.querySelector('.statusbar')?.textContent;
  return { counts, status };
});
console.log(JSON.stringify(info, null, 1));
await browser.close();
server.close();
