// „Vrati na početno” uz svaku stavku klizača: dodir vrati samo nju, palac glatko sklizne, ostalo ostaje, aplikacija opet izgleda kao prije
const { chromium } = require('playwright');
const [, , DIO = '1', W = '390'] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0; const ok = (x, t) => { if (!x) { bad++; console.log('GREŠKA ', t); } else console.log('u redu ', t); };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: +W, height: 760 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'hr-HR' })).newPage();
  p.on('pageerror', (e) => { bad++; console.log('GREŠKA u stranici', e.message.slice(0, 200)); });
  await p.addInitScript(() => { try { sessionStorage.setItem('bt-skip-intro', '1'); } catch (e) {} });
  const otvori = async () => { await p.goto('http://localhost:8795/'); await p.waitForFunction(() => window.__studio && document.querySelector('#st.tu'), null, { timeout: 20000 }); await wait(900); };
  await otvori();
  // što aplikacija trenutno dobiva od klizača (bez traga ove trake)
  const potpis = () => p.evaluate(() => { const k = document.documentElement, s = window.__bat.useApp.getState(); return JSON.stringify([[...k.style].filter((x) => x.startsWith('--st')).sort().filter((x) => !(x === '--st-fn' && k.style.getPropertyValue(x) === "'DM Serif Display'") && !(x === '--st-ft' && k.style.getPropertyValue(x) === "'Manrope'")).map((x) => x + ':' + k.style.getPropertyValue(x)), [...k.attributes].filter((a) => a.name.startsWith('data-')).map((a) => a.name).sort(), s.textScale, s.traziPlain, window.__bat.ST.z1, window.__bat.ST.z2, window.__bat.ST.n]); });
  const v = () => p.evaluate(() => ({ V: { ...__studio.V }, P: { ...__studio.P } }));
  const gumb = () => p.evaluate(() => { const e = document.querySelector('.st-vrati'), r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, vidi: +getComputedStyle(e).opacity, ime: e.getAttribute('aria-label'), mrtav: e.getAttribute('aria-disabled'), pogodi: !!h && e.contains(h) }; });
  const RAZL = { boja: 210, jac: 30, svj: 50, bslova: 60, bpoz: 60, poz: 40, fn: 9, ft: 6, slova: 30, deb: 200, vel: 114, zaob: 10, nepr: 80, obr: 3.2, isp: 90, sjaj: 250, raz: 160, plut: 1.5, brz: 240 };
  const poc = (await v()).V; const sva = Object.keys(poc);
  if (DIO === '1' || DIO === '2') {
    const moje = sva.filter((_, i) => i % 2 === +DIO - 1);
    const prije = await potpis();
    for (const id of moje) {
      const druga = sva[(sva.indexOf(id) + 7) % sva.length];
      await p.evaluate(([id, a, druga, c]) => { __studio.odaberi(id); __studio.postavi({ [id]: a, [druga]: c }); }, [id, RAZL[id], druga, RAZL[druga]]);
      await wait(850);
      const g = await gumb();
      await p.evaluate(() => { window.__p = []; const e = document.querySelector('.st-prst'), w = document.querySelector('.st-kliz').clientWidth; const k = () => { window.__p.push([performance.now(), new DOMMatrix(getComputedStyle(e).transform).e / w]); if (window.__p.length < 200 && window.__p) window.__pi = requestAnimationFrame(k); }; k(); });
      await p.touchscreen.tap(g.x, g.y); await wait(1250);
      const put = await p.evaluate(() => { cancelAnimationFrame(window.__pi); return window.__p; });
      const n = await v(), g2 = await gumb();
      let korak = 0; for (let i = 1; i < put.length; i++) korak = Math.max(korak, Math.abs(put[i][1] - put[i - 1][1]) / Math.max(1, (put[i][0] - put[i - 1][0]) / 16.7));
      const ost = sva.filter((x) => x !== id && x !== druga).every((x) => Math.abs(n.V[x] - poc[x]) < 1e-6);
      ok(g.pogodi && g.w >= 44 && g.h >= 44 && g.vidi > 0.95 && g.mrtav === 'false' && n.V[id] === poc[id] && Math.abs(n.P[id] - poc[id]) < 1e-6 && Math.abs(n.V[druga] - RAZL[druga]) < 1e-6 && ost && korak < 0.16 && g2.vidi < 0.4 && g2.mrtav === 'true', `${g.ime}: ${RAZL[id]} → ${n.V[id]}; „${druga}” ostaje ${n.V[druga]}; najveći korak palca ${(korak * 100).toFixed(1)} % staze; gumb se priguši (${g2.vidi})`);
      await p.evaluate(([druga, c]) => __studio.postavi({ [druga]: c }), [druga, poc[druga]]); await wait(450);
    }
    await wait(900);
    ok((await potpis()) === prije, 'nakon svih povrataka aplikacija dobiva točno isto kao na početku');
  } else {
    // prazan dodir, nestanak uz „Moji izgledi”, sklopljena traka, tipkovnica, ponovno otvaranje, izbor iz postavki aplikacije
    await p.evaluate(() => __studio.odaberi('vel')); await wait(400);
    let g = await gumb(); const kart = () => p.evaluate(() => location.pathname + '|' + [...document.querySelectorAll('[role=tab][aria-selected=true]')].map((e) => e.getAttribute('aria-label')).join());
    const k0 = await kart(); await p.touchscreen.tap(g.x, g.y); await wait(500);
    ok(JSON.stringify((await v()).V) === JSON.stringify(poc) && (await kart()) === k0, 'na početnom: dodir ne mijenja ništa, ni u aplikaciji');
    await p.evaluate(() => __studio.odaberi('izgledi')); await wait(500); g = await gumb();
    ok(g.vidi < 0.01 && !g.pogodi, '„Moji izgledi”: gumba nema');
    await p.evaluate(() => { __studio.odaberi('raz'); __studio.postavi({ raz: 160, boja: 210 }); }); await wait(900);
    await p.evaluate(() => __studio.visina(true)); await wait(800); g = await gumb();
    const sk = await p.evaluate(() => [document.querySelector('.st-glava').inert, document.querySelector('.st-red').inert, +getComputedStyle(document.querySelector('.st-glava')).opacity]);
    ok(sk[0] && sk[1] && sk[2] < 0.01 && !g.pogodi, 'sklopljena traka: ni nazivi ni gumb ne primaju dodir'); await p.evaluate(() => __studio.visina(false)); await wait(800);
    await p.evaluate(() => document.querySelector('.st-vrati').focus()); await p.keyboard.press('Enter'); await wait(1100);
    let n = await v(); ok(n.V.raz === 100 && n.V.boja === 210, 'tipkovnicom: „Razmak” na 100 %, boja ostaje 210°');
    await otvori(); n = await v(); ok(n.V.raz === 100 && n.V.boja === 210, 'nakon ponovnog otvaranja ostaje kako je namješteno');
    // strelica za skupljanje i dalje radi dodirom
    const s = await p.evaluate(() => { const r = document.querySelector('.st-skupi').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; });
    const mirna = async () => { let z = -1; for (let i = 0; i < 40; i++) { await wait(180); const h = await p.evaluate(() => window.__traka.h); if (h === z) return h; z = h; } return z; };
    await p.touchscreen.tap(s[0], s[1]); await wait(300); const h1 = await mirna();
    await p.touchscreen.tap(+W / 2, 760 - 26); await wait(300); const h2 = await mirna();
    ok(s[2] >= 44 && s[3] >= 44 && h1 === 48 && h2 === 124, `strelica skupi traku (${h1} px) i otvori je (${h2} px)`);
    // boja odabrana u postavkama aplikacije: gumb i nju vrati
    await p.evaluate(() => { __studio.odaberi('boja'); window.__bat.useApp.setState({ accent: 'rose' }); }); await wait(1300); const r1 = (await v()).V.boja;
    g = await gumb(); await p.touchscreen.tap(g.x, g.y); await wait(1200); n = await v();
    ok(Math.abs(r1 - 36) > 2 && n.V.boja === 36, `boja iz postavki (${Math.round(r1)}°) vraćena na 36°`);
  }
  await b.close(); console.log(bad ? `PAD (${bad})` : 'PROLAZ'); process.exit(bad ? 1 : 0);
})();
