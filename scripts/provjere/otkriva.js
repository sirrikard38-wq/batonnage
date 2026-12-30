// Pozadinska čaša u analizi (vlasnik, 30. 12. 2026.: „čim vrh čaše krene nestajati, razmjerno tako se od dna pozadinska čaša
// pojavljuje … koliko se ta čaša vidi, toliko se pozadinska nestane”): za svaku čašu, pri listanju dolje pa natrag gore,
// dio bijele čaše koji je otišao preko vrha zaslona mora biti jednak dijelu pozadinske koji je otkriven od dna. Uz to se na
// samoj slici pozadine traži stalak: ispod granice se mora vidjeti, iznad nje ne smije.
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/otkriva.js <port> [š = 390] [v = 844]   (~45 s)
const { chromium, devices } = require('playwright');
const [PORT = 8783, W = 390, H = 844] = process.argv.slice(2);
const GLASSES = ['iso', 'bordeaux', 'burgundija', 'tulipan', 'flauta', 'coupe', 'bez_stalka', 'dekanter', 'kristal', 'desertna'];
let bad = 0;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: +W, height: +H }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => { bad += 1; console.log('PAD greška na stranici: ' + e.message); });
  await p.addInitScript(() => { sessionStorage.setItem('bt-skip-intro', '1'); window.__savjeti = { only: 'nema' }; });
  await p.goto(`http://localhost:${PORT}/batonnage/`);
  await p.waitForTimeout(3300);
  await p.evaluate(() => document.querySelector('[data-savjet="nova-casa"]').click());
  await p.waitForTimeout(1200);
  await p.evaluate(() => { const { useApp, DEMO_REVIEWS } = window.__bat; useApp.getState().setDraft({ info: { name: 'Plavac', type: 'crno' }, type: 'crno', level: 3, values: DEMO_REVIEWS[0].values }); });
  await p.waitForTimeout(1200);
  for (const glass of GLASSES) {
    const rows = await p.evaluate(async (glass) => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      window.__bat.useApp.getState().setDraft({ glass });
      const cv = [...document.querySelectorAll('canvas')].find((c) => c.style.top === '-40px' && c.getBoundingClientRect().width > 0);
      let sc = cv; while (sc && !(sc.scrollHeight > sc.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
      // (na niskom zaslonu vrh s čašom nije na prvom zaslonu: scena ga zna tek kad se vidi)
      sc.scrollTop = 0; await wait(500);
      sc.scrollTop = Math.max(0, cv.getBoundingClientRect().top - 60); await wait(500);
      const v = window.__vino(); const S0 = v.back.S;
      const TOP = (v.back.top - v.back.fy) / S0, BOT = (v.back.bottom - v.back.fy) / S0;
      const foot0 = cv.getBoundingClientRect().top + sc.scrollTop + v.stage.fy;
      const rim = foot0 + TOP * v.stage.S, end = foot0 + BOT * v.stage.S;
      // je li se stalak u tom retku vidi: svjetlija crta u sredini prema susjedstvu
      const bg = [...document.querySelectorAll('canvas')].filter((c) => c.getBoundingClientRect().height > innerHeight * 0.8 && !c.closest('[inert]')).pop();
      const q = bg.getBoundingClientRect(), k = bg.width / q.width;
      const t = document.createElement('canvas'); t.width = 41; t.height = 9; const g = t.getContext('2d', { willReadFrequently: true });
      const line = (y) => {
        g.drawImage(bg, (v.back.fx - 20 - q.left) * k, (y - 4 - q.top) * k, 41 * k, 9 * k, 0, 0, 41, 9);
        const d = g.getImageData(0, 0, 41, 9).data; const col = (x) => { let s = 0; for (let j = 0; j < 9; j++) s += d[(j * 41 + x) * 4 + 1]; return s / 9; };
        return Math.max(col(19), col(20), col(21)) - (col(8) + col(32)) / 2;
      };
      const out = [];
      for (const f of [-0.05, 0.05, 0.3, 0.6, 0.9, 1.02, 0.6, 0.3, 0.05, -0.05]) {
        sc.scrollTop = rim + (end - rim) * f;
        await wait(140);
        const w = window.__vino();
        const at = cv.getBoundingClientRect().top + v.stage.fy;
        const want = Math.max(0, Math.min(1, -(at + TOP * v.stage.S) / ((BOT - TOP) * v.stage.S)));
        const edge = v.back.bottom + (v.back.top - v.back.bottom) * w.back.alpha;
        const stem = line(v.back.stem);
        out.push({ f, want, got: w.back.alpha, below: v.back.stem > edge + 16 ? stem : null, above: v.back.stem < edge - 34 ? stem : null });
      }
      return { out };
    }, glass);
    let worst = 0; const notes = [];
    for (const r of rows.out) {
      worst = Math.max(worst, Math.abs(r.want - r.got));
      if (glass !== 'bez_stalka' && glass !== 'dekanter') {
        if (r.below !== null && r.below < 6) notes.push(`na ${(r.want * 100).toFixed(0)} % otkriveni stalak se ne vidi (${r.below.toFixed(1)})`);
        if (r.above !== null && r.above > 5) notes.push(`na ${(r.want * 100).toFixed(0)} % stalak se vidi, a još nije otkriven (${r.above.toFixed(1)})`);
      }
    }
    const reached = rows.out.some((r) => r.want > 0.99);
    const ok = worst < 0.02 && !notes.length && reached;
    if (!ok) bad += 1;
    console.log(`${ok ? 'u redu' : 'PAD   '} ${glass}: otišlo → otkriveno ${rows.out.map((r) => `${(r.want * 100).toFixed(0)}→${(r.got * 100).toFixed(0)}`).join(', ')}${reached ? '' : ' (nije došlo do kraja)'}${notes.length ? '\n       ' + notes.join('\n       ') : ''}`);
  }
  console.log(bad ? `PAD: ${bad}` : 'Sve u redu.');
  await b.close();
  process.exit(bad ? 1 : 0);
})();
