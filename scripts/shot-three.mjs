/* global document, window */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const PORT = 4263;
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
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 900));
const clickText = async (selector, text) => {
  const hit = await page.evaluate(
    (sel, wanted) => {
      const el = [...document.querySelectorAll(sel)].find((b) => (b.textContent || '').includes(wanted));
      if (!el) return 'miss ' + wanted;
      el.click();
      return 'ok ' + wanted;
    },
    selector,
    text,
  );
  await new Promise((r) => setTimeout(r, 700));
  return hit;
};
await page.evaluate(() => document.querySelector('.topbar__more')?.click());
await new Promise((r) => setTimeout(r, 400));
console.log(await clickText('.sheet__row', 'المنتجات'));
await new Promise((r) => setTimeout(r, 900));
const sizes = await page.evaluate(() =>
  [...document.querySelectorAll('.product')].map((card) => (card.textContent || '').replace(/\s+/g, ' ').trim()),
);
console.log(JSON.stringify(sizes.slice(0, 6)));
await page.screenshot({ path: '/downloads/three-products-393.png' });
for (const [name, file] of [
  ['حلق هلال', '/downloads/three-crescent-393.png'],
  ['تشوكر نجمة', '/downloads/three-star-393.png'],
  ['إسورة موجة', '/downloads/three-wave-393.png'],
]) {
  const opened = await page.evaluate((wanted) => {
    const el = [...document.querySelectorAll('.product')].find((c) => (c.textContent || '').includes(wanted));
    if (!el) return 'miss ' + wanted;
    el.querySelector('button')?.click();
    return 'ok ' + wanted;
  }, name);
  await new Promise((r) => setTimeout(r, 1200));
  const info = await page.evaluate(() => ({
    size: document.querySelector('.quickbar__pos')?.textContent ?? null,
    docW: document.documentElement.scrollWidth,
    winW: window.innerWidth,
  }));
  console.log(opened, JSON.stringify(info));
  await page.screenshot({ path: file });
  await page.evaluate(() => document.querySelector('.topbar__more')?.click());
  await new Promise((r) => setTimeout(r, 400));
  await clickText('.sheet__row', 'المنتجات');
  await new Promise((r) => setTimeout(r, 800));
}
await browser.close();
server.kill();
