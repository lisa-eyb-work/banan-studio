/* global document */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const PORT = 4199;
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
await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 900));
const ok = await page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find((x) =>
    (x.textContent || '').includes('المنتجات'),
  );
  if (!b) return false;
  b.click();
  return true;
});
await new Promise((r) => setTimeout(r, 900));
const info = await page.evaluate(() => {
  const card = document.querySelector('.product');
  const canvas = document.querySelector('.product__thumb');
  return {
    opened: !!document.querySelector('.products__grid'),
    cards: document.querySelectorAll('.product').length,
    title: card ? card.querySelector('h3')?.textContent : null,
    thumb: canvas ? [canvas.width, canvas.height] : null,
    buttons: [...document.querySelectorAll('.product__actions button')].map((b) => b.textContent),
  };
});
console.log('open:', ok, JSON.stringify(info));
await page.screenshot({ path: '/downloads/banan-products.png' });
await browser.close();
server.kill();
