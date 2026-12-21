/* global document */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const [name, out, blank] = process.argv.slice(2);
const PORT = 4211;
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
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 800));
await page.evaluate(() => {
  [...document.querySelectorAll('button')]
    .find((b) => (b.textContent || '').includes('المنتجات'))
    ?.click();
});
await new Promise((r) => setTimeout(r, 800));
const res = await page.evaluate(
  (wanted, wantBlank) => {
    const card = [...document.querySelectorAll('.product')].find((c) =>
      (c.textContent || '').includes(wanted),
    );
    if (!card) return 'no card';
    const buttons = [...card.querySelectorAll('button')];
    (wantBlank ? buttons[1] : buttons[0])?.click();
    return 'clicked';
  },
  name,
  blank === 'blank',
);
await new Promise((r) => setTimeout(r, 1500));
await page.screenshot({ path: out });
console.log(name, res, '->', out);
await browser.close();
server.kill();
