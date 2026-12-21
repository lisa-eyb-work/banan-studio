/* global document */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const server = spawn('npx', ['vite', 'preview', '--port', '4181', '--strictPort'], {
  cwd: '/tmp/banan',
  stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 3500));
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox'],
});
const phone = await browser.newPage();
await phone.setBypassServiceWorker(true);
await phone.setViewport({
  width: 390,
  height: 844,
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await phone.goto('http://localhost:4181/', { waitUntil: 'networkidle0' });
const open = await phone.$$('.tool--sheet');
if (open.length) {
  await open[0].click();
  await new Promise((r) => setTimeout(r, 500));
}
const counts = await phone.evaluate(() =>
  [...document.querySelectorAll('.swatch__count')].map((n) => n.textContent),
);
console.log(JSON.stringify(counts));
await browser.close();
server.kill('SIGKILL');
