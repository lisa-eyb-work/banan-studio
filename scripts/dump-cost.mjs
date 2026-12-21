/* global document */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const server = spawn('npx', ['vite', 'preview', '--port', '4179', '--strictPort'], {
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
await page.goto('http://localhost:4179/', { waitUntil: 'networkidle0' });

const palette = await page.evaluate(() =>
  [...document.querySelectorAll('.swatch__count')].map((n) => n.textContent),
);

await page.evaluate(() =>
  [...document.querySelectorAll('button')]
    .find((b) => b.textContent?.trim() === 'التكلفة')
    ?.click(),
);
await new Promise((r) => setTimeout(r, 600));

const data = await page.evaluate(() => ({
  total: document.querySelector('.cost-total')?.textContent,
  hints: [...document.querySelectorAll('.field__hint')].map((n) => n.textContent),
  lines: [...document.querySelectorAll('.cost-line')].map((n) =>
    n.textContent?.replace(/\s+/g, ' '),
  ),
  types: [...document.querySelectorAll('.type-line')].map((n) =>
    n.textContent?.replace(/\s+/g, ' '),
  ),
  beads: document.querySelectorAll('.stat dd')[0]?.textContent,
}));

console.log(JSON.stringify({ ...data, palette }, null, 1));
await browser.close();
server.kill('SIGKILL');
