// Brzi, dvostruki i istodobni dodiri: nikad dvije stranice odjednom, nikad zaglavljen zaslon, bez pogrešaka
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  const cdp = await ctx.newCDPSession(p);
  const multi = async (pts) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts.map(([x, y], id) => ({ x, y, id })) }); await p.waitForTimeout(40); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  const st = () => p.evaluate(() => { const s = window.__bat.useApp.getState(); const top = document.elementFromPoint(195, 300); return { path: location.pathname.replace('/batonnage', '') || '/', hist: history.length, editor: s.reviewOpen, wineId: s.draft.wineId || null, drafts: (s.drafts || []).length, inert: document.querySelectorAll('[inert]').length, topOk: !!top && top.tagName !== 'HTML' && top.tagName !== 'BODY', modal: !!document.querySelector('[aria-modal=true]') }; });
  const centre = async (loc) => { const r = await loc.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const find = (re, n = 0) => p.evaluate(([src, n]) => { const re = new RegExp(src); const els = [...document.querySelectorAll('[role=button],[role=link]')].filter((e) => !e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true }) && re.test(e.getAttribute('aria-label') || e.innerText || '')).map((e) => e.getBoundingClientRect()).filter((r) => r.left >= 0 && r.left < 390 && r.top > 60 && r.bottom < 600 && r.height > 20); const r = els[n]; return r ? [r.left + Math.min(60, r.width / 2), r.top + r.height / 2] : null; }, [re.source, n]);
  const backs = async () => { let n = 0; while (/^\/vino\/|^\/skola|^\/kviz|^\/analiza/.test((await st()).path) && n < 5) { await p.goBack(); await p.waitForTimeout(1200); n++; } return n; };
  const fail = [];
  const expect = (name, cond, s) => { console.log((cond ? 'OK   ' : 'FAIL ') + name + ' ' + JSON.stringify(s)); if (!cond) fail.push(name); };
  await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(5200);
  const s0 = await st(); console.log('početak', JSON.stringify(s0));

  // 1) dvostruki brzi dodir na „+ Nova analiza”
  let [x, y] = await centre(p.getByRole('button', { name: 'Nova analiza' }).first());
  await p.touchscreen.tap(x, y); await p.touchscreen.tap(x, y); await p.waitForTimeout(1500);
  let s = await st(); expect('dvostruki dodir na Nova analiza → jedna analiza', s.editor, s);
  await p.goBack(); await p.waitForTimeout(1200); s = await st(); expect('natrag iz analize → popis', !s.editor && s.path === '/', s);

  // 2) dva prsta odjednom: „+ Nova analiza” i kartica Traži
  [x, y] = await centre(p.getByRole('button', { name: 'Nova analiza' }).first());
  await multi([[x, y], [195, 630]]); await p.waitForTimeout(1500);
  s = await st(); expect('dva prsta odjednom (Nova analiza + Traži) → samo jedno', !(s.editor && s.path === '/trazi'), s);
  if (s.editor) { await p.goBack(); await p.waitForTimeout(1200); }
  await p.touchscreen.tap(195, 630); await p.waitForTimeout(1200);

  // 3) Traži: dvostruki brzi dodir na vino → jedna stranica vina
  s = await st(); expect('na kartici Traži', s.path === '/trazi', s);
  const WINE = /Plavac|Graševina|Malvazija|Pošip|Dingač|Babić|Teran/;
  await p.mouse.move(195, 400); await p.mouse.wheel(0, 500); await p.waitForTimeout(700);
  let pt = await find(WINE); console.log('vino na', JSON.stringify(pt));
  await p.touchscreen.tap(pt[0], pt[1]); await p.touchscreen.tap(pt[0], pt[1]); await p.waitForTimeout(1600);
  s = await st(); const opened = /^\/vino\//.test(s.path); let nb = await backs();
  expect(`dvostruki dodir na vino → jedna stranica vina (koraka natrag: ${nb})`, opened && nb === 1, s);
  // 4) na stranici vina: dvaput brzo „natrag”
  await p.touchscreen.tap(pt[0], pt[1]); await p.waitForTimeout(1600);
  const bk = await p.evaluate(() => { const e = [...document.querySelectorAll('[role=button][aria-label="Natrag"]')].filter((e) => !e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true })).pop(); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await p.touchscreen.tap(bk[0], bk[1]); await p.touchscreen.tap(bk[0], bk[1]); await p.waitForTimeout(1600);
  s = await st(); expect('dvostruki dodir na natrag → jedan korak (ostaje u Traži)', s.path === '/trazi' && s.topOk, s);

  // 5) dva vina odjednom (dva prsta)
  const p1 = await find(WINE, 0); const p2 = await find(WINE, 1);
  if (p1 && p2) { await multi([p1, p2]); await p.waitForTimeout(1600); s = await st(); nb = await backs(); expect(`dva vina odjednom → najviše jedna stranica (koraka natrag: ${nb})`, nb <= 1, s); }

  // 6) otvori vino pa odmah (usred prijelaza) natrag pa odmah drugo vino
  pt = await find(WINE); await p.touchscreen.tap(pt[0], pt[1]); await p.waitForTimeout(120);
  await p.goBack().catch(() => {}); await p.waitForTimeout(100);
  await p.touchscreen.tap(pt[0], pt[1]); await p.waitForTimeout(1800);
  s = await st(); nb = await backs(); const s6 = await st();
  expect(`otvori → odmah natrag → odmah opet: dosljedno stanje (koraka natrag: ${nb})`, s.topOk && nb <= 1 && s6.path === '/trazi', s);

  // 7) mahnito lupkanje po traci kartica (30 dodira, 25 ms razmaka), pa mirovanje
  for (let k = 0; k < 30; k++) { await p.touchscreen.tap([65, 195, 325][(k * 7) % 3], 630); await p.waitForTimeout(25); }
  await p.waitForTimeout(1500); s = await st(); expect('lupkanje po karticama → jedna kartica, ništa zaglavljeno', ['/', '/trazi', '/podrum'].includes(s.path) && s.topOk, s);
  // traka kartica: svaka oznaka ima sivi natpis i preko njega zlatni koji svijetli samo na odabranoj kartici
  // (traka počinje točno na y = 600, pa se gleda sve od 590 naniže)
  const shown = await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].filter((e) => e.getBoundingClientRect().top > 590 && /ANALIZA|TRAŽI|PODRUM/.test(e.innerText)).map((e) => { const lit = [...e.querySelectorAll('div[dir=auto]')].map((d) => Number(getComputedStyle(d.parentElement).opacity)); return e.innerText.trim().split('\n')[0] + ':' + (lit.length > 1 ? lit[lit.length - 1].toFixed(2) : '?'); }));
  console.log('traka (svjetlo oznake):', shown.join(' | '));
  const litTab = shown.filter((x) => Number(x.split(':')[1]) > 0.5).map((x) => x.split(':')[0]);
  expect('lupkanje po karticama → svijetli samo oznaka odabrane kartice', litTab.length === 1 && litTab[0] === ({ '/': 'ANALIZA', '/trazi': 'TRAŽI', '/podrum': 'PODRUM' })[s.path], { svijetli: litTab, path: s.path });

  // 8) Podrum → Sommelierska akademija (bivša „Škola vina”, i dalje na /skola): dvostruki dodir → jedna stranica
  // (podsjetnik na kviz ispod nje kaže „…iz Sommelierske akademije”, pa se traži točan naziv)
  await p.touchscreen.tap(325, 630); await p.waitForTimeout(1200);
  const sk = p.locator('[role=button]').filter({ hasText: 'Sommelierska akademija' }).first(); [x, y] = await centre(sk);
  await p.touchscreen.tap(x, y); await p.touchscreen.tap(x, y); await p.waitForTimeout(1700);
  s = await st(); const nb8 = await backs(); expect(`dvostruki dodir na Akademiju → jedna stranica (koraka natrag: ${nb8})`, s.path === '/skola' && nb8 === 1, s);
  s = await st(); expect('natrag iz Akademije → Podrum', s.path === '/podrum' && s.topOk, s);

  // 9) spremanje analize: dvostruki dodir na „Spremi”
  await p.touchscreen.tap(65, 630); await p.waitForTimeout(1200);
  [x, y] = await centre(p.getByRole('button', { name: 'Nova analiza' }).first()); await p.touchscreen.tap(x, y); await p.waitForTimeout(1600);
  const before = await p.evaluate(() => window.__bat.useApp.getState().myReviews.length);
  const save = p.getByRole('button', { name: /^Spremi/ }).last();
  if (await save.count()) { await save.evaluate((e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); [x, y] = await centre(save); await p.touchscreen.tap(x, y); await p.touchscreen.tap(x, y); await p.waitForTimeout(1800); }
  const after = await p.evaluate(() => window.__bat.useApp.getState().myReviews.length);
  s = await st(); expect(`dvostruki dodir na Spremi → najviše jedna nova analiza (${before} → ${after})`, after - before <= 1 && s.topOk, s);
  console.log('neuspjelo:', fail.length ? fail : 'ništa'); console.log('errors', errs); await b.close();
  // neuspjela provjera (ili pogreška na stranici) vidi se i u izlaznom kodu, ne samo u ispisu
  if (fail.length || errs.length) process.exitCode = 1;
})();
