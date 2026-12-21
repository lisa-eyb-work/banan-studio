/* global document, window, getComputedStyle */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const PORT = 4248;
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
  [412, 915, 'w412'],
]) {
  const page = await browser.newPage();
  await page.setBypassServiceWorker(true);
  await page.setViewport({
    width: w,
    height: h,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 800));
  await page.evaluate(() => {
    [...document.querySelectorAll('button')]
      .find((b) => (b.textContent || '').includes('الباليت'))
      ?.click();
  });
  await new Promise((r) => setTimeout(r, 600));
  const out = await page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rows = [];
    for (const el of document.querySelectorAll('*')) {
      const cs = getComputedStyle(el);
      const bg = cs.backgroundColor;
      if (!/^rgb\(2[0-9]{2}, 2[0-9]{2}, 2[0-9]{2}\)$/.test(bg)) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.top > vh * 0.75) continue;
      const parent = el.parentElement;
      const pr = parent ? parent.getBoundingClientRect() : null;
      const outside =
        r.right > vw + 0.5 ||
        r.left < -0.5 ||
        (pr && (r.right > pr.right + 0.5 || r.top < pr.top - 0.5));
      rows.push({
        tag: el.tagName.toLowerCase(),
        cls: (el.className && String(el.className).slice(0, 40)) || '',
        bg,
        rect: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)],
        radius: cs.borderTopRightRadius,
        outside,
        parent: parent
          ? parent.tagName.toLowerCase() + '.' + String(parent.className).slice(0, 24)
          : '',
      });
    }
    return { vw, vh, rows: rows.filter((r) => r.outside).concat(rows.slice(0, 12)) };
  });
  console.log('==', tag, JSON.stringify(out, null, 0));
  await page.close();
}
await browser.close();
server.kill('SIGKILL');
