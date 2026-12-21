/* global document, window */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const PORT = 4241;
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
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 900));

// open the knot bracelet so the palette matches the report
await page.evaluate(() => {
  [...document.querySelectorAll('button')]
    .find((b) => (b.textContent || '').includes('المنتجات'))
    ?.click();
});
await new Promise((r) => setTimeout(r, 700));
await page.evaluate(() => {
  const card = [...document.querySelectorAll('.product')].find((c) =>
    (c.textContent || '').includes('سوار بنان'),
  );
  card?.querySelector('button')?.click();
});
await new Promise((r) => setTimeout(r, 1200));

// pick the move tool (تحريك)
const tool = await page.evaluate(() => {
  const button = [...document.querySelectorAll('button')].find((b) =>
    (b.textContent || '').includes('تحريك'),
  );
  if (!button) return 'no move tool';
  button.click();
  return 'move tool';
});
console.log('tool:', tool);

const cdp = await page.createCDPSession();
const touch = async (type, points) => {
  await cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: points.map((p, i) => ({ x: p.x, y: p.y, id: i + 1 })),
  });
};
const drag = async (from, to, steps = 12) => {
  await touch('touchStart', [from]);
  for (let i = 1; i <= steps; i += 1) {
    await touch('touchMove', [
      { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps },
    ]);
    await new Promise((r) => setTimeout(r, 16));
  }
  await touch('touchEnd', []);
  await new Promise((r) => setTimeout(r, 200));
};

await page.screenshot({ path: '/downloads/touch-before-drag.png' });
await drag({ x: 200, y: 400 }, { x: 214, y: 448 });
await drag({ x: 214, y: 448 }, { x: 196, y: 402 });

const state = await page.evaluate(() => {
  const canvases = [...document.querySelectorAll('canvas')].map((c) => {
    const r = c.getBoundingClientRect();
    return {
      cls: c.className,
      buffer: `${c.width}x${c.height}`,
      css: `${Math.round(r.width)}x${Math.round(r.height)}`,
      style: `${c.style.width} x ${c.style.height}`,
      dpr: window.devicePixelRatio,
    };
  });
  return canvases;
});
console.log('canvases:', JSON.stringify(state, null, 1));
await page.screenshot({ path: '/downloads/touch-after.png' });
console.log('shot /downloads/touch-after.png');
await browser.close();
server.kill('SIGKILL');
