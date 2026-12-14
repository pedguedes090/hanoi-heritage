import { chromium } from 'playwright-core';
const b=await chromium.launch({executablePath:'C:/Users/dun/AppData/Local/Google/Chrome/Application/chrome.exe',headless:true});
const c=await b.newContext({viewport:{width:390,height:844}});
const p=await c.newPage();
await p.goto('http://localhost:5173/',{waitUntil:'networkidle'});
await p.waitForTimeout(1500);
const info=await p.evaluate(()=>{
  const v=document.querySelector('.taste__viewport');
  const t=document.querySelector('.taste__track');
  const d=document.querySelector('.dish');
  const cs=getComputedStyle(v), ts=getComputedStyle(t);
  return {
    swipe: document.querySelector('.taste').classList.contains('is-swipe'),
    vRect: v.getBoundingClientRect().toJSON(), vScrollLeft: v.scrollLeft,
    overflowX: cs.overflowX, paddingLeft: cs.paddingLeft,
    tRect: t.getBoundingClientRect().toJSON(), tTransform: ts.transform, tWidth: ts.width,
    dRect: d.getBoundingClientRect().toJSON(),
  };
});
console.log(JSON.stringify(info,null,2));
await b.close();
