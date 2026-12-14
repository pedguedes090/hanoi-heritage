import { chromium } from 'playwright-core';
const CHROME='C:/Users/dun/AppData/Local/Google/Chrome/Application/chrome.exe';
const b=await chromium.launch({executablePath:CHROME,headless:true});
const ctx=await b.newContext({viewport:{width:1440,height:900}});
const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:5173/',{waitUntil:'networkidle'});
await p.waitForTimeout(2000);
const info=await p.evaluate(()=>{
  const st=window.ScrollTrigger;
  const taste=document.querySelector('.taste');
  const track=document.querySelector('.taste__track');
  return {
    hasST: !!st,
    count: st? st.getAll().length : 0,
    triggers: st? st.getAll().map(t=>({trigger:t.trigger?.className||t.trigger?.id, start:t.start, end:t.end, pin:!!t.pin, progress:+t.progress.toFixed(2)})) : [],
    pinSpacer: !!document.querySelector('.pin-spacer'),
    bodyOverflowX: getComputedStyle(document.body).overflowX,
    htmlOverflowX: getComputedStyle(document.documentElement).overflowX,
    tasteOverflow: getComputedStyle(taste).overflow,
    trackTransform: getComputedStyle(track).transform,
    trackWidth: track.scrollWidth,
    sectionWidth: taste.clientWidth,
  };
});
console.log(JSON.stringify({errs,info},null,2));
await b.close();
