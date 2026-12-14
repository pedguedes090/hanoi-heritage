import { chromium } from 'playwright-core';
const URL='https://pedguedes090.github.io/hanoi-heritage/';
const b=await chromium.launch({executablePath:'C:/Users/dun/AppData/Local/Google/Chrome/Application/chrome.exe',headless:true});
const ctx=await b.newContext({viewport:{width:1440,height:900}});
const p=await ctx.newPage();
const bad=[], errs=[];
p.on('response',r=>{ if(r.status()>=400) bad.push(r.status()+' '+r.url()); });
p.on('pageerror',e=>errs.push(String(e)));
const t0=Date.now();
await p.goto(URL,{waitUntil:'networkidle'});
const loadMs=Date.now()-t0;
await p.waitForTimeout(2500);
const head=await p.evaluate(()=>({
  title:document.title,
  font:document.fonts.check('16px "Be Vietnam Pro"'),
  video:{src:document.querySelector('.hero__video').currentSrc.split('/').pop(), paused:document.querySelector('.hero__video').paused, w:document.querySelector('.hero__video').videoWidth},
  h1:document.querySelector('.hero__title').innerText.replace(/\s+/g,' ').trim(),
}));
const v1=await p.evaluate(()=>document.querySelector('.hero__video').currentTime);
await p.waitForTimeout(1500);
const v2=await p.evaluate(()=>document.querySelector('.hero__video').currentTime);
// walk the page so every lazy image and every scene resolves
const h=await p.evaluate(()=>document.documentElement.scrollHeight);
for(let y=0;y<=h;y+=650){ await p.evaluate(v=>window.scrollTo(0,v), y); await p.waitForTimeout(110); }
await p.waitForTimeout(1200);
const imgs=await p.evaluate(()=>({painted:[...document.images].filter(i=>i.complete&&i.naturalWidth>0).length,total:document.images.length}));
await p.evaluate(()=>window.scrollTo(0,0));
await p.waitForTimeout(900);
await p.screenshot({path:'lab/live-hero.png'});
// english switch on the live site
await p.click('.lang__btn[data-lang="en"]');
await p.waitForTimeout(500);
const en=await p.evaluate(()=>({lang:document.documentElement.lang,title:document.title}));
// mobile pass
const m=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})).newPage();
await m.goto(URL,{waitUntil:'networkidle'});
await m.waitForTimeout(2000);
await m.evaluate(()=>window.scrollTo(0,document.querySelector('#amthuc').offsetTop+40));
await m.waitForTimeout(1000);
const swipe=await m.evaluate(()=>document.querySelector('.taste').classList.contains('is-swipe'));
await m.screenshot({path:'lab/live-mobile-taste.png'});
await b.close();
console.log(JSON.stringify({loadMs,head,videoAdvanced:+(v2-v1).toFixed(2),imgs,en,swipe,bad:bad.slice(0,8),errs},null,2));
