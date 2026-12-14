// Visual QA harness: drives the real page in Chrome, walking every scroll position
// and reporting console errors, failed asset requests and dead scroll.
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const CHROME = 'C:/Users/dun/AppData/Local/Google/Chrome/Application/chrome.exe';
const URL = process.argv[2] || 'http://localhost:5173/';
const OUT = process.argv[3] || 'lab/shots';
const WIDTH = Number(process.argv[4] || 1440);
const HEIGHT = Number(process.argv[5] || 900);
const REDUCED = process.argv.includes('--reduced');

await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const context = await browser.newContext({
  viewport: { width: WIDTH, height: HEIGHT },
  deviceScaleFactor: 1,
  reducedMotion: REDUCED ? 'reduce' : 'no-preference',
});
const page = await context.newPage();

const consoleErrors = [];
const failed = [];
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text());
});
page.on('requestfailed', (r) => failed.push(`${r.url()} — ${r.failure()?.errorText}`));
page.on('response', (r) => {
  if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
});

await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(2500);

const scenes = await page.evaluate(() =>
  [...document.querySelectorAll('[data-scene], section')].map((el, i) => ({
    id: el.id || `sec-${i}`,
    scene: el.dataset.scene || null,
    top: Math.round(el.getBoundingClientRect().top + window.scrollY),
    height: Math.round(el.getBoundingClientRect().height),
  }))
);

const total = await page.evaluate(() => document.documentElement.scrollHeight);

const painted = await page.evaluate(() => {
  const bad = [];
  for (const img of document.images) {
    if (!img.complete || img.naturalWidth === 0) bad.push(img.currentSrc || img.src);
  }
  return bad;
});

async function shot(name, y) {
  await page.evaluate((top) => window.scrollTo(0, top), y);
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(OUT, `${name}.png`) });
}

await shot('00-hero', 0);

let index = 1;
for (const s of scenes) {
  if (!s.scene) continue;
  await shot(`${String(index).padStart(2, '0')}-${s.scene}-top`, s.top + 20);
  if (s.height > HEIGHT * 1.4) {
    await shot(`${String(index).padStart(2, '0')}-${s.scene}-mid`, s.top + Math.round(s.height * 0.45));
  }
  index += 1;
}

await shot('99-end', total - HEIGHT);

// A pinned horizontal section only proves itself mid-pin.
const tasteMid = scenes.find((s) => s.scene === 'amthuc');
if (tasteMid) {
  await page.evaluate((top) => window.scrollTo(0, top), tasteMid.top + HEIGHT * 0.6);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(OUT, '20-taste-pinned.png') });
}

const report = {
  viewport: `${WIDTH}x${HEIGHT}`,
  reducedMotion: REDUCED,
  documentHeight: total,
  scenes,
  unpaintedImages: painted,
  consoleErrors,
  failedRequests: failed.slice(0, 25),
};

await browser.close();
console.log(JSON.stringify(report, null, 2));
