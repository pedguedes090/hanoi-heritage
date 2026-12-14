import { chromium } from 'playwright-core';
const b=await chromium.launch({executablePath:'C:/Users/dun/AppData/Local/Google/Chrome/Application/chrome.exe',headless:true});
const p=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const bad=[];
p.on('response',r=>{ if(r.status()>=400) bad.push(r.status()+' '+r.url()); });
await p.goto('http://localhost:4173/',{waitUntil:'networkidle'});
await p.waitForTimeout(1500);
console.log(JSON.stringify(bad,null,2));
await b.close();
