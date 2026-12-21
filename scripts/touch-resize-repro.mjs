/* global document */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const PORT = 4243;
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
await page.evaluate(() => {
  [...document.querySelectorAll('button')]
    .find((b) => (b.textContent || '').includes('المنتجات'))
    ?.click();
});
await new Promise((r) => setTimeout(r, 700));
await page.evaluate(() => {
  const c = [...document.querySelectorAll('.product')].find((x) =>
    (x.textContent || '').includes('سوار بنان'),
  );
  c?.querySelector('button')?.click();
});
await new Promise((r) => setTimeout(r, 1200));
await page.evaluate(() => {
  [...document.querySelectorAll('button')]
    .find((b) => (b.textContent || '').includes('تحريك'))
    ?.click();
});

const cdp = await page.createCDPSession();
const touch = async (type, pts) =>
  cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: pts.map((p, i) => ({ x: p.x, y: p.y, id: i + 1 })),
  });

await touch('touchStart', [{ x: 200, y: 400 }]);
for (let i = 1; i <= 6; i += 1) {
  await touch('touchMove', [{ x: 200, y: 400 + i * 20 }]);
  await new Promise((r) => setTimeout(r, 16));
}
// the browser chrome collapses mid-gesture on a real phone: the app gets taller while the finger moves
await page.setViewport({
  width: 390,
  height: 760,
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await new Promise((r) => setTimeout(r, 120));
for (let i = 7; i <= 14; i += 1) {
  await touch('touchMove', [{ x: 200, y: 400 + i * 20 }]);
  await new Promise((r) => setTimeout(r, 16));
}
await touch('touchEnd', []);
await new Promise((r) => setTimeout(r, 400));

const dump = await page.evaluate(() =>
  [...document.querySelectorAll('canvas')].map((c) => {
    const r = c.getBoundingClientRect();
    return {
      cls: c.className,
      buffer: `${c.width}x${c.height}`,
      css: `${Math.round(r.width)}x${Math.round(r.height)}`,
      style: `${c.style.width} x ${c.style.height}`,
    };
  }),
);
console.log('canvases:', JSON.stringify(dump));
await page.screenshot({ path: '/downloads/touch-resize.png' });
console.log('shot /downloads/touch-resize.png');
await browser.close();
server.kill('SIGKILL');
