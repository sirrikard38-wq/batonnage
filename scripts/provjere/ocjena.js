// Ocjena vina u prozoru za spremanje (RateWindow, bg/cep.ts): sedam vadičepa i čepova, svaki pravim prstom.
// Zašto: 31. 12. 2026. vlasnik je tražio da se vadičepi pokreću samo za ručku sa strane, bez kotačića ispod.
// Za svaki provjeri: slika je nacrtana čim se prozor pojavi i cijela je u njemu; prije dodira piše „–” i ne može se spremiti;
// prst pored ručke ne mijenja ocjenu; do kraja je 5,00, natrag 0,00, a ocjena usput samo raste pa samo pada; spremi se točno
// ono što piše. Na kraju: bez zadanog izbora pojavljuju se različiti, a „Odustani” svaki put zatvori prozor.
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/ocjena.js <port> [širina] [slova %] [boja vina] [mapa za slike]   (~40 s)
const { chromium } = require('playwright');
const PORT = process.argv[2] || 8783;
const W = +(process.argv[3] || 390);
const SLOVA = +(process.argv[4] || 10);
const BOJA = process.argv[5] || 'rubin';
const DIR = process.argv[6];
const H = W < 350 ? 568 : 844;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const say = (ok, name, more = '') => {
  if (!ok) bad++;
  console.log((ok ? 'OK     ' : 'GREŠKA ') + name + (more ? ' | ' + more : ''));
};
const RAD = Math.PI / 180;
const luk = (x, y, r, a, b, q) => Array.from({ length: 19 }, (_, i) => a + ((b - a) * i) / 18).map((k) => [x + q * Math.cos(k * RAD) * r, y - Math.sin(k * RAD) * r]);
const crta = (x0, y0, x1, y1, n = 16) => Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]);
const njisi = (n) => Array.from({ length: n }, (_, i) => crta(i % 2 ? 205 : 95, 120, i % 2 ? 95 : 205, 120, 5)).flat();
/** Izrez crteža (lijevo, vrh, visina) kao u bg/cep.ts, put prsta do 5,00, put natrag i mjesto pored predmeta. */
const ALATI = {
  krilati: { box: [0, 10, 284], gore: [luk(165, 132, 88, 62, -72, 1)], dolje: [luk(135, 132, 88, -58, 76, -1)], pored: [150, 250] },
  konobarski: { box: [-49, 34, 260], gore: [luk(176, 190, 112, -4, 80, -1)], dolje: [luk(176, 190, 112, 68, -16, -1)], pored: [200, 270] },
  dugi: { box: [0, 14, 282], gore: [crta(150, 224, 150, 12)], dolje: [crta(150, 30, 150, 250)], pored: [40, 120] },
  pet: { box: [0, 52, 240], gore: [0, 1, 2, 3, 4].map((i) => crta(38 + 56 * i, 172, 38 + 56 * i, 90, 6)), dolje: [4, 3, 2, 1, 0].map((i) => crta(38 + 56 * i, 100, 38 + 56 * i, 180, 6)), pored: null },
  pjenusac: { box: [0, 6, 290], gore: [crta(150, 226, 150, 26)], dolje: [crta(150, 40, 150, 244)], pored: [40, 120] },
  pera: { box: [0, 26, 268], gore: [njisi(11)], dolje: [crta(150, 60, 150, 290), crta(150, 130, 150, 290)], pored: [30, 60] },
  spirala: { box: [12, 80, 174], gore: [crta(62, 150, 276, 150)], dolje: [crta(262, 150, 48, 150)], pored: [150, 240] }
};
(async () => {
  const b = await chromium.launch();
  /** Jedna otvorena aplikacija; vraća radnje nad njom. */
  const aplikacija = async () => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, locale: 'hr-HR', deviceScaleFactor: DIR ? 2 : 1 });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => say(false, 'greška na stranici', e.message.slice(0, 200)));
    await p.addInitScript(() => {
      sessionStorage.setItem('bt-skip-intro', '1');
      window.__savjeti = { only: 'nema' };
    });
    await p.goto(`http://localhost:${PORT}/batonnage/`);
    await p.waitForFunction(() => window.__bat && window.__bat.useApp.persist.hasHydrated(), null, { timeout: 20000 });
    await wait(2200);
    const cdp = await ctx.newCDPSession(p);
    const analiza = async (id) => {
      // (nakon spremanja otvori se stranica vina)
      for (let i = 0; i < 3 && /\/vino\//.test(p.url()); i++) {
        await dodirni('Natrag');
        await wait(900);
      }
      await p.evaluate(([id, slova, boja]) => {
        const A = window.__bat.useApp;
        const vrsta = /zut/.test(boja) ? 'bijelo' : 'crno';
        window.__cep = id || undefined;
        A.setState({ textScale: slova, hints: false, tiltPref: false });
        A.getState().startNewReview(null, 'Plavac Mali Dingač', true);
        A.getState().setDraft({ type: vrsta, level: 1, year: '2019', alcohol: '13,5', price: 'p2', info: { name: 'Plavac Mali Dingač', producer: 'Kuća Rt', sort: 'Plavac mali', region: 'Dalmacija', type: vrsta }, values: { boja: [boja] } });
      }, [id, SLOVA, BOJA]);
      await wait(1100);
    };
    const nadji = (t, pomakni = true) => p.evaluate(([t, pomakni]) => {
      const e = [...document.querySelectorAll('[role=button],button')].find((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[inert]') && ((e.getAttribute('aria-label') || '') === t || e.textContent.trim() === t));
      if (!e) return null;
      if (pomakni) e.scrollIntoView({ block: 'center' });
      const r = e.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2, e.getAttribute('aria-disabled') === 'true' || e.disabled === true];
    }, [t, pomakni]);
    const dodirni = async (t) => {
      // (gumb u prozoru koji se tek pojavljuje još je proziran, pa ga se pričeka)
      let ima = await nadji(t);
      for (let i = 0; i < 20 && !ima; i++) {
        await wait(100);
        ima = await nadji(t);
      }
      if (!ima) return false;
      await wait(250);
      const c = await nadji(t, false);
      await p.touchscreen.tap(c[0], c[1]);
      return true;
    };
    const stanje = () => p.evaluate(() => {
      const c = document.querySelector('canvas[data-cep]');
      if (!c) return null;
      let s = c.parentElement;
      while (s && !(/auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
      const o = c.getBoundingClientRect();
      const g = [...document.querySelectorAll('[role=button],button')].filter((e) => s && s.contains(e)).map((e) => e.getBoundingClientRect());
      return { ime: c.dataset.cep, r: [o.left, o.top, o.width, o.height], pise: c.getAttribute('aria-valuetext'), sirina: s ? s.scrollWidth - s.clientWidth : 0, desno: Math.max(...g.map((r) => r.right)), lijevo: Math.min(...g.map((r) => r.left)) };
    });
    return { p, ctx, cdp, analiza, nadji, dodirni, stanje };
  };
  const jedan = async (a, id) => {
    const A = ALATI[id];
    const { p, cdp, analiza, nadji, dodirni, stanje } = a;
    const n = `${id} (${W} px, slova ${SLOVA} %)`;
    await analiza(id);
    if (!(await dodirni('Spremi analizu'))) return say(false, n, 'nema gumba za spremanje');
    // prva sličica u kojoj platno postoji: slika je već nacrtana
    const puno = await p.waitForFunction(() => {
      const c = document.querySelector('canvas[data-cep]');
      if (!c || !c.width) return null;
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let k = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 40) k++;
      return { puno: k / (d.length / 4) };
    }, null, { timeout: 6000, polling: 'raf' }).then((h) => h.jsonValue());
    say(puno.puno > 0.02, n + ': nacrtan čim se prozor pojavi', (puno.puno * 100).toFixed(0) + ' % slike');
    await wait(500);
    let s = await stanje();
    say(s.ime === id && s.r[0] >= s.lijevo - 1 && s.r[0] + s.r[2] <= s.desno + 1 && s.sirina <= 0, n + ': slika stane u prozor', `slika ${s.r[2].toFixed(0)}×${s.r[3].toFixed(0)} px`);
    const jav = await nadji('Javno');
    say(s.pise === '–' && !!jav && jav[2], n + ': prije dodira nema ocjene i ne sprema se', s.pise);
    // prst: točke crteža u točke ekrana (ocjena se čita nakon svakog trećeg koraka i na kraju)
    const prst = async (put, cilj) => {
      await p.evaluate(() => document.querySelector('canvas[data-cep]').scrollIntoView({ block: 'center' }));
      await wait(60);
      const r = (await stanje()).r;
      const at = ([x, y]) => ({ x: r[0] + ((x - A.box[0]) / 300) * r[2], y: r[1] + ((y - A.box[1]) / A.box[2]) * r[3] });
      const citaj = () => p.evaluate(() => document.querySelector('canvas[data-cep]').getAttribute('aria-valuetext')).then((v) => (v === '–' ? null : +v.replace(',', '.')));
      const niz = [];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at(put[0])] });
      for (let i = 1; i < put.length; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at(put[i])] });
        if (i % 3 && cilj === undefined) continue;
        niz.push(await citaj());
        if (niz[niz.length - 1] >= cilj) break;
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      niz.push(await citaj());
      return niz;
    };
    if (A.pored) {
      await prst(crta(A.pored[0], A.pored[1], A.pored[0], A.pored[1] - 40, 6));
      s = await stanje();
      say(s.pise === '–', n + ': prst pored ručke ne mijenja ocjenu', s.pise);
    }
    if (DIR) await p.screenshot({ path: `${DIR}/${id}-${W}-0.png` });
    const raste = [];
    for (const put of A.gore) raste.push(...(await prst(put)));
    const samo = (a, q) => a.every((v, i) => v !== null && (!i || (v - a[i - 1]) * q >= 0));
    s = await stanje();
    say(s.pise === '5,00' && samo(raste, 1), n + ': do kraja je 5,00', `${s.pise}, različitih ocjena usput ${new Set(raste).size}`);
    if (DIR) { await wait(700); await p.screenshot({ path: `${DIR}/${id}-${W}-5.png` }); }
    const pada = [];
    for (const put of A.dolje) pada.push(...(await prst(put)));
    s = await stanje();
    say(s.pise === '0,00' && samo(pada, -1), n + ': natrag je 0,00', s.pise);
    if (id === 'pet') {
      const na = async (i) => {
        await p.touchscreen.tap(s.r[0] + ((38 + 56 * i) / 300) * s.r[2], s.r[1] + ((240 - A.box[1]) / A.box[2]) * s.r[3]);
        await wait(80);
        return (await stanje()).pise;
      };
      const [x, y] = [await na(3), await na(3)];
      say(x === '4,00' && y === '3,00', n + ': dodir boce', `četvrta ${x}, ponovno ${y}`);
      for (const put of A.dolje.slice(2)) await prst(put);
    }
    for (const put of A.gore) if ((await prst(put, 3.4)).pop() >= 3.4) break;
    s = await stanje();
    if (DIR) { await wait(700); await p.screenshot({ path: `${DIR}/${id}-${W}-3.png` }); }
    const prije = await p.evaluate(() => window.__bat.useApp.getState().myReviews.length);
    await dodirni('Javno');
    await wait(900);
    const sprem = await p.evaluate(() => { const r = window.__bat.useApp.getState().myReviews; return { n: r.length, ocjena: r.reduce((a, x) => ((x.createdAt || 0) > (a.createdAt || 0) ? x : a), r[0]).rating }; });
    say(sprem.n === prije + 1 && sprem.ocjena === +s.pise.replace(',', '.'), n + ': spremljeno ono što piše', `piše ${s.pise}, spremljeno ${sprem.ocjena}`);
  };
  const svi = Object.keys(ALATI);
  const red = async () => {
    const a = await aplikacija();
    while (svi.length) await jedan(a, svi.shift());
    return a;
  };
  const [a, drugi] = await Promise.all([red(), red()]);
  await drugi.ctx.close();
  // bez zadanog izbora: svako otvaranje nasumično, a „Odustani” zatvori
  await a.analiza(null);
  const vidio = new Set();
  let zatvoreno = 0;
  for (let i = 0; i < 8; i++) {
    await a.dodirni('Spremi analizu');
    if (!(await a.p.waitForSelector('canvas[data-cep]', { timeout: 4000 }).then(() => true, () => false))) break;
    vidio.add((await a.stanje()).ime);
    await a.dodirni('Odustani');
    if (await a.p.waitForSelector('canvas[data-cep]', { state: 'detached', timeout: 3000 }).then(() => true, () => false)) zatvoreno++;
    else { if (DIR) await a.p.screenshot({ path: `${DIR}/zapelo-${W}.png` }); break; }
  }
  say(vidio.size >= 3, `${W} px: svako otvaranje nasumično`, `${vidio.size} različitih: ${[...vidio].join(', ')}`);
  say(zatvoreno === 8, `${W} px: „Odustani” svaki put zatvori prozor`, `${zatvoreno} od 8`);
  await b.close();
  console.log(bad ? 'PALO: ' + bad : 'SVE U REDU');
  process.exit(bad ? 1 : 0);
})();
