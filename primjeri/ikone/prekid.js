// Prekid usred brisanja: brzo mijenjanje mjesta i ikone dok pokret traje – prekid.js <10|20>
const { chromium } = require('playwright');
const [, , IK = '20', DIO = '12'] = process.argv; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 763 }, hasTouch: true, isMobile: true, locale: 'hr-HR' })).newPage();
  const err = []; p.on('pageerror', (e) => err.push(String(e).slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error') err.push(m.text().slice(0, 200)); });
  await p.goto('http://localhost:8797/'); await wait(6500);
  await p.evaluate((n) => window.__ikone.stavi(+n), IK); await wait(400);
  const nadi = (q) => p.evaluate((s) => { const e = [...document.querySelectorAll('#root ' + s)].find((x) => x.getClientRects().length && !x.closest('[inert]')); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, q);
  const stanje = () => p.evaluate(() => { const s = window.__bat.useApp.getState(); return { nacrta: s.drafts.length, moje: s.myReviews.length, slika: !!s.scanPhoto, put: location.pathname }; });
  const Q = { 0: '[aria-label^="Obriši započetu"]', 4: '[aria-label="Ukloni sliku"]', 5: '[aria-label="Ukloni sliku"]', 7: '[aria-label="Očisti filtere"]' };
  let lose = 0;
  // 1) dodirni brisanje pa usred pokreta skoči na drugo mjesto; poslije se vrati – sve mora opet biti tu i dodirljivo
  if (DIO.includes('1')) for (const [od, na] of [[0, 1], [4, 7], [7, 0], [5, 4]]) {
    await p.evaluate((i) => window.__ikone.idi(i), od); await wait(od === 5 ? 3300 : 2400);
    const t = await nadi(Q[od]); if (!t) { console.log('✗ nema ikone na mjestu', od); lose++; continue; }
    await p.touchscreen.tap(t[0], t[1]); await wait(260);
    await p.evaluate((i) => window.__ikone.idi(i), na); await wait(2600);
    await p.evaluate((i) => window.__ikone.idi(i), od); await wait(od === 5 ? 3300 : 2600);
    const u = await nadi(Q[od]); const s = await stanje();
    const vid = await p.evaluate((q) => { const e = [...document.querySelectorAll('#root ' + q)].find((x) => x.getClientRects().length && !x.closest('[inert]')); if (!e) return null; let o = 1; for (let n = e; n && n !== document.body; n = n.parentElement) o *= +getComputedStyle(n).opacity; const g = [...e.querySelectorAll('[data-brisi]')].map((x) => x.dataset.brisi + ':' + getComputedStyle(x).opacity); return { o, g }; }, Q[od]);
    const tri = await p.evaluate(() => { const v = (x) => x.getClientRects().length && !x.closest('[inert]'); return { ikona: [...document.querySelectorAll('#root [aria-label^="Obriši započetu"]')].filter(v).map((x) => x.getAttribute('aria-label').slice(25)).sort().join(), obrisanih: [...document.querySelectorAll('#root [aria-label^="Vrati analizu"]')].filter(v).length }; });
    const ok = !!u && vid && vid.o > 0.95 && (od !== 0 || (tri.ikona === 'Malvazija,Plavac mali,Rosé' && !tri.obrisanih)); if (!ok) lose++; if (od === 0) console.log('   ', JSON.stringify(tri));
    console.log(ok ? '✓' : '✗', `${od} → ${na} → ${od}`, JSON.stringify(vid), JSON.stringify(s)); await p.screenshot({ path: `prekid/${IK}-${od}.png` });
  }
  if (DIO.includes('2')) for (const ms of [90, 700, 4000, 9300]) {
    await p.evaluate(() => window.__ikone.idi(0)); await wait(2400);
    const t = await nadi(Q[0]); await p.touchscreen.tap(t[0], t[1]); await wait(ms); await p.evaluate(() => window.__ikone.idi(0)); await wait(1300);
    const n = await p.evaluate(() => { const v = (x) => x.getClientRects().length && !x.closest('[inert]'); const im = [...document.querySelectorAll('#root [aria-label^="Obriši započetu"]')].filter(v).map((x) => x.getAttribute('aria-label').slice(25)); const ob = [...document.querySelectorAll('#root [aria-label^="Vrati analizu"]')].filter(v).map((x) => x.getAttribute('aria-label').slice(15)); return { im, ob, nacrta: window.__bat.useApp.getState().drafts.length }; });
    const sva = new Set([...n.im, ...n.ob]); const ok = sva.size === 3 && n.im.length <= 3 && n.im.length + n.ob.length <= 4; if (!ok) lose++;
    console.log(ok ? '✓' : '✗', `obriši, pa nakon ${ms} ms opet „Započete analize”:`, JSON.stringify(n));
  }
  // 2) brzo mijenjanje ikone 12 puta, i usred brisanja
  await p.evaluate(() => window.__ikone.idi(0)); await wait(2400);
  for (let i = 0; i < 12; i++) { await p.evaluate((n) => window.__ikone.stavi(n), i % 2 ? 20 : 10); await wait(60); }
  await p.evaluate((n) => window.__ikone.stavi(+n), IK); await wait(600);
  const t = await nadi(Q[0]); await p.touchscreen.tap(t[0], t[1]); await wait(300); await p.evaluate((n) => window.__ikone.stavi(n), IK === '10' ? 20 : 10); await wait(2200);
  const g = await p.evaluate(() => [...document.querySelectorAll('#root [aria-label^="Obriši započetu"] [data-brisi]')].filter((x) => x.getClientRects().length).map((x) => x.dataset.brisi + ':' + getComputedStyle(x).opacity).join(' '));
  console.log('ikona nakon zamjene usred brisanja:', g, JSON.stringify(await stanje())); await p.screenshot({ path: `prekid/${IK}-zamjena.png` });
  console.log('greške:', JSON.stringify(err)); console.log(lose || err.length ? 'NIJE' : 'PROLAZ'); await b.close();
})();
