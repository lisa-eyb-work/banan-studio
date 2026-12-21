/* global document, window, getComputedStyle */
/** Two mobile dialogs: the Arabic-text dialog and the add-colour dialog, at 390x800 with touch. */
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

const PORT = 4243;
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
  width: 390,
  height: 800,
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 900));

const tap = async (needle, scope = 'button, label, a') => {
  const ok = await page.evaluate(
    (text, selector) => {
      const el = [...document.querySelectorAll(selector)].find((n) =>
        (n.textContent ?? '').trim().includes(text),
      );
      if (!el) return false;
      el.click();
      return true;
    },
    needle,
    scope,
  );
  await new Promise((r) => setTimeout(r, 700));
  return ok;
};

// 1. text dialog: open the "more" sheet, then «نص», then close the sheet that sits above it
const moreOpened = (await tap('⋯')) || (await tap('المزيد'));
const textOpened = (await tap('نص عربي')) || (await tap('نص'));
console.log('more:', moreOpened, 'text open:', textOpened);
await page.evaluate(() => {
  const sheet = [...document.querySelectorAll('button')].find(
    (b) =>
      (b.textContent ?? '').trim() === 'إغلاق' && b.closest('.sheet, .more-sheet, [class*=sheet]'),
  );
  sheet?.click();
});
await new Promise((r) => setTimeout(r, 500));
await page.screenshot({ path: '/downloads/dialog-text-after.png' });
const textReport = await page.evaluate(() => {
  const dialog = document.querySelector('.modal');
  const preview = document.querySelector('.text-preview');
  const card = document.querySelector('.modal__card');
  const pr = preview?.getBoundingClientRect();
  const cr = card?.getBoundingClientRect();
  return {
    modalOpen: !!dialog,
    previewInsideCard: pr && cr ? pr.top >= cr.top - 1 && pr.bottom <= cr.bottom + 1 : null,
    previewPos: preview ? getComputedStyle(preview).position : null,
    previewZ: preview ? getComputedStyle(preview).zIndex : null,
    inputs: [...document.querySelectorAll('.modal input, .modal textarea')].length,
    inputClickable: (() => {
      const input = document.querySelector('.modal input, .modal textarea');
      if (!input) return null;
      const r = input.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return input === top || input.contains(top);
    })(),
  };
});
console.log('text:', JSON.stringify(textReport));

// 2. add-colour dialog
await tap('إلغاء');
await tap('الباليت');
console.log('add colour open:', await tap('إضافة لون'));
await page.evaluate(() => {
  const sheet = [...document.querySelectorAll('button')].find(
    (b) =>
      (b.textContent ?? '').trim() === 'إغلاق' && b.closest('.sheet, .more-sheet, [class*=sheet]'),
  );
  sheet?.click();
});
await new Promise((r) => setTimeout(r, 500));
const scrollReport = await page.evaluate(() => {
  const modal = document.querySelector('.modal');
  if (!modal) return { open: false };
  const basis = [...document.querySelectorAll('.modal label, .modal p, .modal span')].find((n) =>
    (n.textContent ?? '').includes('طريقة السعر'),
  );
  return {
    open: true,
    scrollable: modal.scrollHeight > modal.clientHeight + 1,
    scrollHeight: modal.scrollHeight,
    clientHeight: modal.clientHeight,
    basisExists: !!basis,
    basisTop: basis ? Math.round(basis.getBoundingClientRect().top) : null,
  };
});
console.log('colour before scroll:', JSON.stringify(scrollReport));
await page.evaluate(() => {
  const modal = document.querySelector('.modal');
  if (modal) modal.scrollTop = modal.scrollHeight;
});
await new Promise((r) => setTimeout(r, 500));
const after = await page.evaluate(() => {
  const modal = document.querySelector('.modal');
  const basis = [...document.querySelectorAll('.modal label, .modal p, .modal span')].find((n) =>
    (n.textContent ?? '').includes('طريقة السعر'),
  );
  const r = basis?.getBoundingClientRect();
  return {
    scrollTop: modal?.scrollTop,
    basisTop: r ? Math.round(r.top) : null,
    basisVisible: r ? r.top >= 0 && r.bottom <= window.innerHeight + 1 : null,
  };
});
console.log('colour after scroll:', JSON.stringify(after));
await page.screenshot({ path: '/downloads/dialog-colour-after.png' });
await browser.close();
server.kill('SIGKILL');
