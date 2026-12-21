/* global window */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const PORT = 4261;
const server = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], {
  cwd: '/tmp/banan',
  stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 4000));
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1250, height: 1850, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await page.goto(`http://127.0.0.1:${PORT}/head-view.html`, { waitUntil: 'networkidle0' });
await page.waitForFunction('window.__ready === true', { timeout: 20000 });
console.log(JSON.stringify(await page.evaluate(() => window.__size)));
await page.screenshot({ path: '/downloads/head-views.png', fullPage: true });
console.log('shot');
await browser.close();
server.kill();
