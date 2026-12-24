// node skokovi.js <w> <h> [tema…]: vodi svaku temu sličicu po sličicu (16 ms) kroz otvaranje, prijelaz i zatvaranje i javlja sve što iskoči:
// natpis ili oblik koji se u jednoj sličici pojavi, nestane ili pomakne više nego što smije
const { chromium } = require('playwright');
(async () => {
  const [, , W, H, ...ids] = process.argv;
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +W, height: +H } });
  const gr = new Set(); p.on('pageerror', (e) => gr.add(String(e).slice(0, 200)));
  await p.goto('file://' + __dirname + '/izlaz/index.html');
  await p.waitForFunction(() => document.querySelector('.scena.on'), null, { timeout: 15000 });
  const sve = ids.length ? ids : await p.evaluate(() => TEME.map((d) => d.id));
  let lose = 0;
  for (const id of sve) {
    await p.evaluate((id) => window.__teme.pokazi(TEME.findIndex((d) => d.id === id)), id);
    await p.waitForFunction((id) => window.__teme.scena?.def.id === id, id);
    await p.waitForTimeout(350);
    const nal = await p.evaluate(() => {
      const T = window.__teme.scena, K = T.korak.bind(T); T.korak = () => {}; // sat stoji, vodimo ga mi
      let t = 500, n = 0; const out = new Map(), korak = () => { t += 0.016; K(t, 0.016, n++); };
      for (let i = 0; i < 70; i++) korak();
      const proz = (e) => { let a = 1; for (let x = e; x && x !== T.svg; x = x.parentNode) { const o = x.getAttribute('opacity'); if (o !== null) a *= +o; if (x.getAttribute('display') === 'none') return 0; } const f = e.getAttribute('fill'), s = e.getAttribute('stroke'); const fa = f === 'none' ? 0 : +(e.getAttribute('fill-opacity') ?? 1), sa = s && s !== 'none' ? +(e.getAttribute('stroke-opacity') ?? 1) : 0; return a * Math.max(fa, sa); };
      const snimi = () => {
        const m = new Map();
        for (const e of T.lab.querySelectorAll('.n')) { const q = /translate\((-?[\d.]+)px, ?(-?[\d.]+)px\)/.exec(e.style.transform); if (q) m.set(e, { x: +q[1], y: +q[2], w: 0, a: e._a ?? 1, i: '„' + e.textContent.slice(0, 16) + '”' }); }
        for (const e of T.svg.querySelectorAll('path,circle')) { if (e.closest('clipPath,defs')) continue; const a = proz(e); let q = { x: 0, y: 0, width: 0, height: 0 }; if (a > 0.05) try { q = e.getBBox(); } catch {} m.set(e, { x: q.x + q.width / 2, y: q.y + q.height / 2, w: q.width, h: q.height, a: q.width + q.height < 3 ? 0 : a, o: 1, i: e.tagName + ' ' + (e.getAttribute('fill') === 'none' ? e.getAttribute('stroke') : e.getAttribute('fill')) + ` ${Math.round(q.width)}×${Math.round(q.height)}` }); }
        for (const e of T.vis.querySelectorAll('canvas')) { const q = /translate\((-?[\d.]+)px, ?(-?[\d.]+)px\)/.exec(e.style.transform); if (q) m.set(e, { x: +q[1], y: +q[2], w: 0, a: e._a ?? 1, i: 'slika ' + e.style.width }); }
        return m;
      };
      const vodi = (ime, f, k) => { let p = snimi(); f(); for (let i = 0; i < k; i++) { korak(); const s = snimi(); for (const [e, b] of s) { const a = p.get(e); if (!a) continue; const vel = b.o ? Math.max(a.w, b.w) * Math.max(a.h || 0, b.h || 0) : 1e6, da = Math.abs(b.a - a.a); const jav = (z) => { const kl = `${ime}: ${b.i} ${z}`; if (!out.has(kl)) out.set(kl, i); };
        if (da > 0.36 && vel > 500) jav(`${b.a > a.a ? 'iskoči' : 'nestane'} u jednoj sličici (${a.a.toFixed(2)}→${b.a.toFixed(2)}, sl. ${i})`);
        else if (Math.min(a.a, b.a) > 0.25) { const d = Math.hypot(b.x - a.x, b.y - a.y); if (d > 34) jav(`skoči ${Math.round(d)} px (sl. ${i})`); else if (b.o && vel > 1500 && (Math.abs(b.w - a.w) > 50 || Math.abs(b.h - a.h) > 50)) jav(`veličina ${Math.round(a.w)}×${Math.round(a.h)}→${Math.round(b.w)}×${Math.round(b.h)} (sl. ${i})`); } } p = s; } };
      vodi('otvori', () => T.otvori(0), 62); vodi('na drugu', () => T.otvori(3), 62); vodi('odaberi', () => { T.biraj(3, 1); T.razina(0); T.spremi(); }, 40); vodi('zatvori', () => T.otvori(3), 62);
      // prekid usred pokreta
      T.otvori(1); for (let i = 0; i < 12; i++) korak(); vodi('prekid', () => T.otvori(4), 50); T.otvori(4); for (let i = 0; i < 60; i++) korak(); T.biraj(3, 1);
      return [...out.keys()];
    });
    lose += nal.length;
    console.log(`${id}: ${nal.length ? nal.length + ' ✗\n   ' + nal.slice(0, 9).join('\n   ') : 'glatko'}`);
  }
  if (gr.size) console.log('GREŠKE', [...gr].join(' | '));
  console.log(lose || gr.size ? 'PAD' : 'PROLAZ'); await b.close();
})();
