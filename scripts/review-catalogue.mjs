/* global document, window */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const PORT = 4258;
const PRODUCTS = [
  ['سوار بنان', '01-banan'],
  ['إسورة عريضة', '02-wide'],
  ['إسورة موجة', '03-wave'],
  ['إسورة بشراشيب', '04-fringe'],
  ['تشوكر نجمة', '05-choker-star'],
  ['تشوكر عنابي', '06-choker-medallion'],
  ['عقد بمعلّقة', '07-necklace'],
  ['خاتم عنابي', '08-ring'],
  ['حلق ورقة', '09-earring-leaf'],
  ['حلق شيفرون', '10-earring-chevron'],
  ['حلق هلال', '11-earring-crescent'],
];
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
for (const [name, slug] of PRODUCTS) {
  const page = await browser.newPage();
  await page.setBypassServiceWorker(true);
  await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 800));
  const step = async (fn, arg) => {
    const out = await page.evaluate(fn, arg);
    await new Promise((r) => setTimeout(r, 700));
    return out;
  };
  await page.evaluate(() => document.querySelector('.topbar__more')?.click());
  await new Promise((r) => setTimeout(r, 400));
  await step(() => {
    [...document.querySelectorAll('.sheet__row')].find((b) => (b.textContent || '').includes('المنتجات'))?.click();
  });
  const card = await step((wanted) => {
    const el = [...document.querySelectorAll('.product')].find((c) => (c.textContent || '').includes(wanted));
    if (!el) return 'miss';
    el.querySelector('button')?.click();
    return 'ok';
  }, name);
  await page.evaluate(() => document.querySelector('.topbar__more')?.click());
  await new Promise((r) => setTimeout(r, 400));
  await step(() => {
    [...document.querySelectorAll('.sheet__row')].find((b) => (b.textContent || '').includes('معاينة'))?.click();
  });
  const three = await step(() => {
    const chip = [...document.querySelectorAll('.preview__controls button')].find((b) => (b.textContent || '').includes('مجسّم'));
    if (!chip) return 'no chip';
    chip.click();
    return 'ok';
  });
  await new Promise((r) => setTimeout(r, 2600));
  const info = await page.evaluate(() => ({
    title: document.querySelector('.preview__head h2')?.textContent,
    hint: document.querySelector('.preview__hint')?.textContent,
    stats: document.querySelector('.preview__stats')?.textContent ?? null,
    fallback: document.querySelector('.preview__stage--fallback')?.textContent ?? null,
    stage: (() => {
      const r = document.querySelector('.preview__stage')?.getBoundingClientRect();
      return r ? `${Math.round(r.width)}x${Math.round(r.height)}` : null;
    })(),
  }));
  const file = `/downloads/rev-${slug}.png`;
  await page.screenshot({ path: file });
  console.log(JSON.stringify({ name, slug, card, three, info, errors, file }));
  await page.close();
}
await browser.close();
server.kill();
