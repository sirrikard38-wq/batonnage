// kartice.js <port> [usporenje = 1]: nakon svake promjene kartice adresa, ekran i svjetlo u traci moraju pokazivati istu karticu.
// Dodir odmah nakon pokretanja, dva brza dodira, dva brza „natrag”; na kraju i film prijelaza (stara kartica se ne smije vratiti
// na ekran kad je nova već stigla). Nakon izmjena u `(tabs)/_layout.tsx`, `nav.ts` ili `tabAway.ts`.
const { chromium } = require('playwright');
const port = process.argv[2] || 8783, sporo = +(process.argv[3] || 1);
const base = `http://localhost:${port}/batonnage/`;
const IMENA = ['index', 'trazi', 'podrum'];
(async () => {
  const b = await chromium.launch();
  let pad = 0;
  const otvori = async (cekaj) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    await c.addInitScript(() => { try { sessionStorage.setItem('bt-skip-intro', '1'); } catch (e) { /* */ } window.__savjeti = { only: 'nema' }; });
    const p = await c.newPage();
    if (sporo > 1) { const k = await c.newCDPSession(p); await k.send('Emulation.setCPUThrottlingRate', { rate: sporo }); }
    await p.goto(base);
    await p.waitForFunction(() => window.__bat && document.querySelector('[data-savjet="kartica-podrum"]'), null, { timeout: 40000, polling: 20 });
    await p.evaluate(() => window.__bat.useApp.setState({ hints: false, tiltPref: false }));
    if (cekaj) await p.waitForTimeout(3200 * Math.min(2, sporo));
    return [c, p];
  };
  // dodir kartice bez čekanja na prst (koordinate se izračunaju u stranici)
  const dodir = (k) => `(() => { const e = document.querySelector('[data-savjet="kartica-${k}"]'); e.click(); return performance.now(); })()`;
  const stanje = (p) => p.evaluate((IMENA) => {
    const bar = document.querySelector('[data-savjet="kartice"]'), sc = [...bar.previousElementSibling.children];
    const vidi = sc.map((s, i) => [IMENA[i], getComputedStyle(s).visibility !== 'hidden' && Math.abs(s.getBoundingClientRect().left) < 20]).filter((x) => x[1]).map((x) => x[0]);
    const svjetlo = [...bar.querySelectorAll('[role="tab"]')].map((t, i) => [IMENA[i], +getComputedStyle(t.lastElementChild).opacity]).filter((x) => x[1] > 0.5).map((x) => x[0]);
    const put = location.pathname.replace('/batonnage', '').replace(/\//g, '') || 'index';
    return { put, vidi: vidi.join('+'), svjetlo: svjetlo.join('+') };
  }, IMENA);
  const sud = async (ime, p, cilj) => {
    await p.waitForTimeout(1500 * Math.min(2, sporo));
    const s = await stanje(p), ok = s.put === s.vidi && s.vidi === s.svjetlo && (!cilj || s.vidi === cilj);
    if (!ok) pad++;
    console.log(ok ? 'PASS' : 'PAD ', ime, JSON.stringify(s), cilj ? 'očekujem ' + cilj : '');
  };
  // 1) odmah nakon pokretanja, prije nego što su sve tri kartice učitane
  for (const ms of [0, 40, 120]) { const [c, p] = await otvori(false); if (ms) await p.waitForTimeout(ms); await p.evaluate(dodir('podrum')); await sud(`pokretanje + ${ms} ms → Podrum`, p, 'podrum'); await c.close(); }
  const [c, p] = await otvori(true);
  // 2) dva brza dodira: drugi vrijedi i dok prvi prijelaz još traje
  for (const [a, d, ms] of [['trazi', 'podrum', 310], ['trazi', 'podrum', 360], ['trazi', 'podrum', 420], ['trazi', 'index', 340], ['podrum', 'index', 340], ['podrum', 'trazi', 380]]) {
    await p.evaluate(dodir('index')); await p.waitForTimeout(1500 * Math.min(2, sporo));
    await p.evaluate(([x, y, ms]) => new Promise((ok) => { document.querySelector(`[data-savjet="kartica-${x}"]`).click(); setTimeout(() => { document.querySelector(`[data-savjet="kartica-${y}"]`).click(); ok(); }, ms); }), [a, d, ms]);
    await sud(`${a} pa ${d} nakon ${ms} ms`, p, d);
  }
  // 3) dva brza „natrag” s Podruma
  for (const ms of [60, 150, 250]) {
    await p.evaluate(dodir('index')); await p.waitForTimeout(1500 * Math.min(2, sporo)); await p.evaluate(dodir('podrum')); await p.waitForTimeout(1600 * Math.min(2, sporo));
    await p.evaluate((ms) => new Promise((ok) => { history.back(); setTimeout(() => { history.back(); ok(); }, ms); }), ms);
    await sud(`natrag + natrag nakon ${ms} ms`, p);
  }
  // 4) film: kad nova kartica stigne, stara se više ne pojavi ni na jednu sličicu
  for (const [od, d] of [['index', 'trazi'], ['trazi', 'podrum'], ['podrum', 'index'], ['index', 'podrum']]) {
    await p.evaluate(dodir(od)); await p.waitForTimeout(1700 * Math.min(2, sporo));
    const film = await p.evaluate(([d, IMENA]) => new Promise((ok) => {
      const bar = document.querySelector('[data-savjet="kartice"]'), o = [], t0 = performance.now();
      const k = () => { const s = [...bar.previousElementSibling.children].map((e, i) => [IMENA[i], e]).filter(([, e]) => getComputedStyle(e).visibility !== 'hidden' && Math.abs(e.getBoundingClientRect().left) < 2).map(([i]) => i).join('+'); if (!o.length || o[o.length - 1][1] !== s) o.push([Math.round(performance.now() - t0), s]); if (performance.now() - t0 < 1500) requestAnimationFrame(k); else ok(o); };
      requestAnimationFrame(k); document.querySelector(`[data-savjet="kartica-${d}"]`).click();
    }), [d, IMENA]);
    const i = film.findIndex((x) => x[1] === d), ok = i >= 0 && film.slice(i).every((x) => x[1] === d);
    if (!ok) pad++;
    console.log(ok ? 'PASS' : 'PAD ', `film ${od} → ${d}`, JSON.stringify(film));
  }
  await c.close(); await b.close();
  console.log(pad ? `NE VALJA: ${pad}` : 'SVE PASS');
})();
