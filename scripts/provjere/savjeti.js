// Savjeti (components/Savjeti.tsx): dođu li kad treba i samo tada, vide li se cijeli, ne prekrivaju li ono o čemu govore,
// pojave li se i nestanu glatko i prolazi li dodir kroz njih do aplikacije.
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/savjeti.js <port> <mapa> <tijek> [š] [v] [slova] [jezik] [zasloni]
//   1 prvi dolazak na svaki zaslon · 2 stvarnih 20–40 s bez dodira, isključivanje i ponovno uključivanje · 3 svaki savjet
//   (zasloni zarezom: analiza,nova,trazi,vino,podrum,skola,kviz)      (svaki ~30–60 s)
const { chromium } = require('playwright');
const fs = require('fs');
const [, , PORT = 8783, OUT = '/tmp/savjeti', FLOW = '1', W = 390, H = 844, K = 10, LANG = 'hr', ONLY = ''] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const ok = (x, t) => { if (!x) bad++; console.log(x ? 'u redu ' : 'GREŠKA ', t); };
fs.mkdirSync(OUT, { recursive: true });
const PLACES = {
  analiza: ['a-case', 'a-zapoceto', 'a-nagib', 'a-kartice'],
  nova: ['n-razine', 'n-vrh', 'n-casa', 'n-grozd', 'n-naziv', 'n-etiketa', 'n-natrag', 'n-spremi', 'n-nagib'],
  trazi: ['t-polja', 't-predlosci', 't-sken', 't-kriterij', 't-vino', 't-nagib'],
  vino: ['v-vrh', 'v-nova'],
  podrum: ['p-postavke', 'p-akademija', 'p-kviz', 'p-bodovi', 'p-sort', 'p-nagib'],
  skola: ['s-lekcije'],
  kviz: ['k-iduce'],
};
/** U stranici: što se od savjeta sada vidi (i zapis svake sličice). */
const tools = () => {
  const r = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; };
  window.__tip = () => {
    const z = document.querySelector('[data-zastor="savjet"]'); const bub = z && z.querySelector('[data-solid]'); if (!bub) return null;
    const g = z.querySelector('[data-svjetlo="sjaj"] path');
    const cut = [...bub.querySelectorAll('[dir="auto"]')].filter((e) => { const q = document.createRange(); q.selectNodeContents(e); const i = q.getBoundingClientRect(), o = bub.getBoundingClientRect(); return i.left < o.left + 6 || i.right > o.right - 6 || i.top < o.top + 3 || i.bottom > o.bottom - 3; }).length;
    const b = r(bub);
    // koliko redaka ispod sebe podloga prereže (vodoravni rub prođe kroz slova)
    const half = [...document.querySelectorAll('[dir="auto"], h1, h2, h3')].filter((e) => { if (e.closest('[data-zastor], [inert]') || !e.checkVisibility({ opacityProperty: true })) return false; const q = e.getBoundingClientRect(); if (q.height < 4 || q.left > b[2] - 6 || q.right < b[0] + 6) return false; return [b[1], b[3]].some((y) => y > q.top + 4 && y < q.bottom - 4); }).map((e) => e.innerText.slice(0, 24));
    const col = Math.min(innerWidth, 480), left = (innerWidth - col) / 2;
    return { o: +getComputedStyle(bub).opacity, text: bub.innerText, bub: b, hole: g && g.getAttribute('d') ? r(g) : null, cut, half, near: window.__obrub(z, z.dataset.korak), left, right: left + col, h: innerHeight };
  };
  window.__log = [];
  const step = (t) => { requestAnimationFrame(step); const z = document.querySelector('[data-zastor="savjet"]'); const bub = z && z.querySelector('[data-solid]'); const g = z && z.querySelector('[data-svjetlo="sjaj"]'); window.__log.push({ t, k: bub ? bub.innerText.slice(0, 18) : '', o: bub ? +getComputedStyle(bub).opacity : 0, g: g ? +getComputedStyle(g.parentElement).opacity : 0 }); };
  requestAnimationFrame(step);
};
const smooth = (log, name) => {
  let worst = 0, at = '', seen = 0;
  for (let i = 2; i < log.length; i++) { const a = log[i - 1], c = log[i], n = Math.max(16.7, c.t - a.t, a.t - log[i - 2].t) / 16.7; if (c.o > 0) seen++; const d = Math.max(Math.abs(c.o - (a.k === c.k || !a.k || !c.k ? a.o : 0)), Math.abs(c.g - a.g)) / n; if (d > worst) { worst = d; at = c.k || a.k; } }
  ok(seen > 20 && worst < 0.12, `${name}: savjeti dolaze i odlaze glatko (najveći korak prozirnosti ${worst.toFixed(2)}${at ? ', ' + at : ''}; sličica sa savjetom ${seen})`);
};
const place = (q, name) => {
  const err = [];
  if (q.bub[0] < q.left + 3 || q.bub[2] > q.right - 3 || q.bub[1] < 3 || q.bub[3] > q.h - 3) err.push('rečenica izlazi sa zaslona ' + q.bub.map(Math.round));
  if (q.cut) err.push('tekst izlazi iz podloge');
  if (q.near.length) err.push('obrub dira: ' + q.near.join(', '));
  if (q.hole) { if (q.hole[0] < q.left - 1 || q.hole[2] > q.right + 1 || q.hole[1] < -1 || q.hole[3] > q.h + 1) err.push('sjaj je odrezan ' + q.hole.map(Math.round)); if (q.bub[0] < q.hole[2] - 1 && q.bub[2] > q.hole[0] + 1 && q.bub[1] < q.hole[3] - 1 && q.bub[3] > q.hole[1] + 1) err.push('rečenica prekriva osvijetljeno'); }
  ok(!err.length, `${name.padEnd(12)} ${q.text}${err.length ? ' – ' + err.join('; ') : ''}${q.half.length ? '   (siječe: ' + q.half.join(', ') + ')' : ''}`);
};
// zašto se savjet nije pojavio: gdje je njegov dio, što leži preko njega i ima li preko zaslona prozora ili tipkovnice
const ZASTO = (id) => {
  const at = { 'p-postavke': 'postavke', 'p-akademija': 'akademija', 'p-kviz': 'kviz', 'p-bodovi': 'bodovi', 'p-sort': 'sort', 'k-iduce': 'tocan' }[id] || id.slice(2);
  const all = [...document.querySelectorAll(`[data-savjet="${at}"]`)];
  const short = (e) => (e ? `${e.tagName.toLowerCase()} „${(e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').slice(0, 24)}” ${(e.getAttribute('style') || '').slice(0, 60)}` : 'ništa');
  const where = all.map((e) => { const r = e.getBoundingClientRect(); const hit = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).find((x) => !x.closest('[data-zastor]')); return `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}${e.closest('[inert]') ? ' inert' : ''}${hit && (e.contains(hit) || hit.contains(e)) ? '' : `, na vrhu: ${short(hit)}`}`; });
  const modal = [...document.querySelectorAll('[aria-modal="true"], [role="dialog"], [role="alert"]')].filter((e) => !e.closest('[data-zastor]') && !e.closest('[inert]') && e.getBoundingClientRect().height > 0);
  const layer = document.querySelector('[data-zastor="savjet"]');
  return `${location.pathname}, dio „${at}”: ${where.join(' | ') || 'nema ga'}; prozor: ${modal.map(short).join(' | ') || 'nema'}; u polju: ${/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '') ? 'da' : 'ne'}; sloj savjeta: ${layer ? `${layer.getAttribute('data-korak')} „${(layer.innerText || '').slice(0, 30)}”` : 'nema'}; savjeti ${window.__bat.useApp.getState().hints ? 'uključeni' : 'ISKLJUČENI'}`;
};

(async () => {
  const b = await chromium.launch();
  const open = async (hook) => {
    const ctx = await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => ok(false, 'greška u stranici: ' + e.message.slice(0, 200)));
    // (fotografije boca s interneta ovdje znaju ne stići, pa preglednik javi „CORS” – to nije greška aplikacije)
    p.on('console', (m) => m.type() === 'error' && !/openfoodfacts|Failed to load|ERR_|net::/.test(m.text()) && ok(false, 'konzola: ' + m.text().slice(0, 200)));
    await p.addInitScript(require('./obrub'));
    await p.addInitScript(`window.__savjeti = ${JSON.stringify(hook)}; for (const n of ['DeviceOrientationEvent', 'DeviceMotionEvent']) window[n].requestPermission = () => Promise.resolve('granted');`);
    await p.goto(`http://localhost:${PORT}/batonnage/`); await p.evaluate(tools);
    const tip = () => p.evaluate(() => window.__tip());
    const until = async (ms, f) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const q = await tip(); if (f(q)) return { q, ms: Date.now() - t0 }; await wait(60); } return null; };
    const tab = async (n, ms = 1300) => { await p.evaluate((n) => document.querySelector(`[data-savjet="kartica-${n}"]`).click(), n); await wait(ms); };
    const press = (at) => p.evaluate((at) => { const e = [...document.querySelectorAll(`[data-savjet="${at}"]`)].find((x) => { const r = x.getBoundingClientRect(); return r.width > 4 && r.left >= 0 && r.left < innerWidth && !x.closest('[inert]'); }); e.click(); }, at);
    return { p, tip, until, tab, press, on: (q) => !!q && q.o > 0.99, off: (q) => !q, set: (x) => p.evaluate((x) => { window.__savjeti = x; }, x) };
  };
  // (u kvizu se savjet javlja tek kad je na pitanje odgovoreno)
  const answer = async (p) => { const at = await p.evaluate(() => { const ring = [...document.querySelectorAll('[data-ring]')].filter((x) => !x.closest('[inert]') && x.checkVisibility({ visibilityProperty: true })).pop(); const c = [...ring.children].find((x) => !x.hasAttribute('inert')); const r = c.querySelectorAll('button')[1].getBoundingClientRect(); return [r.left + r.width / 2, r.top + 24]; }); await p.touchscreen.tap(...at); };
  const setup = (p, extra) => p.evaluate(([k, lang, extra]) => { const { useApp, DEMO_REVIEWS } = window.__bat; useApp.setState({ textScale: k, lang }); if (extra) { useApp.getState().startNewReview(null, 'Graševina'); useApp.getState().setDraft({ values: { bistroca: ['bistro'] } }); useApp.getState().setReviewOpen(false); useApp.setState({ hintsSeen: ['analiza', 'nova', 'trazi', 'podrum', 'skola', 'vino', 'kviz'], myReviews: DEMO_REVIEWS.slice(0, 6) }); for (let i = 0; i < 3; i++) window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 45, gamma: 2 })); } }, [+K, LANG, extra]);

  if (FLOW === '1') {
    const a = await open({}); const { p, until, on, off, tab, press } = a;
    let was = '';
    // (savjet s prošlog zaslona smije još trenutak blijedjeti, ali se ne smije zadržati)
    const first = async (name, at, max = 5200) => { const old = await until(900, (q) => !q || q.text !== was); if (!old) ok(false, `${name}: savjet s prošlog zaslona nije nestao`); const w = await until(max, (q) => on(q) && q.text !== was); if (!w) return ok(false, `${name}: savjet pri prvom dolasku nije došao`), null; await wait(120); const q = await a.tip(); if (q) place(q, name); was = w.q.text; await p.screenshot({ path: `${OUT}/1-${at}.png` }); return q || w.q; };
    const q = await first('Analiza', 'analiza', 16000);
    // dodir prolazi kroz savjet: donja čaša otvori novu analizu, a savjet se od dodira ugasi
    const c = await p.evaluate(() => { const r = document.querySelector('[data-savjet="nova-casa"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.4]; });
    await p.touchscreen.tap(...c); const g = await until(1500, off); ok(!!g && g.ms < 900, `dodir ugasi savjet (${g ? g.ms : '–'} ms)`); await wait(900);
    ok(await p.evaluate(() => window.__bat.useApp.getState().reviewOpen), 'isti dodir je otvorio novu analizu');
    await first('Nova analiza', 'nova'); await tab('trazi', 300); await first('Traži', 'trazi'); await tab('podrum', 300); await first('Podrum', 'podrum');
    await press('akademija'); await first('Akademija', 'skola'); await p.evaluate(() => history.back()); await wait(1200);
    await press('kviz'); const early = await until(4000, (q) => on(q) && q.text !== was); ok(!early, 'kviz: prije odgovora nema savjeta' + (early ? ': ' + early.q.text : '')); await answer(p); await first('Kviz', 'kviz'); await p.evaluate(() => history.back()); await wait(1200);
    // drugi dolazak: bez savjeta
    await tab('trazi', 300); const again = await until(4500, on); ok(!again, 'pri drugom dolasku na Traži nema savjeta' + (again ? ': ' + again.q.text : ''));
    // sam se ugasi nakon čitanja; nakon ponovnog otvaranja aplikacije ne počinje ispočetka
    smooth(await p.evaluate(() => window.__log), 'prvi dolasci'); void q;
    await p.goto(`http://localhost:${PORT}/batonnage/`); await p.evaluate(tools); await wait(3000); const re = await until(7500, on); ok(!re, 'nakon ponovnog otvaranja prvi savjeti se ne ponavljaju' + (re ? ': ' + re.q.text : ''));
  }
  if (FLOW === '2') {
    const one = async (name) => {
      const a = await open({}); const { p, until, on, off, tab, press } = a;
      const w0 = await until(16000, on); if (!w0) return ok(false, `${name}: nema prvog savjeta`);
      const w1 = await until(12000, off); ok(!!w1, `${name}: prvi savjet se sam ugasi`);
      const t0 = Date.now(); const w2 = await until(43000, on); const s = (Date.now() - t0) / 1000;
      ok(!!w2 && s > 19.5 && s < 41.5, `${name}: sljedeći savjet nakon ${s.toFixed(1)} s bez dodira (20–40)${w2 ? ': ' + w2.q.text : ''}`); if (w2) { await wait(200); const q = await a.tip(); if (q) place(q, name); }
      await p.touchscreen.tap(+W / 2, 20); await until(1200, off);
      if (name !== 'A') return smooth(await p.evaluate(() => window.__log), name);
      // isključeni savjeti ne dolaze; kad se opet uključe, krenu ispočetka
      await a.set({ idle: [400, 700], read: 900 }); await tab('podrum'); await press('postavke'); await wait(1500);
      const pick = async (n) => { await p.evaluate((n) => { const e = [...document.querySelectorAll('[data-savjet="p-savjeti"] [role="button"]')].find((x) => x.innerText.trim() === n); e.scrollIntoView({ block: 'center' }); e.click(); }, n); await wait(300); };
      // (savjet koji je došao dok su se postavke otvarale prvo se ugasi – pravi dodir ga ugasi odmah, a ovdje se klikne iz stranice)
      await pick('Ne'); await until(2500, off); const none = await until(3500, (q) => !!q && q.o > 0.05); await tab('trazi'); const none2 = await until(3500, (q) => !!q && q.o > 0.05); ok(!none && !none2, 'isključeno: savjeta nema ni na Podrumu ni na Traži');
      await a.set({}); await tab('podrum'); await pick('Da'); await tab('trazi', 300); const back = await until(5000, on); ok(!!back, 'opet uključeno: savjet pri dolasku na Traži' + (back ? ': ' + back.q.text : ''));
      smooth(await p.evaluate(() => window.__log), name);
    };
    const touchy = async () => { const a = await open({}); await a.until(16000, a.on); let came = null; for (let k = 0; k < 5 && !came; k++) { await a.p.touchscreen.tap(+W / 2, 20); await a.until(1000, a.off); came = await a.until(8500, a.on); } ok(!came, 'dok korisnik dodiruje zaslon svakih desetak sekundi, savjeta nema'); };
    await Promise.all([one('A'), touchy()]);
  }
  if (FLOW === '3') {
    const a = await open({ only: 'nema' }); const { p, tab, press } = a; await wait(6800); await setup(p, true);
    const go = {
      analiza: () => tab('index'), nova: async () => { await tab('index'); await press('nova-casa'); await wait(1600); },
      trazi: async () => { await p.evaluate(() => window.__bat.useApp.getState().setReviewOpen(false)); await tab('trazi'); }, vino: async () => { await tab('trazi'); await press('vino'); await wait(1800); },
      podrum: () => tab('podrum'), skola: async () => { await tab('podrum'); await press('akademija'); await wait(1800); },
      kviz: async () => { await tab('podrum'); await press('kviz'); await wait(1800); await answer(p); await wait(900); },
    };
    const quiet = () => p.evaluate(() => { window.__savjeti = { only: 'nema' }; window.dispatchEvent(new Event('wheel')); });
    for (const [name, ids] of Object.entries(PLACES)) {
      if (ONLY && !ONLY.split(',').includes(name)) continue;
      await quiet(); await go[name]();
      for (const id of ids) {
        await p.evaluate((id) => {
          const at = { 'n-naziv': 'naziv', 't-kriterij': 'kriterij', 't-vino': 'vino', 'p-sort': 'sort', 'v-nova': 'nova-ovog', 'n-casa': 'vrh', 'n-vrh': 'vrh', 'n-grozd': 'vrh', 'n-nagib': 'vrh', 'v-vrh': 'vrh', 't-predlosci': 'predlosci', 'a-zapoceto': 'zapoceto' }[id];
          const mine = (e) => { const r = e.getBoundingClientRect(); return r.width && r.left >= 0 && r.left < innerWidth && !e.closest('[inert]'); };
          const el = at && [...document.querySelectorAll(`[data-savjet="${at}"]`)].find(mine);
          if (el) el.scrollIntoView({ block: 'center' });
          else for (let e = [...document.querySelectorAll('[data-savjet]')].find((x) => mine(x) && !x.dataset.savjet.startsWith('kart')); e; e = e.parentElement) if (e.scrollTop) e.scrollTop = 0;
          window.__savjeti = { only: id, read: 1e9 };
        }, id);
        const w = await a.until(2600, a.on);
        if (!w && (+W < 360 || +H < 640)) console.log('preskočen', `${id.padEnd(12)} na ovako malom zaslonu nema mjesta`); else if (!w) ok(false, `${id.padEnd(12)} savjet se ne pojavi – ${await p.evaluate(ZASTO, id)}`); else { place(await a.tip(), id); await p.screenshot({ path: `${OUT}/3-${id}.png` }); }
        await quiet(); await wait(380);
      }
      if (name === 'vino' || name === 'skola' || name === 'kviz') { await p.evaluate(() => history.back()); await wait(1000); }
    }
    smooth(await p.evaluate(() => window.__log), 'svi savjeti');
  }
  await b.close(); console.log(bad ? `GREŠAKA: ${bad}` : 'SVE U REDU'); process.exit(bad ? 1 : 0);
})();
