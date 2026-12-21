/* global document */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const PORT = 4187;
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

async function shoot({ width, height, dpr, file, open }) {
  const page = await browser.newPage();
  await page.setBypassServiceWorker(true);
  await page.setViewport({
    width,
    height,
    deviceScaleFactor: dpr,
    isMobile: width < 600,
    hasTouch: width < 600,
  });
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
  if (open) {
    await page.evaluate(() => {
      const button = [...document.querySelectorAll('button')].find((b) =>
        (b.textContent ?? '').includes('معاينة'),
      );
      button?.click();
    });
    await new Promise((r) => setTimeout(r, 700));
  }
  await page.screenshot({ path: file });
  console.log(file);
  await page.close();
}

await shoot({
  width: 1280,
  height: 860,
  dpr: 1,
  file: '/downloads/banan-preview-desktop.png',
  open: true,
});
await shoot({
  width: 390,
  height: 844,
  dpr: 2,
  file: '/downloads/banan-preview-phone.png',
  open: true,
});

await browser.close();
server.kill('SIGKILL');
