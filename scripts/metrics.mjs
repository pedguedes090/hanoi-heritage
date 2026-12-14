// Field-ish metrics for one page load, measured the same way before and after a change.
import { chromium } from 'playwright-core';
const URL = process.argv[2] || 'https://pedguedes090.github.io/hanoi-heritage/';
const b = await chromium.launch({ executablePath: 'C:/Users/dun/AppData/Local/Google/Chrome/Application/chrome.exe', headless: true });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

await p.addInitScript(() => {
  window.__m = { lcp: null, lcpEl: null, shifts: 0, longtasks: [], cls: 0 };
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      window.__m.lcp = e.startTime;
      window.__m.lcpEl = e.element ? (e.element.tagName + (e.element.className ? '.' + String(e.element.className).split(' ')[0] : '')) : (e.url ? 'url:' + e.url.split('/').pop() : '?');
      window.__m.lcpSize = e.size;
    }
  }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.longtasks.push({ at: Math.round(e.startTime), dur: Math.round(e.duration) }); }).observe({ type: 'longtask', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
});

await p.goto(URL, { waitUntil: 'load' });
await p.waitForTimeout(4000);
const r = await p.evaluate(() => {
  const nav = performance.getEntriesByType('navigation')[0];
  const fcp = performance.getEntriesByName('first-contentful-paint')[0];
  const m = window.__m;
  const tbt = m.longtasks.filter((t) => t.at < 5000).reduce((a, t) => a + Math.max(0, t.dur - 50), 0);
  return {
    fcp: Math.round(fcp?.startTime || 0),
    lcp: Math.round(m.lcp || 0),
    lcpEl: m.lcpEl,
    lcpKB: Math.round((m.lcpSize || 0) / 1024),
    cls: Math.round(m.cls * 1000) / 1000,
    dcl: Math.round(nav.domContentLoadedEventEnd),
    load: Math.round(nav.loadEventEnd),
    longtasks: m.longtasks,
    tbt,
    transferKB: Math.round(performance.getEntriesByType('resource').reduce((a, e) => a + (e.transferSize || 0), 0) / 1024),
  };
});
await b.close();
console.log(JSON.stringify(r, null, 2));
