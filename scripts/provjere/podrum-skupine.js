// Podrum: analize u skupinama Javno / Privatno; oznaka uvijek svijetli u boji vina, jednake širine; dodir je premjesti
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  await p.goto('http://localhost:8766/batonnage/podrum'); await p.waitForTimeout(6500);
  const made = await p.evaluate(() => { const s = () => window.__bat.useApp.getState(); const ids = ['demo-plavac', 'demo-grasevina', 'demo-rose', 'demo-posip']; const out = []; ids.forEach((id, i) => { s().startReview(id, null, false); let r = s().saveDraft(); for (let k = 0; k < 6 && !r.ok && r.missing; k++) { const vals = { ...s().draft.values }; r.missing.forEach((key) => { const it = window.__bat.ITEM_BY_KEY ? window.__bat.ITEM_BY_KEY[key] : null; vals[key] = [it && it.options[0] ? it.options[0].id : 'x']; }); s().setDraft({ values: vals, year: '2022', alcohol: '13', price: 'p2', public: i % 2 === 0, rating: 3.5 + i * 0.25 }); r = s().saveDraft(); } out.push(r.ok ? 'ok' : JSON.stringify(r)); }); return { out, n: s().myReviews.length, pub: s().myReviews.map((r) => r.public) }; });
  console.log('spremljeno:', JSON.stringify(made)); await p.waitForTimeout(1200);
  const state = () => p.evaluate(() => { const live = (e) => !e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true }); const heads = [...document.querySelectorAll('div[dir=auto]')].filter((e) => /^(JAVNO|PRIVATNO) · \d+$/.test(e.innerText.trim()) && live(e)).map((e) => e.innerText.trim()); const tags = [...document.querySelectorAll('[role=switch]')].filter(live).map((e) => ({ t: e.innerText.trim(), w: Math.round(e.getBoundingClientRect().width), bg: getComputedStyle(e).backgroundColor, on: e.getAttribute('aria-checked') })); return { heads, tags }; });
  const s1 = await state(); console.log('skupine:', s1.heads.join(' | ')); s1.tags.forEach((t) => console.log('  oznaka', JSON.stringify(t)));
  console.log('sve oznake iste širine:', new Set(s1.tags.map((t) => t.w)).size === 1);
  const e = p.locator('[role=switch]').first(); await e.evaluate((x) => x.scrollIntoView({ block: 'center' })); await p.waitForTimeout(500);
  await p.screenshot({ path: 'ps-0.png' });
  const r = await e.boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(900);
  const s2 = await state(); console.log('nakon dodira na prvu oznaku:', s2.heads.join(' | '), '| javnih u spremištu:', await p.evaluate(() => window.__bat.useApp.getState().myReviews.filter((r) => r.public).length));
  console.log('errors', errs); await b.close();
})();
