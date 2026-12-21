/* global document, window, getComputedStyle */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const PORT = 4247;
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
for (const [w, h, tag] of [
  [360, 800, 'w360'],
  [364, 780, 'w364'],
  [412, 915, 'w412'],
  [768, 1024, 'tablet'],
]) {
  const page = await browser.newPage();
  await page.setBypassServiceWorker(true);
  await page.setViewport({
    width: w,
    height: h,
    deviceScaleFactor: 2,
    isMobile: w < 600,
    hasTouch: w < 600,
  });
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 800));
  await page.evaluate(() => {
    [...document.querySelectorAll('button')]
      .find((b) => (b.textContent || '').includes('الباليت'))
      ?.click();
  });
  await new Promise((r) => setTimeout(r, 600));
  const rects = await page.evaluate(() => {
    const pick = (sel) =>
      [...document.querySelectorAll(sel)].map((el) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return {
          sel,
          left: Math.round(r.left),
          right: Math.round(r.right),
          top: Math.round(r.top),
          h: Math.round(r.height),
          w: Math.round(r.width),
          overflow: cs.overflow,
          marginInline: cs.marginInline,
          pad: cs.paddingInline,
        };
      });
    return {
      vw: window.innerWidth,
      items: [...pick('.sidebar'), ...pick('.tabs'), ...pick('.tab'), ...pick('.panel')],
    };
  });
  console.log(tag, JSON.stringify(rects));
  const box = await page.evaluate(() => {
    const el = document.querySelector('.tabs');
    const r = el.getBoundingClientRect();
    return {
      x: 0,
      y: Math.max(0, r.top - 40),
      width: window.innerWidth,
      height: Math.min(160, window.innerHeight - r.top + 40),
    };
  });
  await page.screenshot({ path: `/downloads/tabs-${tag}-after.png`, clip: box });
  await page.close();
}
await browser.close();
server.kill('SIGKILL');
