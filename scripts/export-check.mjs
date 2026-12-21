/* global document */
import { spawn } from 'node:child_process';
import { readdirSync, rmSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const server = spawn('npx', ['vite', 'preview', '--port', '4183', '--strictPort'], {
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
const client = await page.createCDPSession();
await client.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: '/downloads' });
await page.setViewport({ width: 1280, height: 900 });
await page.goto('http://localhost:4183/', { waitUntil: 'networkidle0' });
await page.evaluate(() =>
  [...document.querySelectorAll('button')]
    .find((b) => b.getAttribute('aria-label') === 'صورة PNG')
    ?.click(),
);
await new Promise((r) => setTimeout(r, 2500));
const files = readdirSync('/downloads').filter((f) => f.endsWith('.png') && f.includes('banan-'));
console.log(JSON.stringify(files));
await browser.close();
server.kill('SIGKILL');
