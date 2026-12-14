import { chromium } from 'playwright-core';
const b=await chromium.launch({executablePath:'C:/Users/dun/AppData/Local/Google/Chrome/Application/chrome.exe',headless:true});
const p=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
await p.goto('http://localhost:5173/',{waitUntil:'networkidle'});
await p.waitForTimeout(1500);

// deep-scroll nav state: the closing chapter has no nav entry
await p.evaluate(()=>window.scrollTo(0, document.body.scrollHeight));
await p.waitForTimeout(1600);
const endNav=await p.evaluate(()=>({
  current:[...document.querySelectorAll('.nav a.is-current')].map(a=>a.textContent.trim()),
  chapter:[...document.querySelectorAll('.chapters a.is-current')].map(a=>a.dataset.chapter),
  barPaper:document.getElementById('topbar').classList.contains('is-paper'),
}));

// form: bad then good input
await p.fill('#when','12/03');
await p.fill('#email','ban@email.com');
await p.click('.btn');
const bad=await p.textContent('.booking__status');
await p.fill('#when','12/03/2026');
await p.click('.btn');
const good=await p.textContent('.booking__status');

console.log(JSON.stringify({endNav,bad,good},null,2));
await p.screenshot({path:'lab/final/08-invitation-bottom.png'});
await b.close();
