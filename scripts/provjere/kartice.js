// kartice.js <port> [usporenje = 1] [dio 1|2]: nakon svake promjene kartice adresa, ekran i svjetlo u traci moraju pokazivati istu karticu.
// 1 = dodir odmah nakon pokretanja, dva brza dodira, dva brza „natrag”, film prijelaza (stara kartica se ne smije vratiti na
// ekran kad je nova već stigla); 2 = prst: listanje kartica, kratki povlak, rub, dva povlaka zaredom, prst spušten usred
// klizanja, dodir usred puta, povlak odmah nakon „natrag”. Bez dijela idu oba; dijelovi mogu i usporedno (~50 s svaki).
// Nakon izmjena u `(tabs)/_layout.tsx`, `nav.ts`, `tabAway.ts` ili `swipe.ts`.
const { chromium } = require('playwright');
const port = process.argv[2] || 8783, sporo = +(process.argv[3] || 1), dio = process.argv[4], K = Math.min(3, sporo);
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
    await p.waitForTimeout(950 * K);
    const s = await stanje(p), ok = s.put === s.vidi && s.vidi === s.svjetlo && (!cilj || s.vidi === cilj);
    if (!ok) pad++;
    console.log(ok ? 'PASS' : 'PAD ', ime, JSON.stringify(s), cilj ? 'očekujem ' + cilj : '');
  };
  // 1) odmah nakon pokretanja, prije nego što su sve tri kartice učitane
  if (dio !== '2') for (const ms of [0, 40, 120]) { const [c, p] = await otvori(false); if (ms) await p.waitForTimeout(ms); await p.evaluate(dodir('podrum')); await sud(`pokretanje + ${ms} ms → Podrum`, p, 'podrum'); await c.close(); }
  const [c, p] = await otvori(true);
  if (dio !== '2') {
    // 2) dva brza dodira: drugi vrijedi i dok prvi prijelaz još traje
    for (const [a, d, ms] of [['trazi', 'podrum', 310], ['trazi', 'podrum', 360], ['trazi', 'podrum', 420], ['trazi', 'index', 340], ['podrum', 'index', 340], ['podrum', 'trazi', 380]]) {
      await p.evaluate(dodir('index')); await p.waitForTimeout(1000 * K);
      await p.evaluate(([x, y, ms]) => new Promise((ok) => { document.querySelector(`[data-savjet="kartica-${x}"]`).click(); setTimeout(() => { document.querySelector(`[data-savjet="kartica-${y}"]`).click(); ok(); }, ms); }), [a, d, ms]);
      await sud(`${a} pa ${d} nakon ${ms} ms`, p, d);
    }
    // 3) dva brza „natrag” s Podruma
    for (const ms of [60, 150, 250]) {
      await p.evaluate(dodir('index')); await p.waitForTimeout(1000 * K); await p.evaluate(dodir('podrum')); await p.waitForTimeout(1000 * K);
      await p.evaluate((ms) => new Promise((ok) => { history.back(); setTimeout(() => { history.back(); ok(); }, ms); }), ms);
      await sud(`natrag + natrag nakon ${ms} ms`, p);
    }
    // 4) film: kad nova kartica stigne, stara se više ne pojavi ni na jednu sličicu
    for (const [od, d] of [['index', 'trazi'], ['trazi', 'podrum'], ['podrum', 'index'], ['index', 'podrum']]) {
      await p.evaluate(dodir(od)); await p.waitForTimeout(1000 * K);
      const film = await p.evaluate(([d, IMENA]) => new Promise((ok) => {
        const bar = document.querySelector('[data-savjet="kartice"]'), o = [], t0 = performance.now();
        const k = () => { const s = [...bar.previousElementSibling.children].map((e, i) => [IMENA[i], e]).filter(([, e]) => getComputedStyle(e).visibility !== 'hidden' && Math.abs(e.getBoundingClientRect().left) < 2).map(([i]) => i).join('+'); if (!o.length || o[o.length - 1][1] !== s) o.push([Math.round(performance.now() - t0), s]); if (performance.now() - t0 < 1500) requestAnimationFrame(k); else ok(o); };
        requestAnimationFrame(k); document.querySelector(`[data-savjet="kartica-${d}"]`).click();
      }), [d, IMENA]);
      const i = film.findIndex((x) => x[1] === d), ok = i >= 0 && film.slice(i).every((x) => x[1] === d);
      if (!ok) pad++;
      console.log(ok ? 'PASS' : 'PAD ', `film ${od} → ${d}`, JSON.stringify(film));
    }
  }
  // 5) prst (pravi dodiri): povlak počinje na mjestu koje nema svoje vodoravno pomicanje
  if (dio !== '1') {
    const cdp = await c.newCDPSession(p);
    const mjesto = () => p.evaluate(() => { for (let y = 620; y > 200; y -= 20) { let e = document.elementFromPoint(195, y), ok = !!e; for (; e && e !== document.body; e = e.parentElement) { const ox = getComputedStyle(e).overflowX; if (((ox === 'auto' || ox === 'scroll') && e.scrollWidth > e.clientWidth + 2) || e.closest('input, [data-noswipe]')) { ok = false; break; } } if (ok) return y; } return 400; });
    const povuci = async (dx, ms, y) => {
      const x0 = 195 - dx / 2, N = Math.max(4, Math.round(ms / 16)), t0 = Date.now(), t = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await t('touchStart', x0);
      for (let i = 1; i <= N; i++) { const jos = t0 + (ms * i) / N - Date.now(); if (jos > 0) await new Promise((r) => setTimeout(r, jos)); await t('touchMove', x0 + (dx * i) / N); }
      await t('touchEnd');
    };
    const na = async (k) => { await p.evaluate(dodir(k)); await p.waitForTimeout(1000 * K); return mjesto(); };
    let y = await na('index');
    for (const [ime, dx, cilj] of [['ulijevo s Analize', -260, 'trazi'], ['ulijevo s Traži', -260, 'podrum'], ['ulijevo s Podruma (nema dalje)', -260, 'podrum'], ['udesno s Podruma', 260, 'trazi'], ['udesno s Traži', 260, 'index'], ['udesno s Analize (nema dalje)', 260, 'index'], ['kratki povlak s Analize', -70, 'index']]) {
      await povuci(dx, ime.startsWith('kratki') ? 420 : 220, y); await sud('prst: ' + ime, p, cilj); y = await mjesto();
    }
    for (const ms of [40, 150, 300]) { y = await na('index'); await povuci(-240, 140, y); await p.waitForTimeout(ms); await povuci(-240, 140, y); await sud(`prst: dva povlaka ulijevo, drugi ${ms} ms poslije`, p, 'podrum'); }
    for (const ms of [40, 120]) { y = await na('podrum'); await povuci(240, 140, y); await p.waitForTimeout(ms); await povuci(240, 140, y); await sud(`prst: dva povlaka udesno, drugi ${ms} ms poslije`, p, 'index'); }
    y = await na('index'); await povuci(-240, 140, y); await p.waitForTimeout(40); await povuci(240, 140, y); await sud('prst: povlak ulijevo pa odmah udesno', p, 'index');
    y = await na('index'); await povuci(-240, 140, y); await p.waitForTimeout(40); await povuci(-60, 400, y); await sud('prst: povlak pa odmah kratki spori povlak', p, 'trazi');
    // prst spušten usred klizanja ostane na zaslonu: kad kartica stigne, ekran ga prati od tog mjesta, bez skoka
    {
      y = await na('index'); await povuci(-240, 140, y); await p.waitForTimeout(40);
      const film = p.evaluate(() => new Promise((ok) => {
        const sc = [...document.querySelector('[data-savjet="kartice"]').previousElementSibling.children], o = [], t0 = performance.now(); let pusten = 0;
        window.addEventListener('touchend', () => (pusten = performance.now()), { once: true });
        const k = () => { const t = performance.now(); if (pusten || t - t0 > 4000) return ok(o); o.push([t - t0, sc[1].getBoundingClientRect().left, getComputedStyle(sc[0]).visibility === 'hidden']); requestAnimationFrame(k); };
        requestAnimationFrame(k);
      }));
      await povuci(-330, 1100, y);
      const f = await film, i = f.findIndex((x) => x[2] && Math.abs(x[1]) < 1), za = i < 0 ? [] : f.slice(i);
      const skok = za.slice(1).reduce((m, x, j) => Math.max(m, Math.abs(x[1] - za[j][1]) - 0.3 * (x[0] - za[j][0]) * 2), 0), put = za.length ? za[0][1] - za[za.length - 1][1] : 0;
      const ok = i >= 0 && skok < 8 && put > 60; if (!ok) pad++;
      console.log(ok ? 'PASS' : 'PAD ', `prst spušten usred klizanja: ekran ga prati ${Math.round(put)} px, najveći skok ${skok.toFixed(1)} px`);
      await sud('  pa na Podrum', p, 'podrum');
    }
    for (const [ms, k] of [[60, 'podrum'], [160, 'podrum'], [60, 'index'], [160, 'index']]) { y = await na('index'); await povuci(-240, 140, y); await p.waitForTimeout(ms); await p.evaluate(dodir(k)); await sud(`prst: povlak na Traži, usred puta dodir ${k} (${ms} ms)`, p, k); }
    for (const ms of [30, 120, 350]) { await na('index'); y = await na('podrum'); await p.evaluate(() => history.back()); await p.waitForTimeout(ms); await povuci(240, 160, y); await sud(`prst: povlak udesno ${ms} ms nakon „natrag”`, p); }
  }
  await c.close(); await b.close();
  console.log(pad ? `NE VALJA: ${pad}` : 'SVE PASS');
})();
