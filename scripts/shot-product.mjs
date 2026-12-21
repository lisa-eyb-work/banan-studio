/* global document */
/** Opens one catalogue product and screenshots it: node scripts/shot-product.mjs "تشوكر عنابي" out */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const name = process.argv[2] ?? 'حلق ورقة';
const out = process.argv[3] ?? '/downloads/product.png';
const blank = process.argv[4] === 'blank';
const PORT = 4203;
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
await page.setViewport({ width: 1280, height: 900 });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 900));
await page.evaluate(() => {
  [...document.querySelectorAll('button')]
    .find((b) => (b.textContent || '').includes('المنتجات'))
    ?.click();
});
await new Promise((r) => setTimeout(r, 800));
const opened = await page.evaluate(
  (label, wantBlank) => {
    const card = [...document.querySelectorAll('.product')].find((c) =>
      (c.textContent || '').includes(label),
    );
    if (!card) return 'no card';
    const buttons = [...card.querySelectorAll('button')];
    (wantBlank ? buttons[1] : buttons[0])?.click();
    return 'ok';
  },
  name,
  blank,
);
await new Promise((r) => setTimeout(r, 1500));
const counts = await page.evaluate(() =>
  document.body.innerText
    .split('\n')
    .filter((l) => /^[٠-٩]{1,5}$/.test(l.trim()))
    .slice(0, 4),
);
console.log(opened, JSON.stringify(counts));
await page.screenshot({ path: out });
await browser.close();
server.kill();
