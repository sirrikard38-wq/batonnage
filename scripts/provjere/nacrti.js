// Započete analize: sve se čuvaju, popis „Nastavi analizu” (dvije u retku), brisanje i vraćanje, ostaju i nakon ponovnog učitavanja
// (Kartica Analiza više nema popisa vina: vino se bira u kartici Traži – stranica vina → „+ Nova analiza ovog vina” otvara
// analizu kao zasebnu stranicu, a natrag vodi na vino pa na Traži. „Nova analiza” (bez plusa) je čaša na kartici Analiza.
// Popis „Nastavi analizu” je na kartici Analiza ispod čaša; „Obrisano · Vrati” stoji u istoj kućici, ne u zasebnom redu.)
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  // (bez savjeta: pri prvom dolasku na zaslon savjet uzme prvi dodir)
  await p.addInitScript(() => { window.__savjeti = { only: 'nema' }; const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; setInterval(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 70, gamma: 0 })), 100); });
  // (dodir u 2,2 s pogodi uvod i preskoči ga)
  const start = async () => { await p.goto(`http://localhost:${process.argv[2] || 8766}/batonnage/`); await p.waitForTimeout(2200); await p.touchscreen.tap(195, 400); await p.waitForTimeout(1800); };
  await start();
  // (nakon dovođenja na zaslon stranica se još malo namjesti, pa se mjesto gumba mjeri tek kad stoji)
  const click = async (re, opt) => {
    const mjesto = (dovedi) => p.evaluate(([src, dovedi]) => { const r = new RegExp(src); const all = [...document.querySelectorAll('[role=button],[role=tab],a')].filter(e => (r.test(e.getAttribute('aria-label') || '') || r.test(e.innerText || '')) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[aria-hidden="true"]') && !e.closest('[inert]')); if (!all.length) return null; const inView = (e) => { const q = e.getBoundingClientRect(); return q.top > 60 && q.bottom < innerHeight - 90 && q.left >= 0 && q.right <= innerWidth; }; let e = all.find(inView); if (!e) { e = all[0]; if (dovedi) e.scrollIntoView({ block: 'center' }); } const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, [re.source, dovedi]);
    let pt = await mjesto(true); if (!pt) { if (!opt) throw new Error('nema: ' + re.source); return false; }
    for (let i = 0; i < 12; i++) { await p.waitForTimeout(80); const n = await mjesto(false); if (!n) break; const mirno = Math.hypot(n[0] - pt[0], n[1] - pt[1]) < 1; pt = n; if (mirno) break; }
    await p.touchscreen.tap(pt[0], pt[1]); return true;
  };
  const top = () => p.evaluate(() => { const els = [...document.querySelectorAll('div')].filter((e) => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.checkVisibility({ opacityProperty: true }) && !e.closest('[inert]') && !e.closest('[aria-hidden="true"]')); els.sort((a, c) => c.clientHeight - a.clientHeight); if (els[0]) els[0].scrollTop = 0; });
  // kućice popisa „Nastavi analizu” (žive, bez obrisanih): naziv@lijevo,vrh šširina kućice
  const list = () => p.evaluate(() => { const cells = [...document.querySelectorAll('[role=button]')].filter((e) => /^Nastavi analizu: /.test(e.getAttribute('aria-label') || '') && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[aria-hidden="true"]')); return cells.map((e) => { const q = (e.parentElement.parentElement || e).getBoundingClientRect(); return (e.getAttribute('aria-label') || '').replace('Nastavi analizu: ', '') + '@' + Math.round(q.left) + ',' + Math.round(q.top) + ' š' + Math.round(q.width); }); });
  const names = async () => (await list()).map((x) => x.replace(/@.*$/, ''));
  const state = () => p.evaluate(() => { const s = window.__bat.useApp.getState(); return { trenutna: s.draft.wineId, odgovora: Object.values(s.draft.values).flat().length, ostale: s.drafts.map((d) => d.wineId + ':' + Object.values(d.values).flat().length) }; });
  const answer = async (re) => { await p.mouse.move(200, 500); await p.mouse.wheel(0, 520); await p.waitForTimeout(700); await click(re); await p.waitForTimeout(500); };
  const path = () => p.evaluate(() => location.pathname.replace('/batonnage', '') || '/');
  // kartice u donjoj traci: 0 Analiza, 1 Traži, 2 Podrum
  const tab = async (i) => { await p.touchscreen.tap([65, 195, 325][i], 630); await p.waitForTimeout(1300); };
  // vino iz kartice Traži: stranica vina → „+ Nova analiza ovog vina” (analiza na svojoj stranici)
  const fromSearch = async (re) => { await tab(1); await click(re); await p.waitForTimeout(1800); await click(/Nova analiza ovog vina/); await p.waitForTimeout(1800); };
  // natrag iz analize otvorene preko Traži: analiza → stranica vina → Traži, pa na karticu Analiza (popis)
  const backToList = async () => { for (let k = 0; k < 3 && /^\/(analiza|vino)\//.test(await path()); k++) { await top(); await click(/^Natrag$/); await p.waitForTimeout(1200); } await tab(0); };
  // ishod provjera (uz ispis), da se neuspjeh vidi i u izlaznom kodu
  const fail = []; const expect = (name, cond) => { console.log('   ' + (cond ? 'OK   ' : 'FAIL ') + name); if (!cond) fail.push(name); };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // a) vino A (iz Traži): odgovor, natrag
  await fromSearch(/^Graševina/); await answer(/^Kristalno$/); await backToList();
  console.log('a) nakon Graševine:', JSON.stringify(await list()), JSON.stringify(await state()));
  expect('a) Graševina na popisu', same(await names(), ['Graševina']));
  // b) vino B
  await fromSearch(/^Pošip/); await answer(/^Bistro$/); await answer(/^Duboko$/).catch(() => {}); await backToList();
  console.log('b) nakon Pošipa:', JSON.stringify(await list()), JSON.stringify(await state()));
  expect('b) obje se čuvaju, zadnja prva', same(await names(), ['Pošip', 'Graševina']));
  // h) vino C samo otvoreno, bez ičega
  await fromSearch(/^Malvazija/); await backToList();
  console.log('h) Malvazija samo otvorena pa zatvorena:', JSON.stringify(await list()), JSON.stringify(await state()));
  expect('h) samo otvorena Malvazija nije započeta analiza', same(await names(), ['Pošip', 'Graševina']));
  // c) nova analiza s nazivom (čaša „Nova analiza” na kartici Analiza; naziv je višeredno polje – textarea)
  await click(/^Nova analiza$/); await p.waitForTimeout(1800);
  const ip = await p.evaluate(() => { const e = [...document.querySelectorAll('input, textarea')].find((x) => x.checkVisibility({ opacityProperty: true }) && !x.closest('[aria-hidden="true"]') && !x.closest('[inert]') && /Naziv/.test(x.placeholder || x.getAttribute('aria-label') || '')); if (!e) return null; e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }); if (ip) { await p.waitForTimeout(300); await p.touchscreen.tap(ip[0], ip[1]); await p.waitForTimeout(300); await p.keyboard.type('Moje novo'); await p.waitForTimeout(300); await click(/^U redu$/, true); await p.waitForTimeout(500); } else console.log('   (nema polja Naziv)');
  await top(); await click(/^Natrag$/); await p.waitForTimeout(1200);
  console.log('c) nakon nove analize:', JSON.stringify(await list()), JSON.stringify(await state()));
  const lc = await list(); const at = (x) => /@(\d+),(\d+) š(\d+)/.exec(x).slice(1).map(Number);
  expect('c) nova analiza s nazivom na vrhu popisa', same(await names(), ['Moje novo', 'Pošip', 'Graševina']));
  expect('c) dvije u retku (iste širine, prve dvije u istom retku, treća ispod)', lc.length === 3 && Math.abs(at(lc[0])[1] - at(lc[1])[1]) <= 6 && at(lc[2])[1] > at(lc[0])[1] + 40 /* (plutaju do 3 px) */ && at(lc[0])[2] === at(lc[1])[2] && at(lc[0])[2] < 200);
  await top(); await p.waitForTimeout(300); await p.screenshot({ path: 'nacrti-1.png' });
  // d) nastavi Graševinu
  await click(/^Nastavi analizu: Graševina$/); await p.waitForTimeout(1800);
  // (kategorije se listaju vodoravno i krajnje imaju kopije izvan zaslona: broji se ona koja je na zaslonu – Vidno)
  const filled = await p.evaluate(() => [...document.querySelectorAll('[dir=auto]')].filter((e) => /^\d+ od \d+/.test((e.innerText || '').trim()) && e.checkVisibility() && !e.closest('[aria-hidden="true"]') && !e.closest('[inert]') && e.getBoundingClientRect().left >= 0 && e.getBoundingClientRect().right <= innerWidth).map((e) => e.innerText.trim())[0]);
  const sd = await state(); console.log('d) nastavljena Graševina:', JSON.stringify(sd), '| ispunjeno:', filled);
  expect('d) nastavljena Graševina sa svojim odgovorom (i na zaslonu: „1 od …”)', sd.trenutna === 'demo-grasevina' && sd.odgovora === 1 && /^1 od \d+$/.test(filled || ''));
  await top(); await click(/^Natrag$/); await p.waitForTimeout(1200);
  console.log('   natrag na popis:', JSON.stringify(await list()));
  expect('d) nastavljena je sada prva', same(await names(), ['Graševina', 'Moje novo', 'Pošip']));
  // e) obriši Pošip pa vrati („Obrisano · Vrati” u istoj kućici)
  const undoShown = () => p.evaluate(() => [...document.querySelectorAll('[role=button]')].filter((e) => /^Vrati analizu: /.test(e.getAttribute('aria-label') || '') && e.checkVisibility({ opacityProperty: true }) && !e.closest('[aria-hidden="true"]')).map((e) => { const cell = e.parentElement; const t = [...cell.querySelectorAll('[dir=auto]')].filter((x) => !x.closest('[aria-hidden="true"]')).map((x) => x.innerText.trim()).filter(Boolean); return t.join(' · ') + ' (' + e.getAttribute('aria-label') + ')'; }));
  await click(/^Obriši započetu analizu: Pošip$/); await p.waitForTimeout(1400);
  const ue = await undoShown(); console.log('e) nakon brisanja Pošipa:', JSON.stringify(await list()), '| na mjestu Pošipa:', JSON.stringify(ue));
  expect('e) Pošip maknut s popisa, na njegovom mjestu „Obrisano · Vrati”', same(await names(), ['Graševina', 'Moje novo']) && ue.length === 1 && /^Obrisano · Vrati \(Vrati analizu: Pošip\)$/.test(ue[0]));
  await p.screenshot({ path: 'nacrti-2.png' });
  await click(/^Vrati analizu: Pošip$/); await p.waitForTimeout(600);
  console.log('   nakon „Vrati”:', JSON.stringify(await list()), JSON.stringify(await state()));
  expect('e) „Vrati”: Pošip opet na istom mjestu', same(await names(), ['Graševina', 'Moje novo', 'Pošip']));
  // f) obriši konačno
  await click(/^Obriši započetu analizu: Pošip$/); await p.waitForTimeout(11600);
  const uf = await undoShown(); console.log('f) nakon isteka:', JSON.stringify(await list()), '| „Obrisano · Vrati” još vidljivo:', uf.length);
  expect('f) nakon isteka Pošip je konačno obrisan', same(await names(), ['Graševina', 'Moje novo']) && uf.length === 0);
  // g) ponovno učitavanje
  await p.waitForTimeout(800); await start();
  console.log('g) nakon ponovnog učitavanja:', JSON.stringify(await list()), JSON.stringify(await state()));
  expect('g) započete analize ostaju i nakon ponovnog učitavanja', same(await names(), ['Graševina', 'Moje novo']));
  console.log('neuspjelo:', fail.length ? fail : 'ništa'); console.log('errors', errs); await b.close();
  if (fail.length || errs.length) process.exitCode = 1;
})();
