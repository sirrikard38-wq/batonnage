// pravi tok: skeniranje u Analizi i u Traži s vinom iz baze → koja je slika u analizi
const { chromium } = require('playwright'); const [,,base,oz]=process.argv;
(async()=>{ const b=await chromium.launch();
 await Promise.all(['ANALIZA','TRAŽI'].map(async tab=>{ const p=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})).newPage(); p.on('pageerror',e=>console.log(tab,'GREŠKA',e.message.slice(0,200)));
 await p.route('**/images.openfoodfacts.org/**',r=>r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400"><rect width="300" height="400" fill="#0a0"/><text x="60" y="200" font-size="60" fill="#fff">BAZA</text></svg>'}));
 await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; }); await p.goto(base); await p.waitForTimeout(7000); if(tab!=='ANALIZA'){await p.locator('[aria-label="TRAŽI"]').first().click(); await p.waitForTimeout(1500);} else {await p.locator('[role=button][aria-label="Nova analiza"]').first().click(); await p.waitForTimeout(1500);}
 const btn=p.locator('[role=button][aria-label="Skeniraj"],[role=button][aria-label="Slikaj etiketu"],[role=button][aria-label="Skeniraj etiketu"]').locator('visible=true').last();
 const [fc]=await Promise.all([p.waitForEvent('filechooser'),btn.click()]); await fc.setFiles('baza-12.jpg');
 const st=()=>p.evaluate(()=>{const s=window.__bat.useApp.getState();return {path:location.pathname,wine:s.draft.wineId,photo:s.draft.photo,scan:s.scanPhoto,open:s.reviewOpen}});
 for(let i=0;i<120;i++){await p.waitForTimeout(250);const s=await st(); if(s.photo||s.scan)break;} await p.waitForTimeout(4000); console.log(tab,JSON.stringify(await st())); await p.screenshot({path:`${oz}-${tab==='ANALIZA'?'a':'t'}1.png`});
 if(tab!=='ANALIZA'){ await p.evaluate(()=>{const e=[...document.querySelectorAll('[role=button]')].filter(x=>/analiz/i.test(x.textContent)&&x.offsetParent&&x.getBoundingClientRect().width).map(x=>x.textContent);console.log(e)}); const n=p.locator('[role=button]').filter({hasText:/nova analiza|analiziraj/i}).locator('visible=true').last(); await n.click(); await p.waitForTimeout(3000); console.log(tab,JSON.stringify(await st())); await p.screenshot({path:`${oz}-t2.png`}); }
 })); await b.close(); })();
