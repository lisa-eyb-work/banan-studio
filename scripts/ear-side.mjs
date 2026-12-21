/* global document */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const PORT = 4262;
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
const click = async (sel, text, wait = 700) => {
  const out = await page.evaluate(
    (s, t) => {
      const el = [...document.querySelectorAll(s)].find((b) => (b.textContent || '').includes(t));
      if (!el) return 'miss ' + t;
      el.click();
      return 'ok ' + t;
    },
    sel,
    text,
  );
  await new Promise((r) => setTimeout(r, wait));
  return out;
};
await page.evaluate(() => document.querySelector('.topbar__more')?.click());
await new Promise((r) => setTimeout(r, 400));
await click('.sheet__row', 'المنتجات');
await page.evaluate(() => {
  [...document.querySelectorAll('.product')]
    .find((c) => (c.textContent || '').includes('حلق هلال'))
    ?.querySelector('button')
    ?.click();
});
await new Promise((r) => setTimeout(r, 800));
await page.evaluate(() => document.querySelector('.topbar__more')?.click());
await new Promise((r) => setTimeout(r, 400));
await click('.sheet__row', 'معاينة');
await click('.preview__controls button', 'مجسّم');
await new Promise((r) => setTimeout(r, 2600));
await click('.preview__view button', 'جانبي', 900);
await page.screenshot({ path: '/downloads/ear-side.png' });
console.log('side shot');
await browser.close();
server.kill();
