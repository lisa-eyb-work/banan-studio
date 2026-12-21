/* global document, window, getComputedStyle */
import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
await page.setCacheEnabled(false);
await page.setBypassServiceWorker(true);
await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto('https://banan-studio.pages.dev/?v=' + Date.now(), { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 1500));
const info = await page.evaluate(() => {
  const sidebar = document.querySelector('.sidebar');
  const cs = sidebar ? getComputedStyle(sidebar) : null;
  const scripts = [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((s) => (s.src || s.href).split('/').pop());
  return {
    title: document.title,
    sidebarVisibility: cs?.visibility ?? null,
    sidebarPointer: cs?.pointerEvents ?? null,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    scripts: scripts.slice(0, 4),
  };
});
console.log(JSON.stringify(info));
await page.screenshot({ path: '/downloads/live-after-3d.png' });
await browser.close();
