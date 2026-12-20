// Stranica vina (primjer s mnogo analiza): loze s grozdovima ispod stavki. Loza nije ravna, grozdovi različitih
// udjela su različite veličine, nijedan grozd nije odrezan rubom slike, postotak ispod grozda ništa ne prekriva,
// oblik loze je ponovljiv (isti nakon ponovnog učitavanja), a dodir na grozd pokaže natpis s brojem analiza.
// Ispiše OK/FAIL za svaku provjeru i „errors [...]”; izlazni kod 1 ako nešto padne.
const path = require('path');
const { chromium, devices } = require('playwright');
const URL = 'http://localhost:8766/batonnage/vino/demo-plavac';
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
  let fails = 0;
  const check = (ok, msg, extra) => { if (!ok) fails++; console.log((ok ? 'OK   ' : 'FAIL ') + msg + (extra === undefined ? '' : ' – ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)))); };
  await p.addInitScript(() => {
    // loze na stranici kategorije koja je na zaslonu (pager ima i kopije stranica lijevo i desno, izvan zaslona)
    window.__vines = () => [...document.querySelectorAll('svg[height="92"]')].filter((s) => { const r = s.getBoundingClientRect(); return !s.closest('[inert]') && s.checkVisibility() && r.left >= 0 && r.left < innerWidth - 20; }).sort((a, c) => a.getBoundingClientRect().top - c.getBoundingClientRect().top);
    window.__cat = () => { const h = [...document.querySelectorAll('div[dir=auto]')].find((e) => /^(Vidno|Mirisno|Okusno|Zaključno)$/.test((e.innerText || '').trim()) && getComputedStyle(e).fontSize === '28px' && e.getBoundingClientRect().left >= 0 && e.getBoundingClientRect().left < innerWidth - 20 && e.checkVisibility()); return h ? h.innerText.trim() : null; };
    window.__vineInfo = (i) => {
      const s = window.__vines()[i]; if (!s) return null;
      const sr = s.getBoundingClientRect();
      const up = (v) => (v || '').toUpperCase();
      const paths = [...s.querySelectorAll('path')];
      // svjetlija crta uz gornji rub loze (prati njezinu os) i obris loze
      const hi = paths.find((e) => up(e.getAttribute('stroke')) === '#A67F57' && e.getAttribute('stroke-width') === '0.8');
      const cane = paths.find((e) => up(e.getAttribute('fill')) === '#7B5A3C' && !e.getAttribute('stroke'));
      const ys = [];
      if (hi) { const L = hi.getTotalLength(); for (let k = 0; k <= 120; k++) ys.push(hi.getPointAtLength((L * k) / 120).y); }
      // grozdovi: skupine s pomakom/nagibom/mjerilom u kojima su bobice (krugovi r 2,9)
      const bunches = [...s.querySelectorAll('g')].filter((g) => /scale\(/.test(g.getAttribute('transform') || '') && [...g.querySelectorAll('circle')].some((c) => Math.abs(parseFloat(c.getAttribute('r')) - 2.9) < 0.01)).map((g) => {
        const tr = g.getAttribute('transform');
        let l = Infinity, t = Infinity, r = -Infinity, bt = -Infinity;
        for (const c of g.querySelectorAll('circle')) { const q = c.getBoundingClientRect(); l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); bt = Math.max(bt, q.bottom); }
        return { sc: parseFloat(tr.match(/scale\(([^)]+)\)/)[1]), x: parseFloat(tr.match(/translate\(\s*([-\d.]+)/)[1]), box: [+(l - sr.left).toFixed(1), +(t - sr.top).toFixed(1), +(r - sr.left).toFixed(1), +(bt - sr.top).toFixed(1)], cx: (l + r) / 2, cy: (t + bt) / 2 };
      });
      // postoci i jesu li pokriveni crtežom (po pikselima oblika, kao detektor-preklapanja.js)
      const shapes = [...s.querySelectorAll('path, circle, ellipse, rect, line, polyline, polygon')].filter((e) => !e.closest('defs, clipPath, mask'));
      const texts = [...s.querySelectorAll('text')].filter((t) => /^\d+ %$/.test((t.textContent || '').trim())).map((t) => {
        const q = t.getBoundingClientRect();
        const pts = [];
        for (let ix = 1; ix <= 7; ix++) for (let iy = 1; iy <= 3; iy++) pts.push([q.left + (q.width * ix) / 8, q.top + q.height * (0.25 + 0.25 * iy) - q.height * 0.1]);
        const hits = [];
        for (const sh of shapes) {
          const cs = getComputedStyle(sh);
          const fillOn = cs.fill && cs.fill !== 'none' && parseFloat(cs.fillOpacity) * parseFloat(cs.opacity || '1') > 0.25;
          const strokeOn = cs.stroke && cs.stroke !== 'none' && parseFloat(cs.strokeOpacity) > 0.25 && parseFloat(cs.strokeWidth) > 0.5;
          if (!fillOn && !strokeOn) continue;
          const sq = sh.getBoundingClientRect();
          if (sq.right < q.left || sq.left > q.right || sq.bottom < q.top || sq.top > q.bottom) continue;
          const m = sh.getScreenCTM(); if (!m) continue;
          const inv = m.inverse(); let n = 0;
          for (const [x, y] of pts) { const pt = new DOMPoint(x, y).matrixTransform(inv); try { if ((fillOn && sh.isPointInFill(pt)) || (strokeOn && sh.isPointInStroke(pt))) n++; } catch (e) { /* */ } }
          if (n) hits.push(sh.tagName + ':' + n);
        }
        return { pct: parseInt(t.textContent, 10), x: parseFloat(t.getAttribute('x')), box: [+(q.left - sr.left).toFixed(1), +(q.top - sr.top).toFixed(1), +(q.right - sr.left).toFixed(1), +(q.bottom - sr.top).toFixed(1)], hits };
      });
      return { top: Math.round(sr.top), w: Math.round(sr.width), h: Math.round(sr.height), overflow: getComputedStyle(s).overflow, yRange: ys.length ? +(Math.max(...ys) - Math.min(...ys)).toFixed(1) : null, yMin: ys.length ? +Math.min(...ys).toFixed(1) : null, yMax: ys.length ? +Math.max(...ys).toFixed(1) : null, d: hi ? hi.getAttribute('d') : null, cane: !!cane, bunches, texts };
    };
  });

  const vineChecks = (cat, list) => {
    check(list.length >= 1, `${cat}: na stranici kategorije ima loza`, { loza: list.length });
    list.forEach((v, i) => {
      const tag = `${cat} loza ${i + 1}`;
      check(v.cane && v.yRange !== null && v.yRange > 6, `${tag}: loza nije ravna (raspon y > 6 px)`, { raspon: v.yRange, y: [v.yMin, v.yMax] });
      // grozd ↔ postotak (isti redoslijed; za svaki slučaj po najbližem x)
      const pairs = v.bunches.map((bn) => { const t = v.texts.reduce((m, x) => (Math.abs(x.x - bn.x) < Math.abs(m.x - bn.x) ? x : m), v.texts[0] || { x: 1e9 }); return { pct: t.pct, sc: bn.sc, dx: Math.abs(t.x - bn.x) }; });
      check(v.bunches.length === v.texts.length && v.bunches.length >= 1 && pairs.every((q) => q.dx < 6), `${tag}: svaki grozd ima svoj postotak ispod sebe`, { grozdova: v.bunches.length, postotaka: v.texts.length, pomak: pairs.map((q) => +q.dx.toFixed(1)) });
      let order = true;
      for (const a of pairs) for (const c of pairs) {
        if (a.pct > c.pct && !(a.sc > c.sc + 0.004)) order = false;
        if (a.pct === c.pct && Math.abs(a.sc - c.sc) > 0.004) order = false;
      }
      const distinctPct = new Set(pairs.map((q) => q.pct)).size;
      check(order && (distinctPct < 2 || new Set(pairs.map((q) => q.sc.toFixed(3))).size === distinctPct), `${tag}: grozdovi različitih udjela su različite veličine (veći udio = veći grozd)`, pairs.map((q) => `${q.pct}%→${q.sc}`).join(' '));
      const cut = v.bunches.filter((bn) => bn.box[0] < -0.5 || bn.box[1] < -0.5 || bn.box[2] > v.w + 0.5 || bn.box[3] > v.h + 0.5);
      check(!cut.length, `${tag}: svi grozdovi su cijeli unutar slike (${v.w}×${v.h}, overflow ${v.overflow})`, cut.length ? cut.map((bn) => bn.box) : { najnizi: Math.max(...v.bunches.map((bn) => bn.box[3])) });
      const hidden = v.texts.filter((t) => t.hits.some((h) => +h.split(':')[1] >= 2));
      check(!hidden.length, `${tag}: postotak ispod grozda ništa ne prekriva (crtež loze ne dira znamenke)`, hidden.length ? hidden.map((t) => t.pct + '%: ' + t.hits.join(',')) : v.texts.map((t) => t.pct + '%' + (t.hits.length ? '(' + t.hits.join(',') + ')' : '')).join(' '));
      const out = v.texts.filter((t) => t.box[0] < -0.5 || t.box[2] > v.w + 0.5 || t.box[1] < -0.5);
      const touch = v.texts.filter((t, k) => v.texts.some((o, j) => j !== k && !(o.box[2] <= t.box[0] || o.box[0] >= t.box[2])));
      check(!out.length && !touch.length, `${tag}: postoci su unutar slike i ne dodiruju se`, out.length || touch.length ? { izvan: out.map((t) => t.pct), dodir: touch.map((t) => t.pct) } : undefined);
    });
  };

  await p.goto(URL); await p.waitForTimeout(7000);
  console.log('kategorija na zaslonu:', await p.evaluate(() => window.__cat()));
  check((await p.evaluate(() => window.__cat())) === 'Vidno', 'stranica vina je otvorena na kategoriji Vidno');
  // prva loza u kadar (grozdovi rastu samo kad se vide – pričekaj da narastu)
  await p.evaluate(() => window.__vines()[0].scrollIntoView({ block: 'center' })); await p.waitForTimeout(1500);
  const vid = [];
  for (let i = 0; i < (await p.evaluate(() => window.__vines().length)); i++) vid.push(await p.evaluate((k) => window.__vineInfo(k), i));
  vid.forEach((v, i) => console.log(`Vidno loza ${i + 1}:`, JSON.stringify({ top: v.top, raspon: v.yRange, grozdovi: v.bunches.map((bn) => [bn.sc, bn.box]), postoci: v.texts.map((t) => t.pct) })));
  vineChecks('Vidno', vid);
  check(new Set(vid.map((v) => v.d)).size === vid.length, 'Vidno: svaka stavka ima svoj oblik loze (susjedne loze nisu iste)');

  // preklapanja natpisa oko prve loze (detektor: tekst-tekst i crtež preko postotaka)
  await p.evaluate(() => window.__vines()[0].scrollIntoView({ block: 'center' })); await p.waitForTimeout(500);
  await p.addScriptTag({ path: path.join(__dirname, 'detektor-preklapanja.js') });
  const det = await p.evaluate(() => { const s = window.__vines()[0]; const r = s.parentElement.parentElement.getBoundingClientRect(); return window.__preklapanja().filter((f) => f.rect[1] < r.bottom && f.rect[1] + f.rect[3] > r.top && /%|analiz/.test(f.tekst + ' ' + (f.drugo || ''))); });
  check(!det.length, 'detektor preklapanja: oko prve loze ništa ne prekriva postotke', det.length ? det.slice(0, 4) : undefined);

  // dodir na najveći grozd prve loze: natpis „naziv · n analiza · %” pojavi se ispod loze, pa nakon ~3 s nestane
  const tgt = await p.evaluate(() => {
    const s = window.__vines()[0]; const v = window.__vineInfo(0);
    const bn = v.bunches.reduce((m, x) => (x.sc > m.sc ? x : m), v.bunches[0]);
    const zone = [...s.parentElement.querySelectorAll('[role=button]')].find((z) => { const q = z.getBoundingClientRect(); return bn.cx >= q.left && bn.cx <= q.right && bn.cy >= q.top && bn.cy <= q.bottom; });
    return { x: bn.cx, y: bn.cy, zone: zone ? zone.getAttribute('aria-label') : null };
  });
  await p.touchscreen.tap(tgt.x, tgt.y); await p.waitForTimeout(600);
  const lab = () => p.evaluate(() => { const host = window.__vines()[0].parentElement.parentElement; const row = host.children[1]; const t = row && [...row.querySelectorAll('div[dir=auto]')].map((e) => e.innerText.trim()).join(' '); const a = row && row.firstElementChild; return { text: t || '', op: a ? +(+getComputedStyle(a).opacity).toFixed(2) : 0 }; });
  const shown = await lab();
  const m = (tgt.zone || '').match(/^(.*): (\d+), (\d+) %$/);
  console.log('dodir na grozd', JSON.stringify(tgt), '→ natpis', JSON.stringify(shown));
  check(!!m && shown.op > 0.5 && new RegExp(`· ${m ? m[2] : 'x'} analiz[ae]? · ${m ? m[3] : 'x'} %`).test(shown.text) && shown.text.startsWith(m ? m[1] : '§'), 'dodir na grozd pokaže natpis s brojem analiza tog odgovora', { grozd: tgt.zone, natpis: shown.text, prozirnost: shown.op });
  await p.waitForTimeout(3800);
  const gone = await lab();
  check(!gone.text || gone.op < 0.05, 'natpis nestane nakon ~3 s', gone);

  // ponovljivost: nakon ponovnog učitavanja ista stavka ima istu lozu
  await p.reload(); await p.waitForTimeout(7000);
  await p.evaluate(() => window.__vines()[0].scrollIntoView({ block: 'center' })); await p.waitForTimeout(1500);
  const again = await p.evaluate(() => window.__vines().map((s, i) => window.__vineInfo(i).d));
  check(again.length === vid.length && again.every((d, i) => d === vid[i].d), 'oblik loze je ponovljiv (nakon ponovnog učitavanja isti)', again.length === vid.length ? undefined : { prije: vid.length, poslije: again.length });

  // kategorija Okusno (dodir na kotač): iste provjere
  await p.evaluate(() => { const e = [...document.querySelectorAll('[role=button]')].find((x) => x.getAttribute('aria-label') === 'Okusno'); e.scrollIntoView({ block: 'center' }); });
  await p.waitForTimeout(600);
  const ok = await p.evaluate(() => { const e = [...document.querySelectorAll('[role=button]')].find((x) => x.getAttribute('aria-label') === 'Okusno'); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await p.touchscreen.tap(ok[0], ok[1]); await p.waitForTimeout(1600);
  const cat2 = await p.evaluate(() => window.__cat());
  check(cat2 === 'Okusno', 'dodir na „Okusno” na kotaču otvara kategoriju Okusno', { naZaslonu: cat2 });
  if (cat2 === 'Okusno') {
    await p.evaluate(() => window.__vines()[0].scrollIntoView({ block: 'center' })); await p.waitForTimeout(1500);
    const oku = [];
    for (let i = 0; i < (await p.evaluate(() => window.__vines().length)); i++) oku.push(await p.evaluate((k) => window.__vineInfo(k), i));
    oku.forEach((v, i) => console.log(`Okusno loza ${i + 1}:`, JSON.stringify({ top: v.top, raspon: v.yRange, grozdovi: v.bunches.map((bn) => [bn.sc, bn.box]), postoci: v.texts.map((t) => t.pct) })));
    vineChecks('Okusno', oku);
  }

  check(errs.length === 0, 'bez pogrešaka na stranici', errs.length ? errs.slice(0, 3) : undefined);
  console.log(fails ? `FAIL ukupno ${fails}` : 'OK   sve provjere prošle');
  console.log('errors', errs); await b.close();
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL skripta se srušila:', e && e.message); process.exit(1); });
