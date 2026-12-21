/* global document, window, getComputedStyle, PointerEvent, requestAnimationFrame */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const PORT = 4253;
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
  [393, 852, '393x852'],
  [393, 751, '393x751'],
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
  await new Promise((r) => setTimeout(r, 1000));
  const geom = await page.evaluate(() => {
    const box = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        top: Math.round(r.top),
        bottom: Math.round(r.bottom),
        left: Math.round(r.left),
        right: Math.round(r.right),
        visibility: cs.visibility,
        z: cs.zIndex,
      };
    };
    return {
      vh: window.innerHeight,
      quickbar: box('.quickbar'),
      chip: box('.quickbar__pos'),
      toolrail: box('.toolrail'),
      sidebar: box('.sidebar'),
      hitBottom: (() => {
        const el = document.elementFromPoint(window.innerWidth / 2, window.innerHeight - 4);
        return el ? `${el.tagName}.${el.className}` : null;
      })(),
    };
  });
  // Paint cost: drag across the canvas and time the frames that actually repaint.
  const client = await page.createCDPSession();
  await client.send('Performance.enable');
  await page.evaluate(() => {
    const host = document.querySelector('.canvas-host');
    const rect = host.getBoundingClientRect();
    const touch = (type, x, y) =>
      host.dispatchEvent(
        new PointerEvent(type, {
          pointerId: 1,
          pointerType: 'touch',
          isPrimary: true,
          clientX: x,
          clientY: y,
          bubbles: true,
          buttons: type === 'pointerup' ? 0 : 1,
        }),
      );
    window.__frames = [];
    let last = performance.now();
    const loop = () => {
      const now = performance.now();
      window.__frames.push(now - last);
      last = now;
      if (window.__frames.length < 90) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    touch('pointerdown', rect.left + 60, rect.top + 120);
    for (let i = 1; i <= 60; i += 1)
      touch('pointermove', rect.left + 60 + i * 2, rect.top + 120 + i);
    touch('pointerup', rect.left + 180, rect.top + 180);
  });
  await new Promise((r) => setTimeout(r, 1800));
  const frames = await page.evaluate(() => window.__frames.slice(2));
  const sorted = [...frames].sort((a, b) => a - b);
  const avg = frames.reduce((a, b) => a + b, 0) / frames.length;
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  console.log(
    tag,
    JSON.stringify({
      geom,
      frames: frames.length,
      avgMs: +avg.toFixed(1),
      p95Ms: +p95.toFixed(1),
      maxMs: +Math.max(...frames).toFixed(1),
    }),
  );
  await page.screenshot({ path: `/downloads/bead-${tag}.png` });
  await page.screenshot({
    path: `/downloads/bead-${tag}-bottom.png`,
    clip: { x: 0, y: h - 170, width: w, height: 170 },
  });
  await page.close();
}
await browser.close();
server.kill();
