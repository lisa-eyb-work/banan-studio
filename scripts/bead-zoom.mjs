/* global document */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const PORT = 4255;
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
  width: 393,
  height: 852,
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 900));
await page.evaluate(() => document.querySelector('.topbar__more')?.click());
await new Promise((r) => setTimeout(r, 400));
await page.evaluate(() => {
  [...document.querySelectorAll('.sheet__row')]
    .find((b) => (b.textContent || '').includes('المنتجات'))
    ?.click();
});
await new Promise((r) => setTimeout(r, 700));
await page.evaluate(() => {
  [...document.querySelectorAll('.product')]
    .find((c) => (c.textContent || '').includes('إسورة عريضة'))
    ?.querySelector('button')
    ?.click();
});
await new Promise((r) => setTimeout(r, 900));
// Zoom in through the same zoom path a pinch uses (the desktop + button is in the DOM).
const zoomed = await page.evaluate(() => {
  const plus = [...document.querySelectorAll('.topbar__actions--desktop .ghost-button')].find((b) =>
    (b.getAttribute('aria-label') || '').includes('تكبير'),
  );
  if (!plus) return 'no zoom button';
  for (let i = 0; i < 5; i += 1) plus.click();
  return 'zoomed';
});
console.log('zoom:', zoomed);
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: '/downloads/beads-zoom-393.png' });
await page.screenshot({
  path: '/downloads/beads-zoom-393-bottom.png',
  clip: { x: 0, y: 852 - 150, width: 393, height: 150 },
});
await browser.close();
server.kill();
