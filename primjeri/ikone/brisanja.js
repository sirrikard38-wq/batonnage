// Svako brisanje pravim dodirom, s obje ikone: brisanja.js <10|20> [mjesta] [širina] [visina]
// Mjeri u svakoj sličici: ikonu koja se miče, visinu sadržaja (bez skoka) i što je na kraju obrisano; zatim se s trake
// ponovno dođe na isto mjesto i opet mora imati što obrisati.
const { chromium } = require('playwright');
const [, , K = '10', KOJA = '', W = '390', H = '763', TEMA = 'prozirna'] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const GUMB = [
  '[aria-label^="Obriši započetu"]', '[aria-label="× Sorta"]', '[aria-label^="×  "]', '[data-mjesto=predlozak]', '[aria-label="Ukloni sliku"]',
  '[aria-label="Ukloni sliku"]', '[aria-label="Obriši analizu"]', '[aria-label="Očisti filtere"]', '[aria-label="Obriši sve moje podatke"]',
];
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'hr-HR' })).newPage();
  let lose = 0; const zlo = (s) => { lose++; console.log('  ✗', s); };
  p.on('pageerror', (e) => zlo('greška ' + e.message.slice(0, 220)));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_|net::/.test(m.text())) zlo('konzola ' + m.text().slice(0, 200)); });
  await p.goto('http://localhost:8797/'); await p.waitForFunction(() => window.__ikone && document.querySelector('#st.tu'), null, { timeout: 25000 });
  await p.evaluate((puna) => window.__bat.useApp.setState({ traziPlain: !puna }), TEMA === 'puna'); await wait(700);
  await p.evaluate((k) => window.__ikone.stavi(+k), K);
  const imena = await p.evaluate(() => window.__ikone.MJESTA.map((m) => m[0]));
  const st = () => p.evaluate(() => { const s = window.__bat.useApp.getState(); return { zap: s.drafts.length + (s.draft.wineId ? 1 : 0), sorta: s.search.f && s.search.f.sort, krit: s.search.active.length, predl: s.myTemplates.length, sken: s.scanPhoto, slika: s.draft.photo, moje: s.myReviews.length, filt: Object.keys((s.podrumView && s.podrumView.sel) || {}).filter((k) => s.podrumView.sel[k].length).length, put: location.pathname }; });
  const tap = async (sel) => { const r = await p.evaluate((q) => { const e = [...document.querySelectorAll('#root ' + q)].find((x) => x.getClientRects().length && !x.closest('[inert]')); if (!e) return null; const c = e.getBoundingClientRect(); return [c.left + c.width / 2, c.top + c.height / 2]; }, sel); if (!r) return false; await p.touchscreen.tap(r[0], r[1]); return true; };
  const mirno = () => p.waitForFunction((q) => { const e = [...document.querySelectorAll('#root ' + q)].find((x) => x.getClientRects().length && !x.closest('[inert]')); const c = e && e.getBoundingClientRect(); const m = c && c.top > 0 && c.bottom < innerHeight ? Math.round(c.top / 2) + ',' + Math.round(c.left / 2) : ''; const z = window.__zz || (window.__zz = { m: '', t: 0 }); if (m !== z.m) { z.m = m; z.t = performance.now(); } if (m && performance.now() - z.t > 450) { window.__zz = null; return true; } return false; }, sada, { timeout: 9000, polling: 50 }).then(() => true, () => false);
  let sada = '';
  for (let i = 0; i < 9; i++) {
    if (KOJA && !KOJA.split(',').includes(String(i))) continue;
    for (let krug = 0; krug < 2; krug++) {
      sada = GUMB[i];
      await p.evaluate((n) => window.__ikone.idi(n), i);
      if (!(await mirno())) { zlo(`${imena[i]} (${krug + 1}. put): ikona nije na zaslonu`); await p.screenshot({ path: `s1/zlo-${K}-${i}.png` }); continue; }
      const prije = await st();
      if (i === 6 || i === 8) { await tap(GUMB[i]); await wait(420); sada = '[aria-label="Sigurno? Dodirni ponovno"],[aria-label^="Sigurno obrisati"],[aria-label^="Sigurno?"]'; }
      // snimaj: visina sadržaja klizne liste i položaj svega ispod ikone
      await p.evaluate((q) => {
        const g = [...document.querySelectorAll('#root ' + q)].find((x) => x.getClientRects().length && !x.closest('[inert]'));
        const iks = g && [...g.querySelectorAll('[data-brisi]')].find((x) => +getComputedStyle(x).opacity > 0.5);
        let s = g; while (s && !(/(auto|scroll)/.test(getComputedStyle(s).overflowY) && s.scrollHeight > s.clientHeight + 1)) s = s.parentElement;
        const o = (window.__sn = { t0: performance.now(), r: [], ide: true });
        const korak = () => { if (!o.ide) return; o.r.push([Math.round(performance.now() - o.t0), s ? s.scrollHeight : 0, iks && iks.isConnected ? iks.getAnimations({ subtree: true }).length : -1, s ? Math.round(s.scrollTop) : 0]); requestAnimationFrame(korak); };
        korak();
      }, sada);
      if (!(await tap(sada))) { zlo(`${imena[i]}: nema gumba ${sada}`); continue; }
      await wait(i === 6 ? 2300 : 2100);
      const r = await p.evaluate(() => { window.__sn.ide = false; return window.__sn.r; });
      const poslije = await st();
      const rad = r.filter((x) => x[2] > 0); let skok = 0, kad = 0; for (let n = 1; n < r.length; n++) { const d = Math.abs(r[n][1] - r[n - 1][1]); if (d > skok) { skok = d; kad = r[n][0]; } }
      const dt = Math.max(...r.slice(1).map((x, n) => x[0] - r[n][0]));
      const ok = [poslije.zap < prije.zap, poslije.sorta === '', poslije.krit < prije.krit, poslije.predl < prije.predl, !poslije.sken, !poslije.slika, poslije.moje < prije.moje, poslije.filt === 0, poslije.moje === 0 && poslije.zap === 0][i];
      if (!ok) zlo(`${imena[i]} (${krug + 1}. put): nije obrisano ${JSON.stringify(prije)} → ${JSON.stringify(poslije)}`);
      if (!rad.length) zlo(`${imena[i]}: ikona se nije pomaknula`);
      console.log(`${ok ? '✓' : '✗'} ${imena[i]} ${krug + 1}. put | pokret ikone ${rad.length ? rad[0][0] + '–' + rad[rad.length - 1][0] : '–'} ms | visina ${r[0][1]} → ${r[r.length - 1][1]}, najveći skok u jednoj sličici ${skok} px (na ${kad} ms) | najduža sličica ${dt} ms`);
      if (i === 0 && krug === 0) { // „Vrati”
        const v = await tap('[aria-label^="Vrati"]'); await wait(1300); const z = await st();
        const cijela = await p.evaluate(() => { const g = [...document.querySelectorAll('#root [aria-label^="Obriši započetu"]')].filter((x) => x.getClientRects().length); return g.map((x) => { const s = [...x.querySelectorAll('[data-brisi]')].find((y) => +getComputedStyle(y).opacity > 0.5); return !!s && [...s.querySelectorAll('*')].every((e) => +getComputedStyle(e).opacity > 0.9 && getComputedStyle(e).transform === 'none' && e.getAnimations().length === 0); }); });
        if (!v || z.zap !== prije.zap || cijela.includes(false)) zlo(`„Vrati”: ${v} ${z.zap}/${prije.zap} ikone ${cijela}`); else console.log('  ✓ „Vrati” vrati analizu i cijelu ikonu');
      }
    }
  }
  console.log(lose ? 'PALO ' + lose : 'PROLAZ');
  await b.close();
})();
