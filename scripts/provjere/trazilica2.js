// Tražilica: novi raspored; Naziv/Vinarija s dovršavanjem i približnim prijedlozima; Vrsta/Sorta/Berba s popisom; Alkohol/Ocjena/Cijena s kotačićem
const { chromium, devices } = require('playwright');
const TAB = process.argv[2] || '';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; setInterval(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 70, gamma: 0 })), 100); });
  await p.goto('http://localhost:8766/batonnage/' + TAB); await p.waitForTimeout(2200); await p.touchscreen.tap(195, 400); await p.waitForTimeout(2500);
  // sve se traži samo na vidljivoj kartici
  await p.evaluate(() => { window.__vis = (e) => e.checkVisibility({ visibilityProperty: true }) && !e.closest('[inert]') && !e.closest('[aria-hidden="true"]') && e.getBoundingClientRect().left >= -2 && e.getBoundingClientRect().left < 390; window.__input = (label) => [...document.querySelectorAll('input')].find((x) => x.getAttribute('aria-label') === label && window.__vis(x)); window.__btn = (re) => [...document.querySelectorAll('[role=button]')].find((x) => re.test(x.getAttribute('aria-label') || (x.innerText || '').trim()) && window.__vis(x)); });
  const state = () => p.evaluate(() => { const inputs = ['Naziv', 'Vinarija'].map((l) => { const e = window.__input(l); const q = e.parentElement.getBoundingClientRect(); return `${l}@${Math.round(q.left)},${Math.round(q.top + window.scrollY)}${e.value ? '=' + e.value : ''}`; }); const picks = [...document.querySelectorAll('[role=button][aria-expanded]')].filter((e) => window.__vis(e) && /^(Vrsta|Sorta|Berba|Alkohol|Ocjena|Cijena)/.test(e.getAttribute('aria-label') || '')).map((e) => { const q = e.getBoundingClientRect(); return `${e.getAttribute('aria-label')}@${Math.round(q.left)},${Math.round(q.top + window.scrollY)}${e.getAttribute('aria-expanded') === 'true' ? ' [otvoreno]' : ''}`; }); return [...inputs, ...picks].join(' | '); });
  const tapEl = async (fn, arg) => { const pt = await p.evaluate(([src, a]) => { const e = (new Function('a', 'return (' + src + ')(a)'))(a); if (!e) return null; e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, [fn.toString(), arg]); if (!pt) { console.log('   (nema elementa za', arg, ')'); return false; } await p.waitForTimeout(250); const pt2 = await p.evaluate(([src, a]) => { const e = (new Function('a', 'return (' + src + ')(a)'))(a); const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, [fn.toString(), arg]); await p.touchscreen.tap(pt2[0], pt2[1]); return true; };
  const tapInput = (label) => tapEl((l) => window.__input(l), label);
  const tapBtn = (src) => tapEl((s) => window.__btn(new RegExp(s)), src);
  const count = () => p.evaluate(() => { const more = window.__btn(/^Prikaži još/); const head = [...document.querySelectorAll('[dir=auto]')].find((x) => /vin[oa]? (ima|imaju)|Nijedno vino/.test(x.textContent || '') && window.__vis(x)); const rows = [...document.querySelectorAll('[role=button]')].filter((e) => window.__vis(e) && /analiz[ae]$|analiza$/.test((e.innerText || '').trim().split('\n').pop() || '')).length; return head ? head.textContent : `redaka ${rows}${more ? ' + ' + more.innerText.trim() : ''}`; });
  const panel = () => p.evaluate(() => { const pn = [...document.querySelectorAll('[data-testid="search-panel"]')].find((e) => window.__vis(e)); if (!pn) return 'nema okvira'; const chips = [...pn.querySelectorAll('[role=button]')].map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\n/g, ' ')); const txt = [...pn.querySelectorAll('[dir=auto]')].filter((e) => !e.closest('[role=button]')).map((e) => e.textContent).join(' / '); return `${txt ? '„' + txt + '” ' : ''}${chips.length} mogućnosti: ${chips.slice(0, 9).join(' · ')}${chips.length > 9 ? ' …' : ''}`; });
  const ghost = () => p.evaluate(() => { const e = [...document.querySelectorAll('[role=button]')].find((x) => /^(Naziv|Vinarija): /.test(x.getAttribute('aria-label') || '') && window.__vis(x)); if (!e) return '(nema nastavka)'; const inp = e.parentElement.querySelector('input'); const q = e.getBoundingClientRect(); const range = document.createRange(); return `nastavak „${e.innerText}” na x=${Math.round(q.left)} (cijelo: ${e.getAttribute('aria-label')})`; });
  const shot = async (name, h = 520) => { const y = await p.evaluate(() => window.__input('Naziv').getBoundingClientRect().top); await p.screenshot({ path: name, clip: { x: 0, y: Math.max(0, y - 64), width: 390, height: Math.min(h, 844 - Math.max(0, y - 64)) } }); };
  console.log((TAB || 'analiza').toUpperCase());
  await p.evaluate(() => window.__input('Naziv').scrollIntoView({ block: 'center' })); await p.waitForTimeout(400);
  console.log(' raspored:', await state());
  // 1) Naziv: dovršavanje
  await tapInput('Naziv'); await p.waitForTimeout(300); await p.keyboard.type('gra', { delay: 60 }); await p.waitForTimeout(700);
  console.log(' Naziv „gra”:', await ghost(), '|', await panel(), '|', await count());
  await shot('t2-naziv.png');
  await p.keyboard.press('Enter'); await p.waitForTimeout(700);
  console.log(' nakon tipke Traži:', (await state()).split(' | ')[0], '|', await count());
  // 2) pogreška u pisanju
  await tapBtn('^× Naziv$'); await p.waitForTimeout(300); await tapInput('Naziv'); await p.waitForTimeout(300); await p.keyboard.type('grasvina', { delay: 50 }); await p.waitForTimeout(900);
  console.log(' Naziv „grasvina”:', await ghost(), '|', await panel(), '|', await count());
  await shot('t2-priblizno.png');
  await tapEl(() => { const pn = [...document.querySelectorAll('[data-testid="search-panel"]')].find((e) => window.__vis(e)); return pn ? pn.querySelector('[role=button]') : null; }); await p.waitForTimeout(800);
  console.log(' dodir na prvi prijedlog:', (await state()).split(' | ')[0], '|', await count(), '| okvir:', await panel());
  // 3) Vinarija
  await tapInput('Vinarija'); await p.waitForTimeout(300); await p.keyboard.type('vinarija b', { delay: 50 }); await p.waitForTimeout(700);
  console.log(' Vinarija „vinarija b”:', await ghost(), '|', await panel());
  await tapEl(() => [...document.querySelectorAll('[role=button]')].find((x) => /^Vinarija: /.test(x.getAttribute('aria-label') || '') && window.__vis(x))); await p.waitForTimeout(600);
  console.log(' dodir na nastavak:', (await state()).split(' | ')[1], '|', await count());
  await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  // 4) Vrsta: popis
  await tapBtn('^Vrsta'); await p.waitForTimeout(700); console.log(' Vrsta otvorena:', await panel()); await shot('t2-vrsta.png');
  await tapBtn('^Bijelo$'); await p.waitForTimeout(700); console.log(' odabrano Bijelo:', (await state()).split(' | ').slice(2, 4).join(' | '), '|', await count(), '| okvir:', await panel());
  // 5) Sorta: popis
  await tapBtn('^Sorta'); await p.waitForTimeout(900); console.log(' Sorta otvorena:', await panel()); await shot('t2-sorta.png');
  await tapBtn('^Graševina$'); await p.waitForTimeout(700); console.log(' odabrana Graševina:', (await state()).split(' | ').slice(2, 4).join(' | '), '|', await count());
  const pickVal = async (label, text) => { const pt = await p.evaluate(([label, text]) => { const e = [...document.querySelectorAll('[role=button]')].find((x) => window.__vis(x) && x.getAttribute('aria-label') === label + ': ' + text && x.getBoundingClientRect().left > 0 && x.getBoundingClientRect().right < 392); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, [label, text]); if (!pt) { console.log('   (nema vrijednosti', text, 'na vidiku)'); return; } await p.touchscreen.tap(pt[0], pt[1]); };
  // 6) Berba
  await tapBtn('^Berba'); await p.waitForTimeout(800); console.log(' Berba otvorena:', await panel());
  await pickVal('Berba', '2023'); await p.waitForTimeout(1900); console.log(' odabrana 2023:', (await state()).split(' | ').slice(4, 6).join(' | '), '|', await count());
  // 7) Alkohol: kotačić
  await tapBtn('^Alkohol'); await p.waitForTimeout(900); console.log(' Alkohol otvoren:', await panel()); await shot('t2-alkohol.png');
  await pickVal('Alkohol', '12,5 %'); await p.waitForTimeout(600); console.log(' dodir na 12,5:', (await state()).split(' | ').slice(4, 6).join(' | '), '|', await count());
  // (kotačić se sam ne zatvara: dodir na vrijednost u sredini je potvrdi i zatvori ga)
  await pickVal('Alkohol', '12,5 %'); await p.waitForTimeout(600); console.log(' dodir na 12,5 u sredini → potvrđeno, zatvoreno:', await panel());
  // 8) Ocjena i Cijena
  await tapBtn('^Ocjena'); await p.waitForTimeout(900); console.log(' Ocjena otvorena:', await panel()); await pickVal('Ocjena', '3,5'); await p.waitForTimeout(500); console.log(' dodir na 3,5:', (await state()).split(' | ').slice(6).join(' | '), '|', await count());
  await tapBtn('^Cijena'); await p.waitForTimeout(900); console.log(' Cijena otvorena:', await panel()); await shot('t2-cijena.png'); await pickVal('Cijena', '25 €'); await p.waitForTimeout(500); console.log(' dodir na 25 €:', (await state()).split(' | ').slice(6).join(' | '), '|', await count());
  await p.waitForTimeout(1700);
  await p.evaluate(() => window.__input('Naziv').scrollIntoView({ block: 'center' })); await p.waitForTimeout(400); await shot('t2-sve.png', 380);
  console.log(' polja u aplikaciji:', await p.evaluate((tab) => { const s = window.__bat.useApp.getState(); return tab ? JSON.stringify(s.search.f) : '(Analiza drži polja u kartici)'; }, TAB));
  // 9) poništavanje
  await tapBtn('^Poništi tražilicu$'); await p.waitForTimeout(800); console.log(' nakon poništavanja:', await state(), '|', await count());
  console.log('errors', errs); await b.close();
})();
