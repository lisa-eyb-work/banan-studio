/* global document, getComputedStyle, MouseEvent */
/**
 * Phone layout audit: measures the real DOM at 360 / 390 / 430 px, then shoots the screens that
 * matter. Fails loudly instead of trusting a screenshot by eye.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const PORT = 4189;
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

/** Truncation that is deliberate: the design says "one line, then ellipsis". */
const ALLOWED_CLIP = ['topbar__project', 'sheet__label', 'tool__label', 'preview__hint'];

const MEASURE = () => {
  const vw = document.documentElement.clientWidth;
  const visible = (el) => {
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return (
      rect.width > 0 &&
      rect.height > 0 &&
      style.visibility !== 'hidden' &&
      style.display !== 'none' &&
      style.opacity !== '0' &&
      !el.classList.contains('visually-hidden')
    );
  };
  const describe = (el) => {
    const rect = el.getBoundingClientRect();
    return {
      tag: el.tagName.toLowerCase(),
      cls: String(el.className ?? '').slice(0, 70),
      left: Math.round(rect.left),
      right: Math.round(rect.right),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      text: (el.textContent ?? '').trim().slice(0, 40),
    };
  };
  // Children of a horizontal scroller are meant to sit outside the viewport; that is the scroll.
  const inScroller = (el) => {
    let parent = el.parentElement;
    while (parent) {
      const style = getComputedStyle(parent);
      if (style.overflowX === 'auto' || style.overflowX === 'scroll') return true;
      parent = parent.parentElement;
    }
    return false;
  };
  const all = [...document.querySelectorAll('body *')].filter(visible);
  const inFlow = all.filter((el) => !inScroller(el));
  const offenders = inFlow
    .filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.right > vw + 1 || rect.left < -1;
    })
    .slice(0, 15)
    .map(describe);
  const clipped = inFlow
    .filter((el) => {
      const style = getComputedStyle(el);
      const hides =
        style.overflowX === 'hidden' ||
        style.overflowX === 'auto' ||
        style.overflowX === 'scroll' ||
        style.textOverflow === 'ellipsis';
      return (
        hides && el.scrollWidth > el.clientWidth + 1 && (el.textContent ?? '').trim().length > 0
      );
    })
    .slice(0, 15)
    .map(describe);
  const targets = [...document.querySelectorAll('button, a[href], select, input, label')]
    .filter(visible)
    .filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width < 44 || rect.height < 44;
    })
    .slice(0, 15)
    .map(describe);
  return {
    vw,
    htmlScrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
    offenders,
    clipped,
    smallTargets: targets,
  };
};

async function clickText(page, text) {
  const hit = await page.evaluate((needle) => {
    const el = [...document.querySelectorAll('button, a, label')].find(
      (node) =>
        ((node.textContent ?? '').includes(needle) || node.getAttribute('aria-label') === needle) &&
        node.getBoundingClientRect().width > 0,
    );
    el?.click();
    return Boolean(el);
  }, text);
  await new Promise((r) => setTimeout(r, 450));
  return hit;
}

const results = [];

for (const width of [360, 390, 430]) {
  const height = width === 430 ? 932 : width === 390 ? 844 : 780;
  const page = await browser.newPage();
  await page.setBypassServiceWorker(true);
  await page.setViewport({
    width,
    height,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 600));

  const shot = async (name) => {
    const file = `/downloads/m-${width}-${name}.png`;
    if (width !== 430) await page.screenshot({ path: file });
    const measured = await page.evaluate(MEASURE);
    results.push({ width, screen: name, ...measured });
  };

  await shot('editor');
  await clickText(page, 'المزيد');
  await shot('more');
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const sheet = document.querySelector('.sheet-layer');
    sheet?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  await new Promise((r) => setTimeout(r, 300));

  await clickText(page, 'الباليت');
  await shot('palette');
  await page.evaluate(() => {
    const sheet = document.querySelector('.sidebar');
    sheet?.classList.remove('sidebar--open');
  });
  await clickText(page, 'الباليت');
  await new Promise((r) => setTimeout(r, 300));

  await clickText(page, 'المزيد');
  await clickText(page, 'دليل التنفيذ');
  await new Promise((r) => setTimeout(r, 600));
  await shot('guide');
  await clickText(page, 'إغلاق');
  await new Promise((r) => setTimeout(r, 300));

  await clickText(page, 'المزيد');
  await clickText(page, 'معاينة السوار');
  await new Promise((r) => setTimeout(r, 800));
  await shot('preview');
  await clickText(page, 'إغلاق');
  await new Promise((r) => setTimeout(r, 300));

  await clickText(page, 'المزيد');
  await clickText(page, 'عن التطبيق');
  await new Promise((r) => setTimeout(r, 300));
  await shot('about');

  await page.close();
}

writeFileSync('/tmp/mobile-report.json', JSON.stringify(results, null, 2));

let failures = 0;
for (const row of results) {
  const realClip = row.clipped.filter(
    (item) => !ALLOWED_CLIP.some((name) => item.cls.includes(name)),
  );
  const horizontal = row.htmlScrollWidth > row.vw + 1 || row.bodyScrollWidth > row.vw + 1;
  const bad = horizontal || row.offenders.length > 0 || realClip.length > 0;
  if (bad) failures += 1;
  console.log(
    `${bad ? 'FAIL' : 'ok  '} ${row.width}px ${row.screen.padEnd(8)} scroll=${row.htmlScrollWidth}/${row.vw} ` +
      `outside=${row.offenders.length} clipped=${realClip.length} small=${row.smallTargets.length}`,
  );
  for (const item of row.offenders)
    console.log(`     outside: ${item.tag}.${item.cls} ${item.left}..${item.right} "${item.text}"`);
  for (const item of realClip) console.log(`     clipped: ${item.tag}.${item.cls} "${item.text}"`);
  for (const item of row.smallTargets)
    console.log(`     target: ${item.tag}.${item.cls} ${item.width}x${item.height} "${item.text}"`);
}
console.log(`screens measured: ${results.length}, failures: ${failures}`);

await browser.close();
server.kill('SIGKILL');
