// Checks the two states that are easy to break and hard to notice:
// the English switch (copy, lang attribute, persistence) and reduced motion.
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';

const CHROME = 'C:/Users/dun/AppData/Local/Google/Chrome/Application/chrome.exe';
const URL = 'http://localhost:5173/';
await mkdir('lab/i18n', { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);

const before = await page.evaluate(() => ({
  lang: document.documentElement.lang,
  title: document.title,
  h1: document.querySelector('.hero__title').innerText.replace(/\s+/g, ' ').trim(),
  firstDish: document.querySelector('.dish h3').textContent,
}));

await page.click('.lang__btn[data-lang="en"]');
await page.waitForTimeout(600);

const after = await page.evaluate(() => ({
  lang: document.documentElement.lang,
  title: document.title,
  h1: document.querySelector('.hero__title').innerText.replace(/\s+/g, ' ').trim(),
  firstDish: document.querySelector('.dish h3').textContent,
  stored: localStorage.getItem('hanoi.lang'),
  remainingVietnamese: [...document.querySelectorAll('[data-vi][data-en]')]
    .filter((el) => el.textContent.trim() === el.dataset.vi.trim() && el.dataset.vi.trim() !== el.dataset.en.trim())
    .map((el) => el.dataset.vi.slice(0, 40)),
}));

await page.screenshot({ path: 'lab/i18n/en-hero.png' });
await page.evaluate(() => window.scrollTo(0, document.querySelector('#amthuc').offsetTop + 400));
await page.waitForTimeout(900);
await page.screenshot({ path: 'lab/i18n/en-taste.png' });

// reload: the choice must survive
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(800);
const persisted = await page.evaluate(() => document.documentElement.lang);

// reduced motion: everything must resolve to a readable finished state
const rm = await context.newPage();
await rm.emulateMedia({ reducedMotion: 'reduce' });
await rm.goto(URL, { waitUntil: 'networkidle' });
await rm.waitForTimeout(1200);
const rmState = await rm.evaluate(() => {
  const heroLine = document.querySelector('.hero__title .line__in');
  const route = document.getElementById('route');
  return {
    heroOpacity: getComputedStyle(heroLine).opacity,
    routeDashoffset: getComputedStyle(route).strokeDashoffset,
    videoHidden: getComputedStyle(document.querySelector('.hero__video')).display,
    stillShown: getComputedStyle(document.querySelector('.hero__still')).display,
  };
});
await rm.screenshot({ path: 'lab/i18n/reduced-hero.png' });

await browser.close();
console.log(JSON.stringify({ before, after, persisted, rmState, errors }, null, 2));
