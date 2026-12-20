// Poništavanje filtera nakon više od minute odsutnosti s kartice; uključeni predlošci na početak reda pri povratku; svježe pokretanje prazno
// (Tražilica je sada samo u kartici Traži – u Analizi je više nema –, pa se i upis u polje „Naziv” provjerava ondje.)
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; setInterval(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 70, gamma: 0 })), 100); const real = Date.now.bind(Date); window.__skip = 0; Date.now = () => real() + window.__skip; });
  await p.goto('http://localhost:8766/batonnage/trazi'); await p.waitForTimeout(2200); await p.touchscreen.tap(195, 500); await p.waitForTimeout(2200);
  const vis = `(e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest('[inert]') && e.getBoundingClientRect().left >= -2 && e.getBoundingClientRect().left < 390`;
  const tab = async (i) => { await p.touchscreen.tap([65, 195, 325][i], 630); await p.waitForTimeout(1300); };
  const wait = (s) => p.evaluate((s) => { window.__skip += s * 1000; }, s);
  // ishod svake provjere (uz ispis), da se neuspjeh vidi i u izlaznom kodu
  const fail = []; const expect = (name, cond) => { console.log('   ' + (cond ? 'OK   ' : 'FAIL ') + name); if (!cond) fail.push(name); };
  const searchNow = () => p.evaluate(() => { const s = window.__bat.useApp.getState().search; const lab = [...document.querySelectorAll('[dir=auto]')].find((x) => x.textContent === 'PREDLOŠCI' && !x.closest('[inert]')); const rows = lab ? [...lab.parentElement.querySelectorAll('[role=button]')].map((e) => (e.innerText || '').trim()) : []; return { polja: Object.values(s.f || {}).filter(Boolean).length, predlozaka: (s.tpls || []).length, kriterija: s.active.length, red1: rows[0] || null, red2: rows[10] || null }; });
  const trazi = () => p.evaluate(() => { const s = window.__bat.useApp.getState().search; const lab = [...document.querySelectorAll('[dir=auto]')].find((x) => x.textContent === 'PREDLOŠCI' && !x.closest('[inert]')); const rows = lab ? [...lab.parentElement.querySelectorAll('[role=button]')].filter((e) => e.getAttribute('aria-selected') !== null || true).map((e) => (e.innerText || '').trim() + (e.getAttribute('aria-selected') === 'true' ? '✓' : '')) : []; return JSON.stringify({ polja: Object.fromEntries(Object.entries(s.f || {}).filter(([, v]) => v)), predlozaka: (s.tpls || []).length, kriterija: s.active.length }) + ' | prvi u redovima: ' + rows.slice(0, 3).join(' · ') + ' … ' + rows.slice(10, 12).join(' · '); });
  const tapBtn = async (src) => { const pt = await p.evaluate(([src, vis]) => { const r = new RegExp(src); const e = [...document.querySelectorAll('[role=button]')].find((x) => r.test(x.getAttribute('aria-label') || (x.innerText || '').trim()) && (new Function('e', 'return (' + vis + ')(e)'))(x)); if (!e) return null; e.scrollIntoView({ block: 'center', inline: 'center' }); return 1; }, [src, vis]); if (!pt) return console.log('  (nema', src, ')'); await p.waitForTimeout(350); const q = await p.evaluate(([src, vis]) => { const r = new RegExp(src); const e = [...document.querySelectorAll('[role=button]')].find((x) => r.test(x.getAttribute('aria-label') || (x.innerText || '').trim()) && (new Function('e', 'return (' + vis + ')(e)'))(x)); const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, [src, vis]); await p.touchscreen.tap(q[0], q[1]); await p.waitForTimeout(500); };
  // izvorni redoslijed predložaka (prvi u svakom redu) – za usporedbu nakon poništavanja
  const q0 = await searchNow();
  // upis + dva predloška (treći i sedmi u prvom redu)
  await p.evaluate(() => { const s = window.__bat.useApp.getState(); s.setSearch({ f: { name: 'gra', sort: 'Graševina', type: '', producer: '', year: '', alc: '', rating: '', price: '' } }); });
  await tapBtn('^Uz ribu$'); await tapBtn('^Snažno crno$');
  console.log('1) postavljeno:', await trazi());
  const q1 = await searchNow(); expect('postavljeno: dva polja i dva predloška', q1.polja === 2 && q1.predlozaka === 2 && q1.kriterija > 0);
  // 40 s na Analizi → povratak: sve ostaje, uključeni predlošci na početku reda
  await tab(0); await wait(40); await tab(1);
  console.log('2) nakon 40 s na Analizi:', await trazi());
  const q2 = await searchNow(); expect('40 s izvan Traži: tražilica i predlošci ostaju, uključeni predlošci na početku reda', q2.polja === 2 && q2.predlozaka === 2 && q2.kriterija === q1.kriterija && q2.red1 === 'Uz ribu' && q2.red2 === 'Snažno crno');
  await p.screenshot({ path: 'minuta-predlosci.png', clip: { x: 0, y: 60, width: 390, height: 420 } });
  // 2 min na Podrumu → povratak: sve prazno
  await tab(2); await wait(125); await tab(1);
  console.log('3) nakon 2 min na Podrumu:', await trazi());
  const q3 = await searchNow(); expect('2 min izvan Traži: tražilica prazna, predlošci isključeni i u izvornom redoslijedu', q3.polja === 0 && q3.predlozaka === 0 && q3.kriterija === 0 && !!q0.red1 && q3.red1 === q0.red1 && q3.red2 === q0.red2);
  // 4) polje „Naziv” u tražilici (sada samo u kartici Traži), upisano dodirom i tipkovnicom: 30 s izvan kartice
  //    ostaje, 90 s je prazni (prije se ovo provjeravalo na tražilici u kartici Analiza, koje više nema)
  const naziv = `(x) => x.getAttribute('aria-label') === 'Naziv' && x.checkVisibility({ visibilityProperty: true }) && !x.closest('[inert]') && x.getBoundingClientRect().left >= 0 && x.getBoundingClientRect().left < 390`;
  const findNaziv = (fn) => p.evaluate(([naziv, fn]) => { const e = [...document.querySelectorAll('input')].find(new Function('return (' + naziv + ')')()); return e ? new Function('e', fn)(e) : null; }, [naziv, fn]);
  const nz = async () => { const v = await findNaziv('return e.value'); return v === null ? '?' : '„' + v + '”'; };
  if ((await p.evaluate(() => location.pathname)) !== '/batonnage/trazi') await tab(1);
  await findNaziv("e.scrollIntoView({ block: 'center' }); return 1"); await p.waitForTimeout(300);
  const q = await findNaziv('const r = e.getBoundingClientRect(); return [r.left + 60, r.top + 22]');
  if (!q) throw new Error('nema polja „Naziv” u kartici Traži');
  await p.touchscreen.tap(q[0], q[1]); await p.waitForTimeout(300); await p.keyboard.type('posip', { delay: 40 }); await p.keyboard.press('Escape'); await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.waitForTimeout(500);
  const typed = await nz(); console.log('4) Traži, upisano:', typed); expect('upis u „Naziv”', typed === '„posip”');
  await tab(2); await wait(30); await tab(1); const n30 = await nz(); console.log('   nakon 30 s na Podrumu:', n30); expect('30 s izvan Traži: „Naziv” ostaje', n30 === '„posip”');
  await tab(0); await wait(90); await tab(1); const n90 = await nz(); console.log('   nakon 90 s na Analizi:', n90); expect('90 s izvan Traži: „Naziv” prazan', n90 === '„”');
  // svježe pokretanje: tražilica prazna (ništa se ne sprema)
  await p.evaluate(() => window.__bat.useApp.getState().setSearch({ f: { name: 'teran', sort: '', type: '', producer: '', year: '', alc: '', rating: '', price: '' }, tpls: ['b1'] })); await p.waitForTimeout(700);
  await p.goto('http://localhost:8766/batonnage/trazi'); await p.waitForTimeout(2200); await p.touchscreen.tap(195, 500); await p.waitForTimeout(1800);
  console.log('5) nakon ponovnog pokretanja:', await trazi());
  const q5 = await searchNow(); expect('novo pokretanje: tražilica prazna (ništa se ne sprema)', q5.polja === 0 && q5.predlozaka === 0 && q5.kriterija === 0);
  console.log('ikona teme u kutu postoji?', await p.evaluate(() => !!document.querySelector('[role=switch][aria-label^="Tema"]')));
  console.log('neuspjelo:', fail.length ? fail : 'ništa'); console.log('errors', errs); await b.close();
  if (fail.length || errs.length) process.exitCode = 1;
})();
