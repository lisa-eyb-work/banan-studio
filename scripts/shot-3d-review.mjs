/* global document, window */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const [product, prefix, size] = process.argv.slice(2);
const PORT = 4257;
const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  cwd: '/tmp/banan',
  stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 3500));
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const sizes = size === 'desktop' ? [[1440, 900, 'desktop']] : [[393, 852, '393x852']];
for (const [w, h, tag] of sizes) {
  const page = await browser.newPage();
  await page.setBypassServiceWorker(true);
  await page.setViewport({
    width: w,
    height: h,
    deviceScaleFactor: 1,
    isMobile: w < 600,
    hasTouch: w < 600,
  });
  page.on('pageerror', (e) => console.log('pageerror:', e.message));
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 900));
  const clickText = async (selector, text) => {
    const hit = await page.evaluate(
      (sel, wanted) => {
        const el = [...document.querySelectorAll(sel)].find((b) =>
          (b.textContent || '').includes(wanted),
        );
        if (!el) return 'miss ' + wanted;
        el.click();
        return 'ok ' + wanted;
      },
      selector,
      text,
    );
    await new Promise((r) => setTimeout(r, 700));
    return hit;
  };
  // Products: a ghost button on desktop, a sheet row on a phone.
  let opened = await clickText('.topbar__actions--desktop button', 'المنتجات');
  if (opened.startsWith('miss')) {
    await page.evaluate(() => document.querySelector('.topbar__more')?.click());
    await new Promise((r) => setTimeout(r, 400));
    opened = await clickText('.sheet__row', 'المنتجات');
  }
  const card = await page.evaluate((wanted) => {
    const el = [...document.querySelectorAll('.product')].find((c) =>
      (c.textContent || '').includes(wanted),
    );
    if (!el) return 'miss card';
    el.querySelector('button')?.click();
    return 'ok card';
  }, product);
  await new Promise((r) => setTimeout(r, 900));
  let preview = await clickText('.topbar__actions--desktop button', 'معاينة');
  if (preview.startsWith('miss')) {
    await page.evaluate(() => document.querySelector('.topbar__more')?.click());
    await new Promise((r) => setTimeout(r, 400));
    preview = await clickText('.sheet__row', 'معاينة');
  }
  const three = await clickText('.preview__controls button', 'مجسّم');
  await new Promise((r) => setTimeout(r, 3200));
  const info = await page.evaluate(() => ({
    title: document.querySelector('.preview__head h2')?.textContent,
    hint: document.querySelector('.preview__hint')?.textContent,
    stats: document.querySelector('.preview__stats')?.textContent ?? null,
    stage: (() => {
      const r = document.querySelector('.preview__stage')?.getBoundingClientRect();
      return r ? `${Math.round(r.width)}x${Math.round(r.height)}` : null;
    })(),
    canvas: (() => {
      const c = document.querySelector('.preview__stage canvas');
      if (!c) return null;
      const r = c.getBoundingClientRect();
      return `${Math.round(r.width)}x${Math.round(r.height)}`;
    })(),
    docW: document.documentElement.scrollWidth,
    winW: window.innerWidth,
  }));
  console.log(tag, JSON.stringify({ opened, card, preview, three, info }));
  await page.screenshot({ path: `${prefix}-${tag}.png` });
  // Zoom in twice through the visible button, so the bead surface can be judged up close.
  await page.evaluate(() => {
    const plus = [...document.querySelectorAll('.preview__view button')].find((b) =>
      (b.getAttribute('aria-label') || '').includes('تكبير'),
    );
    plus?.click();
    plus?.click();
    plus?.click();
  });
  await new Promise((r) => setTimeout(r, 1200));
  await page.screenshot({ path: `${prefix}-${tag}-zoom.png` });
  await page.close();
}
await browser.close();
server.kill();
