import puppeteer from 'puppeteer-core';
const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 900 });
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('https://lisa-eyb-work.github.io/banan-studio/', {
  waitUntil: 'networkidle0',
  timeout: 45000,
});
await new Promise((r) => setTimeout(r, 1500));
const title = await page.title();
const canvas = await page.$('canvas');
await page.screenshot({ path: '/downloads/banan-live.png' });
console.log(
  'title:',
  title,
  'canvas:',
  Boolean(canvas),
  'errors:',
  errors.slice(0, 3).join(' | ') || 'none',
);
await browser.close();
