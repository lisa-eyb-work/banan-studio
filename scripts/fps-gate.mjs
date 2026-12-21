/* global document, window, requestAnimationFrame */
/** Measure the real frame rate of the 3D preview and of the 2D one, on this machine, and print the
 * device details next to the numbers: a frame rate without the device it was measured on is noise. */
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
  args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
await page.setBypassServiceWorker(true);
await page.setViewport({
  width: 390,
  height: 800,
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 900));
const tap = async (text) => {
  const ok = await page.evaluate((needle) => {
    const el = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes(needle),
    );
    if (!el) return false;
    el.click();
    return true;
  }, text);
  await new Promise((r) => setTimeout(r, 800));
  return ok;
};
const sample = () =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        let frames = 0;
        const start = performance.now();
        const tick = () => {
          frames += 1;
          if (performance.now() - start >= 2000) {
            resolve(Math.round((frames * 1000) / (performance.now() - start)));
            return;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );

await tap('المنتجات');
await page.evaluate(() => {
  const card = [...document.querySelectorAll('.product')].find((c) =>
    (c.textContent ?? '').includes('تشوكر'),
  );
  card?.querySelector('button')?.click();
});
await new Promise((r) => setTimeout(r, 1200));
await tap('معاينة');
const fps2d = await sample();
const opened = await tap('3D');
await new Promise((r) => setTimeout(r, 2500));
const fps3d = opened ? await sample() : null;
const device = await page.evaluate(() => {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2');
  const info = gl?.getExtension('WEBGL_debug_renderer_info');
  return {
    ua: navigator.userAgent.slice(0, 120),
    cores: navigator.hardwareConcurrency,
    dpr: window.devicePixelRatio,
    renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown',
  };
});
console.log(JSON.stringify({ fps3d, fps2d, device, viewport: '390x800 dpr2 touch' }, null, 1));
await browser.close();
server.kill('SIGKILL');
