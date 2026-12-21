/* global document, window, getComputedStyle */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const PORT = 4251;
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
const out = process.argv[2] || '/downloads/bump-393.png';
for (const [w, h, tag] of [
  [393, 852, 'w393x852'],
  [393, 800, 'w393x800'],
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
  await new Promise((r) => setTimeout(r, 900));
  const info = await page.evaluate(() => {
    const box = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        top: +r.top.toFixed(1),
        bottom: +r.bottom.toFixed(1),
        left: +r.left.toFixed(1),
        right: +r.right.toFixed(1),
        h: +r.height.toFixed(1),
        z: cs.zIndex,
        pos: cs.position,
        transform: cs.transform,
        overflow: cs.overflow,
        bg: cs.backgroundColor,
      };
    };
    const ws = document.querySelector('.workspace');
    const wsCs = ws ? getComputedStyle(ws) : null;
    const chip = document.querySelector('.quickbar__pos');
    const chipRect = chip ? chip.getBoundingClientRect() : null;
    const probes = [];
    if (chipRect) {
      for (const [x, y] of [
        [chipRect.left + 6, chipRect.bottom - 2],
        [chipRect.right - 6, chipRect.bottom - 2],
        [chipRect.right - 6, chipRect.bottom + 6],
      ]) {
        const el = document.elementFromPoint(x, y);
        probes.push({
          x: Math.round(x),
          y: Math.round(y),
          hit: el ? `${el.tagName}.${el.className}` : null,
        });
      }
    }
    return {
      vw: window.innerWidth,
      vh: window.innerHeight,
      rows: wsCs ? wsCs.gridTemplateRows : null,
      cols: wsCs ? wsCs.gridTemplateColumns : null,
      app: box('.app'),
      workspace: box('.workspace'),
      stage: box('.stage'),
      quickbar: box('.quickbar'),
      chip: box('.quickbar__pos'),
      toolrail: box('.toolrail'),
      sidebar: box('.sidebar'),
      statusbar: box('.statusbar'),
      probes,
    };
  });
  console.log(tag, JSON.stringify(info, null, 1));
  const bottom = Math.max(0, h - 150);
  await page.screenshot({
    path: out.replace('.png', `-${tag}.png`),
    clip: { x: 0, y: bottom, width: w, height: h - bottom },
  });
  await page.close();
}
await browser.close();
server.kill();
