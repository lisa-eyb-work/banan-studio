/* global document */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const [product, out] = process.argv.slice(2);
const PORT = 4256;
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
  width: 393,
  height: 852,
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
page.on('pageerror', (e) => console.log('pageerror:', e.message));
const openSheetRow = async (text) => {
  await page.evaluate(() => document.querySelector('.topbar__more')?.click());
  await new Promise((r) => setTimeout(r, 450));
  const hit = await page.evaluate((wanted) => {
    const row = [...document.querySelectorAll('.sheet__row')].find((b) =>
      (b.textContent || '').includes(wanted),
    );
    if (!row) return 'no row';
    row.click();
    return 'ok';
  }, text);
  await new Promise((r) => setTimeout(r, 800));
  return hit;
};
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 900));
if (product) {
  console.log('products:', await openSheetRow('المنتجات'));
  const opened = await page.evaluate((wanted) => {
    const card = [...document.querySelectorAll('.product')].find((c) =>
      (c.textContent || '').includes(wanted),
    );
    if (!card) return 'no card';
    card.querySelector('button')?.click();
    return 'opened';
  }, product);
  console.log('product:', opened);
  await new Promise((r) => setTimeout(r, 1000));
}
console.log('preview:', await openSheetRow('معاينة'));
const three = await page.evaluate(() => {
  const chip = [
    ...document.querySelectorAll('.preview__controls .chip, .preview__controls button'),
  ].find((b) => (b.textContent || '').includes('مجسّم'));
  if (!chip)
    return (
      'no 3d chip: ' +
      [...document.querySelectorAll('.preview__controls button')]
        .map((b) => b.textContent)
        .join('|')
    );
  chip.click();
  return 'clicked';
});
console.log('3d:', three);
await new Promise((r) => setTimeout(r, 3500));
const info = await page.evaluate(() => ({
  title: document.querySelector('.preview__head h2')?.textContent,
  stats: document.querySelector('.preview__stats')?.textContent ?? null,
  fallback: document.querySelector('.preview__stage--fallback')?.textContent ?? null,
  stage: (() => {
    const r = document.querySelector('.preview__stage')?.getBoundingClientRect();
    return r ? `${Math.round(r.width)}x${Math.round(r.height)}` : null;
  })(),
}));
console.log('info:', JSON.stringify(info));
await page.screenshot({ path: out });
console.log('shot', out);
await browser.close();
server.kill();
