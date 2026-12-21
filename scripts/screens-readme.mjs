/* global document */
/** The four screenshots the README ships: real renders of the current build. */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const PORT = 4199;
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

const click = (page, text) =>
  page.evaluate((needle) => {
    [...document.querySelectorAll('button, label')]
      .find((el) => (el.textContent ?? '').trim().includes(needle))
      ?.click();
  }, text);

async function shoot(width, height, dpr, file, mobile, steps = []) {
  const page = await browser.newPage();
  await page.setBypassServiceWorker(true);
  await page.setViewport({
    width,
    height,
    deviceScaleFactor: dpr,
    isMobile: mobile,
    hasTouch: mobile,
  });
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 700));
  for (const step of steps) {
    await click(page, step);
    await new Promise((r) => setTimeout(r, 500));
  }
  await page.screenshot({ path: file });
  await page.close();
  console.log(file);
}

await shoot(1280, 860, 1, '/downloads/readme-desktop.png', false);
await shoot(390, 844, 2, '/downloads/readme-phone.png', true);
await shoot(390, 844, 2, '/downloads/readme-guide.png', true, ['المزيد', 'دليل التنفيذ']);
await shoot(390, 844, 2, '/downloads/readme-preview.png', true, ['المزيد', 'معاينة السوار']);
await shoot(1280, 860, 1, '/downloads/readme-cost.png', false, ['التكلفة']);
await browser.close();
server.kill('SIGKILL');
