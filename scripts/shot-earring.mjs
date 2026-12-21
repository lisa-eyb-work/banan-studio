/* global document */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const PORT = 4202;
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
await page.setViewport({ width: 1280, height: 900 });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 900));
await page.evaluate(() => {
  [...document.querySelectorAll('button')]
    .find((b) => (b.textContent || '').includes('المنتجات'))
    ?.click();
});
await new Promise((r) => setTimeout(r, 900));
await page.screenshot({ path: '/downloads/products-2.png' });
// open the earring's coloured version (second card)
const opened = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('.product')];
  const card = cards.find((c) => (c.textContent || '').includes('حلق ورقة'));
  if (!card) return 'no card';
  card.querySelector('button')?.click();
  return 'clicked';
});
await new Promise((r) => setTimeout(r, 1400));
const info = await page.evaluate(() => ({
  title: document.querySelector('.projectbar input')?.value,
  body: document.body.innerText.slice(0, 120),
}));
console.log('open:', opened, JSON.stringify(info).slice(0, 200));
await page.screenshot({ path: '/downloads/earring-open.png' });
// The blank template, same size, opened the same way.
await page.evaluate(() => {
  [...document.querySelectorAll('button')]
    .find((b) => (b.textContent || '').includes('المنتجات'))
    ?.click();
});
await new Promise((r) => setTimeout(r, 700));
await page.evaluate(() => {
  const card = [...document.querySelectorAll('.product')].find((c) =>
    (c.textContent || '').includes('حلق ورقة'),
  );
  const buttons = card ? [...card.querySelectorAll('button')] : [];
  buttons[1]?.click();
});
await new Promise((r) => setTimeout(r, 1200));
await page.screenshot({ path: '/downloads/earring-blank.png' });
console.log('blank shot done');
await browser.close();
server.kill();
