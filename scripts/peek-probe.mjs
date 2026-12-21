/* global document, window, getComputedStyle */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';
const PORT = 4252;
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
const page = await browser.newPage();
await page.setBypassServiceWorker(true);
await page.setViewport({
  width: 393,
  height: 852,
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 900));
const out = await page.evaluate(() => {
  const chain = (el) => {
    const names = [];
    let n = el;
    while (n && n !== document.documentElement) {
      const cs = getComputedStyle(n);
      const r = n.getBoundingClientRect();
      names.push(
        `${n.tagName}.${(n.className || '').toString().trim().replace(/\s+/g, '.')} ` +
          `[${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}] ` +
          `pos=${cs.position} z=${cs.zIndex} bg=${cs.backgroundColor} radius=${cs.borderTopLeftRadius}`,
      );
      n = n.parentElement;
    }
    return names;
  };
  const probes = {};
  for (const [x, y] of [
    [200, 846],
    [300, 846],
    [380, 846],
    [340, 820],
    [120, 846],
  ]) {
    const el = document.elementFromPoint(x, y);
    probes[`${x},${y}`] = el ? chain(el) : null;
  }
  return { vh: window.innerHeight, vw: window.innerWidth, probes };
});
console.log(JSON.stringify(out, null, 1));
await browser.close();
server.kill();
