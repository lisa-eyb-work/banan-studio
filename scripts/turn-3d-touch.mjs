/* global document */
/** Turn the 3D model with a real touch drag and prove the picture changed. */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const PORT = 4251;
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
await page.setViewport({
  width: 390,
  height: 800,
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 900));
const tap = async (text) => {
  const ok = await page.evaluate((needle) => {
    const el = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes(needle),
    );
    if (!el) return false;
    el.click();
    return true;
  }, text);
  await new Promise((r) => setTimeout(r, 700));
  return ok;
};
await tap('المنتجات');
await page.evaluate(() => {
  const card = [...document.querySelectorAll('.product')].find((c) =>
    (c.textContent ?? '').includes('تشوكر'),
  );
  card?.querySelector('button')?.click();
});
await new Promise((r) => setTimeout(r, 1200));
await tap('معاينة');
await tap('3D');
await new Promise((r) => setTimeout(r, 2500));

const box = await page.evaluate(() => {
  const stage = document.querySelector('.preview__stage--3d');
  const r = stage.getBoundingClientRect();
  return {
    x: Math.round(r.x),
    y: Math.round(r.y),
    width: Math.round(r.width),
    height: Math.round(r.height),
  };
});
await page.screenshot({ path: '/downloads/turn-before.png', clip: box });

const cdp = await page.createCDPSession();
const touch = (type, points) =>
  cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: points.map((p, i) => ({ x: p.x, y: p.y, id: i + 1 })),
  });
const cx = box.x + box.width / 2;
const cy = box.y + box.height / 2;
await touch('touchStart', [{ x: cx - 80, y: cy }]);
for (let i = 1; i <= 10; i += 1) {
  await touch('touchMove', [{ x: cx - 80 + i * 16, y: cy }]);
  await new Promise((r) => setTimeout(r, 16));
}
await touch('touchEnd', []);
await new Promise((r) => setTimeout(r, 600));
await page.screenshot({ path: '/downloads/turn-after.png', clip: box });
console.log('shot', JSON.stringify(box));
await browser.close();
server.kill('SIGKILL');
