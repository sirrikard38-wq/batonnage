// Započete analize: sve se čuvaju, popis „Nastavi analizu” (dvije u retku), brisanje i vraćanje, ostaju i nakon ponovnog učitavanja
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; setInterval(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 70, gamma: 0 })), 100); });
  const start = async () => { await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(2200); await p.touchscreen.tap(195, 400); await p.waitForTimeout(1800); };
  await start();
  const click = async (re, opt) => { const pt = await p.evaluate((src) => { const r = new RegExp(src); const all = [...document.querySelectorAll('[role=button],[role=tab],a')].filter(e => (r.test(e.getAttribute('aria-label') || '') || r.test(e.innerText || '')) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[aria-hidden="true"]') && !e.closest('[inert]')); if (!all.length) return null; const inView = (e) => { const q = e.getBoundingClientRect(); return q.top > 60 && q.bottom < innerHeight - 90 && q.left >= 0 && q.right <= innerWidth; }; let e = all.find(inView); if (!e) { e = all[0]; e.scrollIntoView({ block: 'center' }); } const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, re.source); if (!pt) { if (!opt) throw new Error('nema: ' + re.source); return false; } await p.waitForTimeout(80); await p.touchscreen.tap(pt[0], pt[1]); return true; };
  const top = () => p.evaluate(() => { const els = [...document.querySelectorAll('div')].filter((e) => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.checkVisibility({ opacityProperty: true }) && !e.closest('[inert]') && !e.closest('[aria-hidden="true"]')); els.sort((a, c) => c.clientHeight - a.clientHeight); if (els[0]) els[0].scrollTop = 0; });
  const list = () => p.evaluate(() => { const cells = [...document.querySelectorAll('[role=button]')].filter((e) => /^Nastavi analizu: /.test(e.getAttribute('aria-label') || '') && e.checkVisibility({ opacityProperty: true }) && !e.closest('[aria-hidden="true"]')); return cells.map((e) => { const q = e.parentElement.getBoundingClientRect(); return (e.getAttribute('aria-label') || '').replace('Nastavi analizu: ', '') + '@' + Math.round(q.left) + ',' + Math.round(q.top) + ' š' + Math.round(q.width); }); });
  const state = () => p.evaluate(() => { const s = window.__bat.useApp.getState(); return { trenutna: s.draft.wineId, odgovora: Object.values(s.draft.values).flat().length, ostale: s.drafts.map((d) => d.wineId + ':' + Object.values(d.values).flat().length) }; });
  const answer = async (re) => { await p.mouse.move(200, 500); await p.mouse.wheel(0, 520); await p.waitForTimeout(700); await click(re); await p.waitForTimeout(500); };
  // a) vino A: odgovor, natrag
  await click(/^Graševina/); await p.waitForTimeout(1800); await answer(/^Kristalno$/); await top(); await click(/^Natrag$/); await p.waitForTimeout(1200);
  console.log('a) nakon Graševine:', JSON.stringify(await list()), JSON.stringify(await state()));
  // b) vino B
  await click(/^Pošip/); await p.waitForTimeout(1800); await answer(/^Bistro$/); await answer(/^Duboko$/).catch(() => {}); await top(); await click(/^Natrag$/); await p.waitForTimeout(1200);
  console.log('b) nakon Pošipa:', JSON.stringify(await list()), JSON.stringify(await state()));
  // h) vino C samo otvoreno, bez ičega
  await click(/^Malvazija/); await p.waitForTimeout(1800); await click(/^Natrag$/); await p.waitForTimeout(1200);
  console.log('h) Malvazija samo otvorena pa zatvorena:', JSON.stringify(await list()), JSON.stringify(await state()));
  // c) nova analiza s nazivom
  await click(/^\+ Nova analiza$/); await p.waitForTimeout(1800);
  const ip = await p.evaluate(() => { const e = [...document.querySelectorAll('input')].find((x) => x.checkVisibility({ opacityProperty: true }) && !x.closest('[aria-hidden="true"]') && !x.closest('[inert]') && /Naziv/.test(x.placeholder || x.getAttribute('aria-label') || '')); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }); if (ip) { await p.touchscreen.tap(ip[0], ip[1]); await p.waitForTimeout(300); await p.keyboard.type('Moje novo'); await p.waitForTimeout(300); await click(/^U redu$/, true); await p.waitForTimeout(500); } else console.log('   (nema polja Naziv)');
  await top(); await click(/^Natrag$/); await p.waitForTimeout(1200);
  console.log('c) nakon nove analize:', JSON.stringify(await list()), JSON.stringify(await state()));
  await top(); await p.waitForTimeout(300); await p.screenshot({ path: 'nacrti-1.png' });
  // d) nastavi Graševinu
  await click(/^Nastavi analizu: Graševina$/); await p.waitForTimeout(1800);
  console.log('d) nastavljena Graševina:', JSON.stringify(await state()), '| ispunjeno:', await p.evaluate(() => [...document.querySelectorAll('[dir=auto]')].filter((e) => /^\d od \d/.test((e.innerText || '').trim()) && e.checkVisibility() && !e.closest('[aria-hidden="true"]')).map((e) => e.innerText.trim())[0]));
  await top(); await click(/^Natrag$/); await p.waitForTimeout(1200);
  console.log('   natrag na popis:', JSON.stringify(await list()));
  // e) obriši Pošip pa vrati
  await click(/^Obriši započetu analizu: Pošip$/); await p.waitForTimeout(600);
  console.log('e) nakon brisanja Pošipa:', JSON.stringify(await list()), '| red za vraćanje:', await p.evaluate(() => [...document.querySelectorAll('[dir=auto]')].filter((e) => /^Obrisano: /.test((e.innerText || '').trim()) && e.checkVisibility()).map((e) => e.innerText.trim())[0] || null));
  await p.screenshot({ path: 'nacrti-2.png' });
  await click(/^Vrati$/); await p.waitForTimeout(600);
  console.log('   nakon „Vrati”:', JSON.stringify(await list()), JSON.stringify(await state()));
  // f) obriši konačno
  await click(/^Obriši započetu analizu: Pošip$/); await p.waitForTimeout(7600);
  console.log('f) nakon 7,6 s:', JSON.stringify(await list()), '| red za vraćanje:', await p.evaluate(() => [...document.querySelectorAll('[dir=auto]')].filter((e) => /^Obrisano: /.test((e.innerText || '').trim()) && e.checkVisibility()).length));
  // g) ponovno učitavanje
  await p.waitForTimeout(800); await start();
  console.log('g) nakon ponovnog učitavanja:', JSON.stringify(await list()), JSON.stringify(await state()));
  console.log('errors', errs); await b.close();
})();
