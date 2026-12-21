import puppeteer from 'puppeteer-core';
/* global document */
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
const logs = [];
page.on('console', (m) => logs.push(['console', m.type(), m.text().slice(0, 300)]));
page.on('pageerror', (e) => logs.push(['pageerror', String(e).slice(0, 400)]));
page.on('requestfailed', (r) =>
  logs.push(['reqfail', r.url().slice(0, 160), r.failure()?.errorText]),
);
await page.goto('https://banan-studio.pages.dev/', { waitUntil: 'networkidle0', timeout: 60000 });
await new Promise((r) => setTimeout(r, 3000));
const html = await page.evaluate(() => ({
  root: document.getElementById('root')?.innerHTML.length ?? -1,
  body: document.body.innerHTML.length,
}));
console.log(JSON.stringify({ html, logs }, null, 1).slice(0, 3000));
await browser.close();
