// Je li tamna sjena oko slova negdje odrezana? Sjena seže ~12 px od slova; okvir s „overflow: hidden” (natpis u jednom
// retku, niz, kartica) tik uz slova odreže je ravnom crtom i na svjetlijoj pozadini vidi se pravokutnik.
// Za svaki vidljiv tekst na pozadini nađe okvir koji ga reže i u snimci usporedi crtu tik unutar i tik izvan tog ruba.
// Usput traži i odrezana slova: rep (j, g) ili vrh slova koji prelazi okvir koji ga reže.
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/sjena-rub.js <port> [1|2|3] [širina] [mapa]
const { chromium, devices } = require('playwright');
const PORT = process.argv[2] || 8786;
const ONLY = process.argv[3] && process.argv[3] !== '0' ? +process.argv[3] : 0;
const W = +(process.argv[4] || 390);
const OUT = process.argv[5] || ''; let shots = 0; // (mapa za snimke, po želji)
const NEAR = 9; // rub bliži slovima od ovoga (px) siječe vidljiv dio sjene
const STEP = 2.2; // najmanja razlika svjetline (0–255) preko ruba koja se vidi

const look = async ({ data, NEAR, STEP }) => {
  const img = new Image(); img.src = 'data:image/png;base64,' + data; await img.decode();
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, img.width, img.height).data, IW = img.width, IH = img.height;
  const mean = (x0, y0, x1, y1) => {
    let s = 0, n = 0;
    for (let y = Math.max(0, Math.round(y0)); y < Math.min(IH, Math.round(y1)); y++) for (let x = Math.max(0, Math.round(x0)); x < Math.min(IW, Math.round(x1)); x++) { const i = (y * IW + x) * 4; s += px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11; n++; }
    return n ? s / n : NaN;
  };
  const r = document.createRange(), out = []; let n = 0;
  const ink = document.createElement('canvas').getContext('2d');
  for (const el of document.querySelectorAll('[data-halo] [dir="auto"]')) {
    if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || el.closest('[inert]')) continue;
    if (getComputedStyle(el).textShadow === 'none') continue;
    const kids = [...el.childNodes].filter((c) => c.nodeType === 3 && c.nodeValue.trim());
    if (!kids.length) continue;
    const clips = [];
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.display === 'inline') continue;
      const cx = cs.overflowX !== 'visible', cy = cs.overflowY !== 'visible';
      if (!cx && !cy) continue;
      if (a.clientHeight > 300 && a.clientWidth > innerWidth * 0.8) continue; // (cijela stranica: tekst pri skrolanju prirodno zađe pod rub)
      const q = a.getBoundingClientRect();
      clips.push({ a, self: a === el, l: cx ? q.left + a.clientLeft : -1e9, r: cx ? q.right - a.clientLeft : 1e9, t: cy ? q.top + a.clientTop : -1e9, b: cy ? q.bottom - a.clientTop : 1e9 });
    }
    for (const k of kids) {
      r.selectNodeContents(k);
      for (const q of r.getClientRects()) {
        if (q.width < 3 || q.right < 4 || q.left > innerWidth - 4 || q.bottom < 4 || q.top > innerHeight - 4) continue;
        const mid = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(2, q.left + q.width / 2)), Math.min(innerHeight - 2, Math.max(2, q.top + q.height / 2)));
        if (mid && !(el.contains(mid) || mid.contains(el))) continue;
        n++;
        // stvarni vrh i dno slova (tinta), prema osnovnoj crti retka
        const cs = getComputedStyle(el); ink.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const one = r.getClientRects().length === 1, m = ink.measureText(one ? (cs.textTransform === 'uppercase' ? k.nodeValue.toUpperCase() : k.nodeValue) : 'x');
        const z = q.height / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent), base = q.top + m.fontBoundingBoxAscent * z;
        const inkT = base - m.actualBoundingBoxAscent * z, inkB = base + m.actualBoundingBoxDescent * z;
        for (const c of one ? clips : []) {
          const cut = Math.max(inkB - c.b, c.t - inkT);
          if (cut > 0.6 && cut < q.height * 0.5) out.push({ t: k.nodeValue.trim().slice(0, 26), side: inkB - c.b > c.t - inkT ? 'slovo dolje' : 'slovo gore', gap: +(-cut).toFixed(1), v: 50 + cut, who: 'ODREZANO SLOVO, ' + (c.self ? 'sam natpis' : 'okvir ' + Math.round(c.a.clientWidth) + '×' + Math.round(c.a.clientHeight)), x: Math.round(q.left), y: Math.round(q.top) });
        }
        // slova bez praznog prostora retka iznad i ispod
        const pad = q.height * 0.2, T = q.top + pad, B = q.bottom - pad;
        for (const c of clips) {
          const sides = [['lijevo', q.left - c.l, c.l, c.l > 2], ['desno', c.r - q.right, c.r, c.r < innerWidth - 2], ['gore', T - c.t, c.t, c.t > 2], ['dolje', c.b - B, c.b, c.b < innerHeight - 2]];
          for (const [side, gap, edge, inside] of sides) {
            if (!inside || gap >= NEAR || gap < -2) continue;
            if (c.self && side === 'desno' && el.scrollWidth > el.clientWidth + 1) continue; // (skraćen natpis: ondje je „…”, ne slova)
            const e = Math.round(edge);
            const two = side === 'lijevo' ? [[e - 2, T, e, B], [e, T, e + 2, B]] : side === 'desno' ? [[e, T, e + 2, B], [e - 2, T, e, B]]
              : side === 'gore' ? [[q.left, e - 2, q.right, e], [q.left, e, q.right, e + 2]] : [[q.left, e, q.right, e + 2], [q.left, e - 2, q.right, e]];
            const v = mean(...two[0]) - mean(...two[1]);
            if (v >= STEP) out.push({ two, t: k.nodeValue.trim().slice(0, 26), side, gap: +gap.toFixed(1), v: +v.toFixed(1), who: c.self ? 'sam natpis' : 'okvir ' + (c.a.getAttribute('role') || Object.keys(c.a.dataset).join(',') || 'div') + ' ' + Math.round(c.a.clientWidth) + '×' + Math.round(c.a.clientHeight), x: Math.round(q.left), y: Math.round(q.top) });
          }
        }
      }
    }
  }
  return { out, n };
};

// razlika svjetline istih pojaseva u drugoj snimci
const bare = async ({ data, two }) => {
  const img = new Image(); img.src = 'data:image/png;base64,' + data; await img.decode();
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const mean = (b) => {
    const [x0, y0, x1, y1] = b.map(Math.round), l = Math.max(0, x0), t = Math.max(0, y0), w = Math.min(img.width, x1) - l, h = Math.min(img.height, y1) - t;
    if (w < 1 || h < 1) return 0;
    const px = g.getImageData(l, t, w, h).data; let s = 0;
    for (let i = 0; i < px.length; i += 4) s += px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11;
    return s / (w * h);
  };
  return two.map((q) => (q ? mean(q[0]) - mean(q[1]) : 0));
};

(async () => {
  const b = await chromium.launch(); const bad = new Map(); let seen = 0;
  const run = async (steps) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: W, height: 844 }, deviceScaleFactor: 1 });
    const p = await ctx.newPage(); p.on('pageerror', (e) => bad.set('greška ' + e.message, { who: 'greška na stranici' }));
    // (bez savjeta: sjaj oko osvijetljenog dijela nije sjena slova)
    await p.addInitScript(() => { window.__savjeti = { only: 'nema' }; const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
    await p.goto(`http://localhost:${PORT}/batonnage/`); await p.waitForTimeout(7000);
    await p.evaluate(() => { const { useApp, DEMO_REVIEWS, DEMO_WINES } = window.__bat; useApp.setState({ myReviews: DEMO_REVIEWS.slice(0, 8).map((r, i) => ({ ...r, id: 'sj' + i, public: i % 2 === 0, notes: r.notes || 'Voće, začin i dug završetak', updatedAt: Date.now() - i * 8.64e7 })), drafts: DEMO_WINES.slice(0, 6).map((w, i) => ({ ...useApp.getState().draft, id: 'nd' + i, wineId: w.id, notes: 'Započeto', updatedAt: Date.now() - i * 3.6e6 })) }); });
    const audit = async (where) => {
      const r = await p.evaluate(look, { data: (await p.screenshot()).toString('base64'), NEAR, STEP }); seen += r.n; if (OUT) await p.screenshot({ path: OUT + '/' + where.replace(/[^a-zčćžšđ0-9]+/gi, '-') + '-' + (shots++) + '.png' });
      // ista mjesta bez slova: razlika koja ondje ostane dolazi od pozadine (svod, zraka svjetla), a ne od odrezane sjene
      const two = r.out.map((o) => o.two || null);
      let base = [];
      if (two.some(Boolean)) {
        const st = await p.addStyleTag({ content: '[data-halo] [dir="auto"]{visibility:hidden!important}' });
        await p.waitForTimeout(60);
        base = await p.evaluate(bare, { data: (await p.screenshot()).toString('base64'), two });
        await st.evaluate((e) => e.remove());
      }
      r.out.forEach((o, i) => { if (o.two && o.v - base[i] < STEP) return; const k = where + ' | ' + o.t + ' | ' + o.side; if (!bad.has(k)) bad.set(k, o); });
    };
    await p.waitForTimeout(700);
    const scroll = (y) => p.evaluate((y) => { const s = [...document.querySelectorAll('div')].filter((e) => e.scrollHeight > e.clientHeight + 40 && e.clientHeight > 300 && /auto|scroll/.test(getComputedStyle(e).overflowY) && !e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true }) && Math.abs(e.getBoundingClientRect().left) < 5).pop(); if (s) s.scrollTop = y; return s ? s.scrollHeight - s.clientHeight : 0; }, y);
    const sweep = async (where, n = 3) => { const max = await scroll(0); for (let i = 0; i < n; i++) { const y = Math.min(max, i * 520); await scroll(y); await p.waitForTimeout(550); await audit(where); if (y >= max) break; } await scroll(0); };
    // dodir na karticu u donjoj traci, na gumb po natpisu za čitač ili na gumb s vidljivim tekstom
    const tap = async (what, wait = 1500) => {
      const q = await p.evaluate((what) => {
        const vis = (d) => { const r = d.getBoundingClientRect(); return r.width > 0 && r.left >= -1 && r.left < innerWidth && !d.closest('[inert]') && getComputedStyle(d).visibility !== 'hidden'; };
        const t = [...document.querySelectorAll('[role=tab]')].find((d) => d.textContent.trim() === what && d.getBoundingClientRect().top > innerHeight * 0.8);
        if (t) { const r = t.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
        let el = [...document.querySelectorAll('[role=button],[role=tab],a')].find((d) => (d.getAttribute('aria-label') === what || d.dataset.savjet === what) && vis(d));
        if (!el) { const r = new RegExp('^(' + what + ')'); el = [...document.querySelectorAll('div,span')].find((d) => d.childElementCount === 0 && r.test(d.textContent.trim()) && vis(d)); while (el && el.getAttribute('role') !== 'button') el = el.parentElement; }
        if (el) el.click();
        return el ? 1 : null;
      }, what);
      if (!q) { bad.set('nema gumba „' + what + '”', { who: 'provjera nije stigla do zaslona' }); return; }
      if (q.x) await p.touchscreen.tap(q.x, q.y);
      await p.waitForTimeout(wait);
    };
    await steps({ p, sweep, audit, tap }); await ctx.close();
  };
  const flows = [
    async ({ sweep, audit, tap }) => { await sweep('Analiza', 2); await tap('Nova analiza', 2600); await sweep('Nova analiza: Vidno', 2); for (const c of ['Mirisno', 'Okusno', 'Zaključno']) { await tap(c, 1400); await audit('Nova analiza: ' + c); } },
    async ({ sweep, tap }) => { await tap('TRAŽI', 1800); await sweep('Traži', 2); await tap('Plavac mali|Graševina|Pošip|Malvazija', 2600); await sweep('Stranica vina', 4); },
    async ({ sweep, tap }) => { await tap('PODRUM', 1800); await sweep('Podrum'); await tap('akademija', 2200); await sweep('Akademija', 2); await tap('Natrag', 1500); await tap('Postavke', 1500); await sweep('Postavke', 3); },
  ];
  await Promise.all((ONLY ? [flows[ONLY - 1]] : flows).map((f) => run(f).catch((e) => bad.set('tijek je stao: ' + e.message.split('\n')[0], { who: 'greška' }))));
  await b.close();
  for (const [k, o] of [...bad].sort((x, y) => (y[1].v || 99) - (x[1].v || 99))) console.log(`${k}  → ${o.who}${o.v ? `, rub ${o.gap} px od slova, razlika svjetline ${o.v} (${o.x}, ${o.y})` : ''}`);
  console.log(bad.size ? `\nNE VALJA: ${bad.size} odrezanih sjena (pregledano ${seen} redaka teksta)` : `\nSjena nigdje nije odrezana (pregledano ${seen} redaka teksta).`);
  process.exit(bad.size ? 1 : 0);
})();
