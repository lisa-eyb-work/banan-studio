/* global document */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const PORT = 4254;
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
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 900));

// Phone: products live behind the "…" sheet.
await page.evaluate(() => document.querySelector('.topbar__more')?.click());
await new Promise((r) => setTimeout(r, 500));
const viaSheet = await page.evaluate(() => {
  const row = [...document.querySelectorAll('.sheet__row')].find((b) =>
    (b.textContent || '').includes('المنتجات'),
  );
  if (!row)
    return (
      'no row: ' +
      [...document.querySelectorAll('.sheet__row')].map((b) => b.textContent).join(' | ')
    );
  row.click();
  return 'sheet ok';
});
console.log('open:', viaSheet);
await new Promise((r) => setTimeout(r, 800));
const opened = await page.evaluate(() => {
  const card = [...document.querySelectorAll('.product')].find((c) =>
    (c.textContent || '').includes('إسورة عريضة'),
  );
  if (!card)
    return (
      'no card: ' +
      [...document.querySelectorAll('.product')].map((c) => c.textContent.slice(0, 20)).join(' | ')
    );
  card.querySelector('button')?.click();
  return 'opened';
});
console.log('product:', opened);
await new Promise((r) => setTimeout(r, 1200));
const state = await page.evaluate(() => ({
  name: document.querySelector('.topbar__project')?.textContent,
  chip: document.querySelector('.quickbar__pos')?.textContent,
  canvas: (() => {
    const r = document.querySelector('.canvas-host')?.getBoundingClientRect();
    return r ? { w: Math.round(r.width), h: Math.round(r.height) } : null;
  })(),
}));
console.log('state:', JSON.stringify(state));
await page.screenshot({ path: '/downloads/beads-393x852.png' });
await page.screenshot({
  path: '/downloads/beads-393-bottom.png',
  clip: { x: 0, y: 852 - 150, width: 393, height: 150 },
});
await page.screenshot({
  path: '/downloads/beads-393-zoom.png',
  clip: { x: 40, y: 220, width: 320, height: 260 },
});
await browser.close();
server.kill();
