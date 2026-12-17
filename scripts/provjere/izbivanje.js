// Nakon više od minute izbivanja s kartice: red predložaka od početka, sve rastvoreno zatvoreno
// (popis kriterija u Traži, „Moje analize” i opisi stavki u Analizi, postavke u Podrumu). Kraće izbivanje ne dira ništa.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; const real = Date.now.bind(Date); window.__skip = 0; Date.now = () => real() + window.__skip; });
  const tab = async (i) => { await p.touchscreen.tap([65, 195, 325][i], 630); await p.waitForTimeout(1300); };
  const wait = (s) => p.evaluate((s) => { window.__skip += s * 1000; }, s);
  const ok = []; const bad = [];
  const expect = (name, cond, info) => { console.log((cond ? 'OK   ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); (cond ? ok : bad).push(name); };
  const live = `!e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().left >= -2 && e.getBoundingClientRect().left < 390`;
  const btn = (src) => p.evaluate(new Function('src', `const re = new RegExp(src); const e = [...document.querySelectorAll('[role=button]')].find((e) => re.test(e.getAttribute('aria-label') || (e.innerText || '').trim()) && ${live}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, e.getAttribute('aria-expanded')];`), src);
  const tapBtn = async (src) => { let pt = await btn(src); if (!pt) return false; await p.waitForTimeout(350); pt = await btn(src); await p.touchscreen.tap(pt[0], pt[1]); await p.waitForTimeout(900); return true; };
  // —— Traži: red predložaka odskrolan + uključen predložak + otvoren popis kriterija
  await p.goto('http://localhost:8766/batonnage/trazi'); await p.waitForTimeout(6500);
  const tpl = () => p.evaluate(new Function(`const sc = [...document.querySelectorAll('div')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowX) && /Spremi kao predložak/.test(e.innerText) && e.getBoundingClientRect().height < 140 && ${live})[0]; const first = sc ? [...sc.querySelectorAll('[role=button]')].slice(0, 3).map((e) => e.getAttribute('aria-label') || e.innerText) : []; const s = window.__bat.useApp.getState().search; return { x: sc ? Math.round(sc.scrollLeft) : null, prvi: first, ukljuceni: s.tpls || [], kriteriji: s.active.length, popis: [...document.querySelectorAll('[role=button]')].some((e) => /^Zatvori popis$/.test((e.innerText || '').trim()) && ${live}) };`));
  const start = await tpl(); console.log('Traži, početno:', JSON.stringify(start));
  await tapBtn('^Uz ribu$');
  await p.evaluate(new Function(`const sc = [...document.querySelectorAll('div')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowX) && /Spremi kao predložak/.test(e.innerText) && e.getBoundingClientRect().height < 140 && ${live})[0]; sc.scrollLeft = 520;`)); await p.waitForTimeout(500);
  await tapBtn('^\\+ Dodaj kriterij$|^Dodaj kriterij$');
  const set = await tpl(); console.log('Traži, namješteno:', JSON.stringify(set));
  // kratko izbivanje (40 s): ništa se ne dira osim što uključeni predložak dođe na početak
  await tab(0); await wait(40); await tab(1); const short = await tpl();
  expect('40 s izbivanja: predložak ostaje uključen, popis kriterija ostaje otvoren', short.ukljuceni.length === 1 && short.popis, short);
  await p.evaluate(new Function(`const sc = [...document.querySelectorAll('div')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowX) && /Spremi kao predložak/.test(e.innerText) && e.getBoundingClientRect().height < 140 && ${live})[0]; sc.scrollLeft = 520;`)); await p.waitForTimeout(400);
  // dugo izbivanje (2 min)
  await tab(2); await wait(125); await tab(1); await p.waitForTimeout(600); const long = await tpl();
  expect('2 min izbivanja: red predložaka na početku (x = 0)', long.x === 0, long.x);
  expect('2 min: izvorni redoslijed predložaka', JSON.stringify(long.prvi) === JSON.stringify(start.prvi), long.prvi);
  expect('2 min: nijedan predložak ni kriterij, popis kriterija zatvoren', long.ukljuceni.length === 0 && long.kriteriji === 0 && !long.popis, long);
  // —— Podrum: rastvorene postavke
  await tab(2); await tapBtn('^Postavke$'); await p.waitForTimeout(1200);
  const setOpen = () => p.evaluate(() => !!document.querySelector('[role=button][aria-label="Hrvatski"]'));
  expect('Podrum: postavke rastvorene', await setOpen());
  await tab(1); await wait(30); await tab(2); expect('30 s izbivanja: postavke ostaju rastvorene', await setOpen());
  const before = await p.evaluate(() => { const s = window.__bat.useApp.getState(); return [s.lang, s.traziPlain, s.outline, s.accent, s.tiltPref].join('|'); });
  await tab(0); await wait(125); await tab(2); await p.waitForTimeout(1600);
  expect('2 min izbivanja: postavke zatvorene', !(await setOpen()));
  expect('same postavke nepromijenjene', before === await p.evaluate(() => { const s = window.__bat.useApp.getState(); return [s.lang, s.traziPlain, s.outline, s.accent, s.tiltPref].join('|'); }), before);
  // —— Analiza: otvorena analiza s rastvorenim opisom stavke
  await tab(0); await tapBtn('^\\+ Nova analiza$'); await p.waitForTimeout(1400);
  // opis stavke „Boja” („Osnovna nijansa vina…”) pokaže se kad se dodirne njezin naslov
  const DEF = /Osnovna nijansa vina/;
  const defShown = () => p.evaluate(new Function('src', `const re = new RegExp(src); return [...document.querySelectorAll('div[dir=auto]')].some((e) => re.test(e.innerText) && ${live} && e.getBoundingClientRect().height > 4 && +getComputedStyle(e).opacity > 0.5);`), DEF.source);
  const title = await p.evaluate(new Function(`const e = [...document.querySelectorAll('[role=button]')].filter((e) => /^Boja$/.test((e.innerText || '').trim()) && ${live})[0]; if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + 20, r.top + r.height / 2];`));
  console.log('Analiza, naslov stavke „Boja”:', JSON.stringify(title), '| opis prije dodira:', await defShown());
  if (title) { await p.waitForTimeout(400); const t2 = await p.evaluate(new Function(`const e = [...document.querySelectorAll('[role=button]')].filter((e) => /^Boja$/.test((e.innerText || '').trim()) && ${live})[0]; const r = e.getBoundingClientRect(); return [r.left + 20, r.top + r.height / 2];`)); await p.touchscreen.tap(t2[0], t2[1]); await p.waitForTimeout(1800); }
  expect('Analiza: opis stavke rastvoren', await defShown());
  const draft0 = await p.evaluate(() => JSON.stringify(window.__bat.useApp.getState().draft.values));
  await tab(1); await wait(30); await tab(0); expect('30 s izbivanja: opis ostaje rastvoren', await defShown());
  await tab(2); await wait(125); await tab(0); await p.waitForTimeout(900);
  await p.waitForTimeout(1200); expect('2 min izbivanja: opis zatvoren', !(await defShown()));
  expect('analiza i dalje otvorena, odgovori netaknuti', await p.evaluate(() => window.__bat.useApp.getState().reviewOpen) && draft0 === await p.evaluate(() => JSON.stringify(window.__bat.useApp.getState().draft.values)));
  console.log('prošlo', ok.length, '| palo', bad.length ? bad : 'ništa', '| errors', errs); await b.close();
})();
