import { chromium } from 'playwright-core';
const b=await chromium.launch({executablePath:'C:/Users/dun/AppData/Local/Google/Chrome/Application/chrome.exe',headless:true});
const p=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const bad=[], errs=[];
p.on('response',r=>{ if(r.status()>=400) bad.push(r.status()+' '+r.url().replace('http://localhost:4173','')); });
p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:4173/hanoi-heritage/',{waitUntil:'networkidle'});
await p.waitForTimeout(2500);
const state=await p.evaluate(()=>{
  const imgs=[...document.images];
  return {
    title: document.title,
    painted: imgs.filter(i=>i.complete&&i.naturalWidth>0).length,
    broken: imgs.filter(i=>!i.complete||i.naturalWidth===0).map(i=>i.currentSrc.split('/').pop()),
    heroVideo: !!document.querySelector('.hero__video').currentSrc,
    fontLoaded: document.fonts.check('16px "Be Vietnam Pro"'),
    creditsHref: document.querySelector('.footer__link').getAttribute('href'),
  };
});
// walk the whole page so lazy images and every scene resolve
const h=await p.evaluate(()=>document.documentElement.scrollHeight);
for(let y=0;y<h;y+=700){ await p.evaluate(v=>window.scrollTo(0,v), y); await p.waitForTimeout(120); }
await p.waitForTimeout(1500);
const after=await p.evaluate(()=>{
  const imgs=[...document.images];
  return { painted: imgs.filter(i=>i.complete&&i.naturalWidth>0).length, total: imgs.length };
});
await p.screenshot({path:'lab/pages-live.png'});
// credits page reachable and rendered
const c=await p.goto('http://localhost:4173/hanoi-heritage/credits.html',{waitUntil:'networkidle'});
const credits={status:c.status(), h1:await p.textContent('h1'), items:await p.evaluate(()=>document.querySelectorAll('li').length)};
await b.close();
console.log(JSON.stringify({state,after,bad:bad.slice(0,10),errs,credits},null,2));
