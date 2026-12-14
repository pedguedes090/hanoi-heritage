// CDP trace of one load, then print the children of the biggest main-thread task.
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const URL = process.argv[2] || 'https://pedguedes090.github.io/hanoi-heritage/';
const b = await chromium.launch({ executablePath: 'C:/Users/dun/AppData/Local/Google/Chrome/Application/chrome.exe', headless: true });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
const cdp = await ctx.newCDPSession(p);
const events = [];
cdp.on('Tracing.dataCollected', ({ value }) => events.push(...value));
const done = new Promise((res) => cdp.once('Tracing.tracingComplete', res));
await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,v8.execute,blink.user_timing', transferMode: 'ReportEvents' });
await p.goto(URL, { waitUntil: 'load' });
await p.waitForTimeout(3500);
await cdp.send('Tracing.end');
await done;

writeFileSync('lab/load-trace.json', JSON.stringify({ traceEvents: events }));
const names = new Map();
for (const e of events) if (e.name === 'thread_name') names.set(`${e.pid}:${e.tid}`, e.args?.name);
const key = [...names.entries()].find(([, v]) => v === 'CrRendererMain')?.[0];
const [rp, rt] = key.split(':').map(Number);
const main = events.filter((e) => e.pid === rp && e.tid === rt);
const t0 = Math.min(...main.map((e) => e.ts));
const rel = (ts) => Math.round((ts - t0) / 1000);

const tasks = main.filter((e) => e.name === 'RunTask' && (e.dur || 0) > 40000).sort((a, b) => b.dur - a.dur);
console.log('long tasks:', tasks.length);
for (const t of tasks.slice(0, 4)) {
  console.log(`\n+${rel(t.ts)}ms  ${Math.round(t.dur / 1000)}ms`);
  const kids = main
    .filter((e) => e !== t && e.ts >= t.ts && e.ts + (e.dur || 0) <= t.ts + t.dur && (e.dur || 0) > 3000)
    .sort((a, b) => (b.dur || 0) - (a.dur || 0))
    .slice(0, 8);
  for (const k of kids) {
    const d = k.args?.data || {};
    const label = d.functionName || d.url?.split('/').pop() || d.type || '';
    console.log(`   ${String(Math.round(k.dur / 1000)).padStart(4)}ms  ${k.name}${label ? ' · ' + String(label).slice(0, 60) : ''}`);
  }
}
await b.close();
