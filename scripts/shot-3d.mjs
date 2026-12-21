/* global document */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const [product, out] = process.argv.slice(2);
const PORT = 4231;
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
await page.setViewport({ width: 1280, height: 900 });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
page.on('console', (m) => {
  const text = m.text();
  if (text.toLowerCase().includes('webgl') || text.includes('3D')) console.log('console:', text);
});
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 900));

if (product) {
  await page.evaluate(() => {
    [...document.querySelectorAll('button')]
      .find((b) => (b.textContent || '').includes('المنتجات'))
      ?.click();
  });
  await new Promise((r) => setTimeout(r, 800));
  const opened = await page.evaluate((wanted) => {
    const card = [...document.querySelectorAll('.product')].find((c) =>
      (c.textContent || '').includes(wanted),
    );
    if (!card) return 'no card';
    card.querySelector('button')?.click();
    return 'opened';
  }, product);
  console.log('product:', opened);
  await new Promise((r) => setTimeout(r, 1200));
}

await page.evaluate(() => {
  [...document.querySelectorAll('button')]
    .find((b) => (b.textContent || '').includes('معاينة'))
    ?.click();
});
await new Promise((r) => setTimeout(r, 900));

const clicked = await page.evaluate(() => {
  const button = [...document.querySelectorAll('button')].find((b) =>
    (b.textContent || '').includes('3D'),
  );
  if (!button) return 'no 3d button';
  button.click();
  return 'clicked 3d';
});
console.log('3d:', clicked);
await new Promise((r) => setTimeout(r, 3000));
const info = await page.evaluate(() => ({
  stats: document.querySelector('.preview__stats')?.textContent ?? null,
  fallback: document.querySelector('.preview__stage--fallback')?.textContent ?? null,
}));
console.log('info:', JSON.stringify(info));
await page.screenshot({ path: out });
console.log('shot', out);
await browser.close();
server.kill('SIGKILL');
