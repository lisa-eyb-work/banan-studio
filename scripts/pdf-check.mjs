/* global document, window, FileReader */
/** Exports the PDF from the running app, then opens it with poppler to prove it is a real PDF. */
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const OUT = '/downloads/pdf-test';
mkdirSync(OUT, { recursive: true });
const PORT = 4197;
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
await page.setViewport({ width: 1280, height: 860, deviceScaleFactor: 1 });
const client = await page.createCDPSession();
await client.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: OUT });
const DOWNLOADS = [OUT];
page.on('console', (message) => console.log('console:', message.type(), message.text()));
page.on('pageerror', (error) => console.log('pageerror:', error.message));
await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 700));
await page.evaluate(() => {
  const original = URL.createObjectURL.bind(URL);
  window.__blobs = [];
  URL.createObjectURL = (obj) => {
    const url = original(obj);
    window.__blobs.push({ blob: obj, size: obj.size ?? 0, type: obj.type ?? '', url });
    return url;
  };
});
const clicked = await page.evaluate(() => {
  const button = [...document.querySelectorAll('button')].find(
    (b) => (b.getAttribute('aria-label') ?? '') === 'PDF',
  );
  button?.click();
  return Boolean(button);
});
console.log('clicked PDF button:', clicked);

let pdf = null;
for (let attempt = 0; attempt < 40 && !pdf; attempt += 1) {
  for (const dir of DOWNLOADS) {
    const files = readdirSync(dir).filter((name) => name.endsWith('.pdf'));
    for (const name of files) {
      const full = `${dir}/${name}`;
      if (statSync(full).size > 1000) {
        pdf = full;
        break;
      }
    }
    if (pdf) break;
  }
  if (!pdf) await new Promise((r) => setTimeout(r, 250));
}
if (!pdf) {
  const base64 = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const entry = (window.__blobs ?? [])[0];
        if (!entry?.blob) return resolve(null);
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1] ?? null);
        reader.readAsDataURL(entry.blob);
      }),
  );
  if (base64) {
    pdf = `${OUT}/banan.pdf`;
    writeFileSync(pdf, Buffer.from(base64, 'base64'));
    console.log('captured the built PDF from the page:', pdf);
  }
}

await new Promise((r) => setTimeout(r, 2500));
console.log(
  'state:',
  await page.evaluate(() => document.querySelector('.project-bar__state')?.className ?? 'none'),
);
console.log('blobs:', await page.evaluate(() => JSON.stringify(window.__blobs ?? [])));
await browser.close();
server.kill('SIGKILL');
if (!pdf) throw new Error('no pdf downloaded');
console.log('file', pdf, statSync(pdf).size, 'bytes');
console.log(
  execFileSync('pdfinfo', [pdf], { encoding: 'utf8' }).split('\n').slice(0, 8).join('\n'),
);
execFileSync('pdftoppm', ['-r', '60', '-png', pdf, `${OUT}/page`]);
console.log(readdirSync(OUT).join(' '));
