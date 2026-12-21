/* global document, window, PointerEvent */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const PORT = 4259;
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  cwd: '/tmp/banan',
  stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 3500));
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
await page.setBypassServiceWorker(true);
await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 800));
const tap = async (fn, arg) => {
  await page.evaluate(fn, arg);
  await new Promise((r) => setTimeout(r, 600));
};
await page.evaluate(() => document.querySelector('.topbar__more')?.click());
await new Promise((r) => setTimeout(r, 400));
await tap(() =>
  [...document.querySelectorAll('.sheet__row')]
    .find((b) => (b.textContent || '').includes('المنتجات'))
    ?.click(),
);
await tap(() => {
  const card = [...document.querySelectorAll('.product')].find((c) =>
    (c.textContent || '').includes('حلق هلال'),
  );
  card?.querySelector('button')?.click();
});
await page.evaluate(() => document.querySelector('.topbar__more')?.click());
await new Promise((r) => setTimeout(r, 400));
await tap(() =>
  [...document.querySelectorAll('.sheet__row')]
    .find((b) => (b.textContent || '').includes('معاينة'))
    ?.click(),
);
await tap(() =>
  [...document.querySelectorAll('.preview__controls button')]
    .find((b) => (b.textContent || '').includes('مجسّم'))
    ?.click(),
);
await new Promise((r) => setTimeout(r, 2600));
// One finger drags the piece: the hanger should swing and then settle.
await page.evaluate(() => {
  const canvas = document.querySelector('.preview__stage canvas');
  const r = canvas.getBoundingClientRect();
  const send = (type, x, y) =>
    canvas.dispatchEvent(
      new PointerEvent(type, {
        pointerId: 1,
        pointerType: 'touch',
        isPrimary: true,
        clientX: x,
        clientY: y,
        bubbles: true,
        buttons: type === 'pointerup' ? 0 : 1,
      }),
    );
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height * 0.62;
  send('pointerdown', cx, cy);
  for (let i = 1; i <= 12; i += 1) send('pointermove', cx + i * 8, cy);
  send('pointerup', cx + 96, cy);
});
await new Promise((r) => setTimeout(r, 120));
await page.screenshot({ path: '/downloads/ear-swing.png' });
console.log('swing shot done');
await browser.close();
server.kill();
