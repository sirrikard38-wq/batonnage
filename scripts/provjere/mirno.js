// mirno.js <port> [mapa za slike]: aplikacija uz „smanji kretanje” (iPhone: Postavke → Pristupačnost → Kretanje). Ništa se ne miče
// samo od sebe, ali sve mora biti nacrtano i pratiti prst: čaša na vrhu otvorenog vina, boja vina po odgovoru, pozadinska čaša
// pri listanju, svjetlo po kategoriji; loza na Analizi ne prolazi iza započetih analiza. Dok se ništa ne dira, ne crta se ništa.
// Zašto: 2. 1. 2027. na stranici vina i u novoj analizi uz tu postavku nije bilo ni čaše ni boje vina – pozadina se crtala jednom,
// prije nego što se znalo gdje je vrh. Nakon izmjena u `LiveBackground.tsx`, `bg/vino.ts`, `bg/etiketa.ts` ili `SutonStage.tsx`.
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/mirno.js 8783   (~25 s)
const { chromium } = require('playwright');
const port = process.argv[2] || 8767, mapa = process.argv[3];
const baza = `http://localhost:${port}/batonnage/`;
(async () => {
  const b = await chromium.launch(), gr = [];
  let pad = 0;
  const sud = (ok, ime, x = '') => { if (!ok) pad++; console.log(ok ? 'PASS' : 'PAD ', ime, x); };
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await c.addInitScript(() => { try { sessionStorage.setItem('bt-skip-intro', '1'); } catch (e) { /* */ } window.__savjeti = { only: 'nema' }; window.__bgStats = {}; });
  const p = await c.newPage(); p.on('pageerror', (e) => gr.push(String(e)));
  const slika = (ime) => (mapa ? p.screenshot({ path: `${mapa}/${ime}.png` }) : null);
  const spreman = async () => { await p.waitForFunction(() => window.__bat, null, { timeout: 30000 }); await p.evaluate(() => window.__bat.useApp.setState({ hints: false, tiltPref: false })); await p.waitForTimeout(2200); };
  // bijela posuda i vino u njoj (platno u vrhu stranice), boja pozadine u kutu Vidno i udio pozadinske čaše koji se vidi
  const vrh = () => p.evaluate(() => {
    const st = [...document.querySelectorAll('[data-savjet="vrh"]')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').pop();
    const cv = st.querySelector('canvas'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    let bijelo = 0, boja = [0, 0, 0], n = 0;
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 200) continue; if (d[i] > 245 && d[i + 1] > 245 && d[i + 2] > 245) bijelo++; else if (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 50) { n++; boja = boja.map((v, k) => v + d[i + k]); } }
    const v = window.__vino ? window.__vino() : null;
    return { bijelo, vino: n, boja: n ? boja.map((x) => Math.round(x / n)) : null, pozadinska: v ? +v.back.alpha.toFixed(2) : null, kat: v ? +v.cat.toFixed(2) : null };
  });
  const mirovanje = async (ime) => { const a = await p.evaluate(() => ({ ...window.__bgStats })); await p.waitForTimeout(1200); const z = await p.evaluate(() => ({ ...window.__bgStats })); const n = Object.keys(z).reduce((s, k) => s + z[k] - (a[k] || 0), 0); sud(n === 0, `${ime}: u mirovanju se ne crta`, `(${n})`); };
  const listaj = (y) => p.evaluate((y) => { let e = [...document.querySelectorAll('[data-savjet="vrh"]')].filter((x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden').pop(); while (e && !(e.scrollHeight > e.clientHeight + 100 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; e.scrollTop = y; }, y);
  // stranica vina
  await p.goto(baza + 'vino/demo-plavac'); await spreman();
  let v = await vrh(); sud(v.bijelo > 1500 && v.vino > 1500, 'stranica vina: čaša i vino u vrhu', JSON.stringify(v)); await slika('vino');
  await listaj(900); await p.waitForTimeout(300); v = await vrh(); sud(v.pozadinska > 0.5, 'stranica vina: niže je pozadinska čaša', JSON.stringify(v)); await slika('vino-nize'); await mirovanje('stranica vina');
  // popis analiza i nova analiza
  await p.goto(baza); await spreman(); await mirovanje('popis'); await slika('popis');
  await p.evaluate(() => { const A = window.__bat.useApp; A.getState().startNewReview(null, undefined, true); A.getState().setDraft({ type: 'crno', level: 3 }); }); await p.waitForTimeout(1200);
  v = await vrh(); sud(v.bijelo > 1500 && v.vino > 200, 'nova analiza: čaša i vino u vrhu', JSON.stringify(v)); const prije = v.boja; await slika('nova');
  await p.evaluate(() => window.__bat.useApp.getState().setDraft({ values: { boja: ['ljubicasta'] } })); await p.waitForTimeout(400);
  v = await vrh(); sud(v.boja && prije && Math.abs(v.boja[2] - prije[2]) > 15, 'nova analiza: boja vina prati odgovor', JSON.stringify([prije, v.boja]));
  await p.evaluate(() => { const e = [...document.querySelectorAll('[data-savjet="vrh"] [role="button"], [data-savjet="vrh"] button')].filter((x) => x.getAttribute('aria-label') === 'Okusno').pop(); e.click(); }); await p.waitForTimeout(900);
  v = await vrh(); sud(((v.kat % 4) + 4) % 4 === 2, 'nova analiza: svjetlo je na odabranoj kategoriji', JSON.stringify(v)); await slika('okusno'); await mirovanje('nova analiza');
  // loza i započete analize
  await p.evaluate(() => { const A = window.__bat.useApp; A.getState().setDraft({ info: { name: 'Prvo vino', producer: '', sort: '', region: '', type: 'crno' } }); A.setState({ reviewOpen: false }); }); await p.waitForTimeout(1800);
  const zlatno = await p.evaluate(() => {
    const cv = document.querySelector('[data-smeta]').closest('[data-halo]').querySelector(':scope > div > canvas, :scope canvas[aria-hidden]'), g = cv.getContext('2d'), k = cv.width / cv.getBoundingClientRect().width, o = cv.getBoundingClientRect();
    return [...document.querySelectorAll('[data-smeta]')].filter((e) => e.offsetWidth).map((e) => { const r = e.getBoundingClientRect(), s = (r.width * (1 - Number(e.dataset.smeta))) / 2, x = (r.left - o.left + s) * k, w = (r.width - 2 * s) * k; if (w < 2 || r.top > innerHeight) return 0; const d = g.getImageData(x, (r.top - o.top) * k, w, r.height * k).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] - d[i + 2] > 45 && d[i + 1] - d[i + 2] > 22) n++; return n; });
  });
  sud(zlatno.length > 1 && zlatno.every((n) => n < 6), 'loza ne prolazi iza čaša, naslova ni započete analize', JSON.stringify(zlatno)); await slika('zapoceta'); await mirovanje('popis sa započetom');
  sud(!gr.length, 'bez grešaka', JSON.stringify(gr.slice(0, 3)));
  await b.close(); console.log(pad ? `NE VALJA: ${pad}` : 'SVE PASS'); process.exit(pad ? 1 : 0);
})();
