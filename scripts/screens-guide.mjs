/* global document */
/** The row guide on a phone and on a desktop. */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const PORT = 4193;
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

async function shoot(width, height, dpr, file, mobile) {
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
  await new Promise((r) => setTimeout(r, 500));
  if (mobile) {
    await page.evaluate(() => {
      [...document.querySelectorAll('button')]
        .find((b) => (b.textContent ?? '').includes('المزيد'))
        ?.click();
    });
    await new Promise((r) => setTimeout(r, 350));
  }
  await page.evaluate(() => {
    [...document.querySelectorAll('button')]
      .find((b) => (b.textContent ?? '').includes('دليل التنفيذ'))
      ?.click();
  });
  await new Promise((r) => setTimeout(r, 600));
  await page.screenshot({ path: file });
  const strip = await page.evaluate(() => {
    const el = document.querySelector('.guide__strip');
    const rect = el?.getBoundingClientRect();
    return rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null;
  });
  if (strip) {
    await page.screenshot({
      path: file.replace('.png', '-strip.png'),
      clip: {
        x: Math.max(0, strip.x - 10),
        y: Math.max(0, strip.y - 16),
        width: Math.min(strip.width + 20, width - Math.max(0, strip.x - 10)),
        height: strip.height + 32,
      },
    });
  }
  await page.close();
  console.log(file);
}

await shoot(1280, 860, 1, '/downloads/banan-guide-desktop.png', false);
await shoot(390, 844, 2, '/downloads/banan-guide-phone.png', true);
await shoot(360, 780, 2, '/downloads/banan-guide-360.png', true);
await browser.close();
server.kill('SIGKILL');
