/* global document */
/** The add-colour dialog with the verified DMC picker, desktop and phone. */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const PORT = 4195;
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
  await new Promise((r) => setTimeout(r, 600));
  if (mobile) {
    await click(page, 'الباليت');
    await new Promise((r) => setTimeout(r, 400));
  }
  await click(page, 'إضافة لون');
  await new Promise((r) => setTimeout(r, 500));
  await page.select('.modal select.field__input', '347');
  await new Promise((r) => setTimeout(r, 300));
  await page.screenshot({ path: file });
  await page.close();
  console.log(file);
}

await shoot(1280, 860, 1, '/downloads/banan-dmc-desktop.png', false);
await shoot(390, 844, 2, '/downloads/banan-dmc-phone.png', true);
await browser.close();
server.kill('SIGKILL');
