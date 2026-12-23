// 1) čaša u Analizi stvarno živi (i nakon što se zaslon izmjeri); 2) Javno / Privatno: dva prekidača, oba = sve;
// 3) odabrani filteri u Podrumu i odabrani odgovori u kriterijima Traži pri povratku na karticu stoje prvi
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  const fail = []; const ok = (name, cond, info) => { console.log((cond ? 'OK   ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); if (!cond) fail.push(name); };
  await p.goto('http://localhost:8766/batonnage/'); await p.waitForTimeout(7000);
  // 1) otisak platna čaše kroz 3 s
  const print = () => p.evaluate(() => { const c = document.querySelector('[data-glass] canvas'); if (!c) return null; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4 * 13) s = (s * 31 + d[i] + d[i + 3] * 7) % 1000000007; return s; });
  const prints = []; for (let k = 0; k < 6; k++) { prints.push(await print()); await p.waitForTimeout(500); }
  ok('čaša u Analizi se miče (različite sličice kroz 3 s)', new Set(prints).size >= 3, prints.length + ' sličica, različitih ' + new Set(prints).size);
  // 2) analize: 2 javne, 2 privatne
  await p.evaluate(() => { const s = () => window.__bat.useApp.getState(); ['demo-plavac', 'demo-grasevina', 'demo-rose', 'demo-posip'].forEach((id, i) => { s().startReview(id, null, false); let r = s().saveDraft(); for (let k = 0; k < 6 && !r.ok && r.missing; k++) { const vals = { ...s().draft.values }; r.missing.forEach((key) => { vals[key] = ['x:test']; }); s().setDraft({ values: vals, year: '2022', alcohol: '13', price: 'p2', public: i % 2 === 0, rating: 3.5 }); r = s().saveDraft(); } }); });
  await p.touchscreen.tap(325, 630); await p.waitForTimeout(1500);
  const live = `!e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().left >= -2 && e.getBoundingClientRect().left < 390`;
  const state = () => p.evaluate(new Function(`const chips = [...document.querySelectorAll('[role=button]')].filter((e) => ${live} && /^(Javno|Privatno|Sve) · \\d+$/.test((e.getAttribute('aria-label') || e.innerText).trim())).map((e) => (e.getAttribute('aria-label') || e.innerText).trim() + (e.getAttribute('aria-pressed') === 'true' ? ' ✓' : '')); const heads = [...document.querySelectorAll('div[dir=auto]')].filter((e) => ${live} && /^(JAVNO|PRIVATNO) · \\d+$/.test(e.innerText.trim())).map((e) => e.innerText.trim()); const rows = [...document.querySelectorAll('[role=switch]')].filter((e) => ${live}).length; return { chips, heads, rows };`));
  let st = await state(); console.log('Podrum:', JSON.stringify(st));
  ok('samo dva prekidača (bez „Sve”), oba uključena', st.chips.length === 2 && st.chips.every((c) => c.endsWith('✓')) && !st.chips.some((c) => c.startsWith('Sve')), st.chips);
  ok('oba uključena: obje skupine, 4 analize', st.heads.length === 2 && st.rows === 4, st);
  const tapChip = async (re) => { const pt = await p.evaluate(new Function('src', `const re = new RegExp(src); const e = [...document.querySelectorAll('[role=button]')].find((e) => ${live} && re.test((e.getAttribute('aria-label') || e.innerText).trim())); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];`), re.source); await p.waitForTimeout(300); const q = await p.evaluate(new Function('src', `const re = new RegExp(src); const e = [...document.querySelectorAll('[role=button]')].find((e) => ${live} && re.test((e.getAttribute('aria-label') || e.innerText).trim())); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];`), re.source); await p.touchscreen.tap(q[0], q[1]); await p.waitForTimeout(800); };
  await tapChip(/^Javno · \d+$/); st = await state();
  ok('Javno isključeno: samo privatne', st.heads.join() === 'PRIVATNO · 2' && st.rows === 2, st);
  await tapChip(/^Privatno · \d+$/); st = await state();
  ok('oba isključena: nijedna analiza', st.rows === 0, st);
  await tapChip(/^Javno · \d+$/); await tapChip(/^Privatno · \d+$/); st = await state();
  ok('oba opet uključena: sve', st.rows === 4 && st.heads.length === 2, st);
  // 3a) filteri u Podrumu: odaberi zadnju ponuđenu vrijednost, izađi i vrati se → prva
  await tapChip(/^Filteri/);
  const firstRow = () => p.evaluate(new Function(`const box = [...document.querySelectorAll('div[dir=auto]')].find((e) => ${live} && /^VRSTA$/.test(e.innerText.trim())); if (!box) return null; return [...box.parentElement.querySelectorAll('[role=button]')].map((e) => (e.getAttribute('aria-label') || e.innerText).trim());`));
  const before = await firstRow(); console.log('   filter Vrsta prije:', JSON.stringify(before));
  if (before && before.length > 1) {
    await tapChip(new RegExp('^' + before[before.length - 1] + '$'));
    await p.touchscreen.tap(65, 630); await p.waitForTimeout(1200); await p.touchscreen.tap(325, 630); await p.waitForTimeout(1500);
    const filtOpen = await firstRow(); if (!filtOpen) await tapChip(/^Filteri/);
    const after = await firstRow();
    ok('Podrum: odabrana vrijednost filtera prva nakon povratka', after && after[0] === before[before.length - 1], after);
  } else console.log('   (premalo vrijednosti u filteru Vrsta za provjeru)');
  // 3b) Traži: kriterij Boja – odaberi treću ponuđenu boju, izađi, vrati se → prva
  await p.touchscreen.tap(195, 630); await p.waitForTimeout(1500);
  await p.evaluate(() => window.__bat.useApp.getState().setSearch({ active: ['boja'], vals: {}, tpl: null, tpls: [] })); await p.waitForTimeout(800);
  const colours = () => p.evaluate(new Function(`const h = [...document.querySelectorAll('div[dir=auto]')].find((e) => ${live} && e.innerText.trim() === 'Boja' && parseFloat(getComputedStyle(e).fontSize) >= 21); if (!h) return null; let box = h; for (let k = 0; k < 6 && box && box.querySelectorAll('[role=button]').length < 4; k++) box = box.parentElement; return [...box.querySelectorAll('[role=button]')].map((e) => (e.getAttribute('aria-label') || e.innerText).trim()).filter((s) => !/^×/.test(s));`));
  const c0 = await colours(); console.log('   kriterij Boja prije:', JSON.stringify(c0 && c0.slice(0, 5)));
  if (c0 && c0.length > 3) {
    await tapChip(new RegExp('^' + c0[3] + '$'));
    await p.touchscreen.tap(325, 630); await p.waitForTimeout(1200); await p.touchscreen.tap(195, 630); await p.waitForTimeout(1500);
    const c1 = await colours();
    ok('Traži: odabrani odgovor kriterija prvi nakon povratka', c1 && c1[0] === c0[3], c1 && c1.slice(0, 5));
  } else ok('Traži: kriterij Boja nađen', false, c0);
  console.log('palo:', fail.length ? fail : 'ništa', '| errors', errs); await b.close();
})();
