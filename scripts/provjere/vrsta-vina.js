// Promjena vrste vina u analizi: odgovori koje nova vrsta nema (boja, refleksije, slatkoća) ne broje se, ne boje vino i
// ne spremaju; kad se vrsta vrati, opet vrijede.
//   node scripts/provjere/vrsta-vina.js <port>
const { chromium } = require('playwright');
(async () => {
  const port = process.argv[2] || 8783; let pad = 0; const ok = (b, t) => { console.log(b ? 'PASS' : 'PAD ', t); if (!b) pad++; };
  const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await c.addInitScript(() => { try { sessionStorage.setItem('bt-skip-intro', '1'); } catch (e) { /* bez spremišta */ } });
  const p = await c.newPage(); const gr = []; p.on('pageerror', (e) => gr.push(e.message.slice(0, 160)));
  await p.goto(`http://localhost:${port}/batonnage/`); await p.waitForFunction(() => window.__bat && window.__bat.useApp.persist.hasHydrated(), null, { timeout: 30000 }); await p.waitForTimeout(2500);
  await p.evaluate(() => { const A = window.__bat.useApp; A.setState({ hints: false, tiltPref: false }); A.getState().startNewReview(null, undefined, true); A.getState().setDraft({ type: 'crno', level: 3, year: '2020', alcohol: '13', price: 'p2', info: { name: 'Proba vrste', producer: 'Proba', sort: 'Plavac mali', region: 'Dalmacija', type: 'crno' }, values: { boja: ['granat'], refleksije: ['granatne'], bistroca: ['bistro'] } }); });
  await p.waitForTimeout(2200);
  const broj = () => p.evaluate(() => { const e = [...document.querySelectorAll('#root *')].filter((x) => x.children.length === 0 && /^\d+ od \d+$/.test(x.textContent.trim()) && x.getClientRects().length && !x.closest('[inert]')).filter((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })[0]; return e && e.textContent.trim(); });
  const boja = () => p.evaluate(() => window.__vino().want.colour);
  const odaberi = (t) => p.evaluate((t) => { const e = [...document.querySelectorAll('#root *')].filter((x) => x.children.length === 0 && x.textContent.trim() === t && x.getClientRects().length && !x.closest('[inert]')).filter((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })[0]; (e.closest('button,[role=button],[tabindex]') || e).click(); }, t);
  ok((await broj()) === '3 od 6' && (await boja()) === '#7A1F2B', `crno: ${await broj()}, boja ${await boja()}`);
  await odaberi('Bijelo'); await p.waitForTimeout(1500);
  ok((await broj()) === '1 od 6' && (await boja()) === '#E8CF6A', `nakon promjene u bijelo: ${await broj()}, boja ${await boja()}`);
  await odaberi('Crno'); await p.waitForTimeout(1500);
  ok((await broj()) === '3 od 6' && (await boja()) === '#7A1F2B', `natrag u crno: ${await broj()}, boja ${await boja()}`);
  await odaberi('Bijelo'); await p.waitForTimeout(900); await odaberi('Zlatnožuta'); await p.waitForTimeout(1200);
  ok((await broj()) === '2 od 6' && (await boja()) === '#E2B23C', `bijelo, zlatnožuta: ${await broj()}, boja ${await boja()}`);
  await odaberi('Crno'); await p.waitForTimeout(900);
  const r = await p.evaluate(() => { const A = window.__bat.useApp; const s = A.getState().saveDraft(); const v = A.getState().myReviews.find((x) => x.id === s.id); return { ok: s.ok, v: v && v.values }; });
  ok(r.ok && r.v && !(r.v.boja || []).length && r.v.bistroca[0] === 'bistro', `spremljeno kao crno: ${JSON.stringify(r)}`);
  ok(!gr.length, `bez grešaka ${JSON.stringify(gr)}`);
  await b.close(); console.log(pad ? `PAD: ${pad}` : 'SVE PASS'); process.exit(pad ? 1 : 0);
})().catch((e) => { console.log('PAD', e.message.slice(0, 300)); process.exit(1); });
