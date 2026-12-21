import puppeteer from 'puppeteer-core';
/* global document */
const url = 'https://banan-studio.pages.dev/';
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox'],
});
const page = await browser.newPage();
await page.setViewport({
  width: 390,
  height: 844,
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
const assets = [];
page.on('response', (r) => {
  const u = r.url();
  if (/\.(js|css)$/.test(u)) assets.push([r.status(), u.split('/').pop()]);
});
await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });
await new Promise((r) => setTimeout(r, 6000));
const info = await page.evaluate(() => ({
  title: document.title,
  status: document.querySelector('.statusbar')?.textContent?.trim() ?? null,
  has3d: !!document.querySelector('canvas'),
  text: (document.body.innerText || '').slice(0, 200),
  sw: 'serviceWorker' in navigator ? !!navigator.serviceWorker.controller : false,
}));
console.log('info', JSON.stringify(info));
console.log('assets', JSON.stringify(assets.slice(0, 8)));
const css = assets.filter(([, n]) => n.endsWith('.css')).map(([, n]) => n);
let found = false;
for (const n of css) {
  const t = await page
    .evaluate(async (name) => (await fetch('/assets/' + name)).text().catch(() => ''), n)
    .catch(() => '');
  if (t && t.includes('isolation:isolate')) found = true;
}
console.log('css has sheet clip:', found, css.join(','));
await page.screenshot({ path: '/downloads/live-phone-after.png' });
await browser.close();
