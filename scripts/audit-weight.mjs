// What a visitor actually downloads: grouped bytes, fonts really loaded, per-viewport.
import { chromium } from 'playwright-core';
const URL = process.argv[2] || 'https://pedguedes090.github.io/hanoi-heritage/';
const b = await chromium.launch({ executablePath: 'C:/Users/dun/AppData/Local/Google/Chrome/Application/chrome.exe', headless: true });

async function run(vp, mobile) {
  const ctx = await b.newContext({ viewport: vp, isMobile: !!mobile, hasTouch: !!mobile, deviceScaleFactor: mobile ? 2 : 1 });
  const p = await ctx.newPage();
  const seen = new Map();
  p.on('response', async (r) => {
    try {
      const h = r.headers();
      const len = Number(h['content-length'] || 0);
      seen.set(r.url(), { type: (h['content-type'] || '').split(';')[0], kb: len / 1024, enc: h['content-encoding'] || '-', url: r.url() });
    } catch {}
  });
  await p.goto(URL, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  const atLoad = [...seen.values()].reduce((a, r) => a + r.kb, 0);
  // walk the whole page so every lazy image is requested
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= h; y += Math.round(vp.height * 0.6)) {
    await p.evaluate((v) => window.scrollTo(0, v), y);
    await p.waitForTimeout(120);
  }
  await p.waitForTimeout(2500);
  const all = [...seen.values()];
  const groups = new Map();
  for (const r of all) {
    const k = r.url.includes('/assets/') && /\.(jpg|webp|avif|png)$/.test(r.url) ? 'images'
      : r.url.includes('/fonts/') ? 'fonts'
      : /\.(mp4|webm)$/.test(r.url) ? 'video'
      : /\.(js)$/.test(r.url) ? 'js'
      : /\.(css)$/.test(r.url) ? 'css'
      : 'other';
    const g = groups.get(k) || { n: 0, kb: 0 };
    g.n++; g.kb += r.kb;
    groups.set(k, g);
  }
  const fonts = all.filter((r) => r.url.includes('/fonts/')).map((r) => r.url.split('/').pop());
  const biggest = all.filter((r) => r.url.includes('/assets/')).sort((a, b) => b.kb - a.kb).slice(0, 6).map((r) => `${Math.round(r.kb)}KB ${r.url.split('/').pop()}${r.enc === '-' ? ' (raw)' : ' (' + r.enc + ')'}`);
  const noCompression = all.filter((r) => /\.(js|css|html)$/.test(r.url) && r.enc === '-').map((r) => r.url.split('/').pop());
  await ctx.close();
  return {
    viewport: `${vp.width}x${vp.height}`,
    kbAtLoad: Math.round(atLoad),
    kbFullPage: Math.round(all.reduce((a, r) => a + r.kb, 0)),
    groups: Object.fromEntries([...groups].map(([k, v]) => [k, `${v.n} files, ${Math.round(v.kb)}KB`])),
    fontsLoaded: fonts.length, fontList: fonts,
    biggestImages: biggest,
    uncompressedText: noCompression,
  };
}

console.log(JSON.stringify({ desktop: await run({ width: 1440, height: 900 }), mobile: await run({ width: 390, height: 844 }, true) }, null, 2));
await b.close();
