'use strict';
// 4 Stolnjak: potkategorija je mrlja prolivenog vina, svako vino trag boce na njoj. Nova potkategorija je nova kap.
{
  const N = 30;
  const oblik = (sj) => { const q = sjeme(sj), f = [[2, 0.05], [3, 0.075], [4, 0.05], [6, 0.045]].map(([n, j]) => [n, q() * TAU, j * (0.6 + q() * 0.7)]); return Array.from({ length: N }, (_, i) => f.reduce((r, [n, z, j]) => r + Math.sin((i / N) * TAU * n + z) * j, 1)); };
  /** Svijetla vina na platnu ostave tamniji, medeni trag. */
  const trag = (b) => (sjaj(b) > 0.55 ? boja(b, '#9A5F10', 0.4) : b);
  const VEZ = ['.....x.....', '....x.x....', '...x.x.x...', '..x.xxx.x..', '.x.xx.xx.x.', '..x.xxx.x..', '...x.x.x...', '....x.x....', '.....x.....'];
  function vez(W) {
    const s = 2.6, n = Math.ceil(W / (12 * s)) + 1, x0 = (W - n * 12 * s) / 2; let d = '';
    const x = (i, j) => { const a = F(x0 + i * s + 0.3), b = F(j * s + 0.3); d += `M${a} ${b}l2 2m0 -2l-2 2`; };
    for (let m = 0; m < n; m++) { VEZ.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === 'x') x(m * 12 + i, j + 2); }); x(m * 12 + 11, 6); x(m * 12 + 11, 2); x(m * 12 + 11, 10); }
    for (let i = 0; i < n * 12; i += 2) { x(i, 0); x(i + 1, 12); }
    return d;
  }
  SCENE.push({
    id: 4, ime: 'Stolnjak', opis: 'Potkategorija je mrlja, svako vino trag boce. Nova kapne na platno.',
    svijet(c, W, H, q) {
      c.fillStyle = '#E9DDC7'; c.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += 2.2) { c.fillStyle = q() < 0.5 ? `rgba(255,252,244,${0.1 + q() * 0.3})` : `rgba(126,98,62,${0.03 + q() * 0.13})`; c.fillRect(x, 0, 1.1, H); }
      for (let y = 0; y < H; y += 2.2) { c.fillStyle = q() < 0.5 ? `rgba(255,252,244,${0.1 + q() * 0.26})` : `rgba(126,98,62,${0.03 + q() * 0.12})`; c.fillRect(0, y, W, 1.1); }
      for (let i = 0; i < 80; i++) { c.fillStyle = `rgba(150,118,76,${0.1 + q() * 0.18})`; if (q() < 0.5) c.fillRect(q() * W, q() * H, 12 + q() * 40, 1.4); else c.fillRect(q() * W, q() * H, 1.4, 12 + q() * 40); }
      const nabor = (x, y, w, h, okomit) => { const g = okomit ? c.createLinearGradient(x, 0, x + w, 0) : c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(120,90,60,0)'); g.addColorStop(0.45, 'rgba(110,80,52,.17)'); g.addColorStop(0.52, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x, y, w, h); };
      nabor(W * 0.5 - 22, 0, 44, H, true); nabor(0, H * 0.52 - 22, W, 44, false);
      const v = c.createRadialGradient(W * 0.46, H * 0.4, Math.min(W, H) * 0.3, W * 0.5, H * 0.5, Math.max(W, H) * 0.72); v.addColorStop(0, 'rgba(255,248,230,.22)'); v.addColorStop(1, 'rgba(78,48,30,.34)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
    },
    def(d) { d.innerHTML = '<pattern id="st-k" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(56)"><rect width="3" height="3" fill="#7E1024"/><path d="M0 1.5H3" stroke="#AE2A42" stroke-width="1"/></pattern>'; },
    mjesta(n, W, H) { const d = H > 540 ? 56 : 14, r = polica(n, W, H - d, { min: 134, max: 240, dno: 2, vrh: 47, rub: 14 }); r.h += d - 2; return r; },
    iza(iza) { const a = { fill: 'none', stroke: '#A3182B', 'stroke-width': 1.05, 'stroke-linecap': 'round' }; this.v1 = el('path', { ...a, transform: 'translate(0 13)' }, iza); this.v2 = el('path', a, iza); this.dno = null; this.sir = 0; },
    prije(t, dt, A) { if (this.sir !== A.W) { this.sir = A.W; const d = vez(A.W); set(this.v1, { d }); set(this.v2, { d }); } this.dno = this.dno || new Opruga(A.visina, 70); this.dno.na(A.visina).korak(dt); const o = F((1 - 0.6 * meko(A.o, 0.1, 0.7)) * 100) / 100; set(this.v1, { opacity: o }); set(this.v2, { opacity: A.H > 540 ? F((1 - meko(A.o, 0.05, 0.6)) * 100) / 100 : 0, transform: `translate(0 ${F(this.dno.x - 48)})` }); },
    otvoreno(n, W, H) { const rh = ogr((H - 90) / Math.max(n, 4), 54, 86), h = 34 + n * rh + 40; return { x: 8, y: Math.max(8, (H - h) * 0.3), w: W - 16, h, rh, prvi: 34 }; },
    novo(u, k) {
      const ob = oblik(k.sj), q = sjeme(k.sj + 8), m = el('path', { 'stroke-width': 2.2 }, u), m2 = el('path', { fill: 'none', 'stroke-width': 1.1, 'stroke-opacity': 0.34 }, u);
      const kapi = Array.from({ length: 8 }, () => ({ a: -Math.PI * (1.12 - q() * 1.24), d: 1.1 + q() * 0.2, r: 1.5 + q() * q() * 6.4, e: el('ellipse', { 'fill-opacity': 0.56 }, u) }));
      const tr = el('g', null, u), kap = el('path', { d: 'M0 -15C2.4 -8 7 -4 7 1.6A7 7 0 0 1 -7 1.6C-7 -4 -2.4 -8 0 -15Z', opacity: 0 }, u), ime = new Natpis(u, PISMA.ruka, { fill: 'url(#st-k)', stroke: '#7E1024', 'stroke-width': 0.35 });
      return {
        dodano(kv) {
          const b = trag(kv.v.boja), g = el('g', null, tr), z = sjeme(izSlova(kv.v.id)); kv.gl = g; kv.sja = el('circle', { r: 21, fill: b, 'fill-opacity': 0 }, g); const r = el('g', { transform: `rotate(${F(z() * 360)})` }, g);
          el('circle', { r: 17.4, fill: 'none', stroke: b, 'stroke-width': 4.4, 'stroke-opacity': 0.72, pathLength: 100, 'stroke-dasharray': '52 2.5 27 1.5 9 8' }, r); el('circle', { r: 19.8, fill: 'none', stroke: tamnije(b, 0.18), 'stroke-width': 1, 'stroke-opacity': 0.85, pathLength: 100, 'stroke-dasharray': '68 5 27 0' }, r); el('circle', { r: 14.8, fill: 'none', stroke: tamnije(b, 0.1), 'stroke-width': 0.8, 'stroke-opacity': 0.6, pathLength: 100, 'stroke-dasharray': '40 9 44 7' }, r);
          el('path', { d: `M17 -3Q${F(24 + z() * 6)} -1 ${F(25 + z() * 7)} 2.4Q22 5 17 4Z`, fill: b, 'fill-opacity': 0.7 }, r); el('circle', { cx: F(26 + z() * 6), cy: F(-8 + z() * 5), r: F(1 + z() * 1.4), fill: b, 'fill-opacity': 0.7 }, r);
        },
        maknuto(kv) { kv.gl.remove(); },
        crtaj(G) {
          const o = G.o, p = G.p, t = ogr((p - 0.3) / 0.7), g = 1 - (1 - t) ** 3, gx = G.x + G.w / 2, gy = G.y + G.h / 2 - 14 * (1 - o), rx = G.w / 2, ry = G.h / 2 - 16 * (1 - o);
          let s = 0; const c = [0, 0, 0]; for (const kv of k.vina) { const w = ogr(kv.p.x); s += w; rgb(trag(kv.v.boja)).forEach((v, i) => { c[i] += v * w; }); }
          const cilj = s > 0.02 ? hex(c.map((v) => v / s)) : '#B4606C'; this.b = this.b ? boja(this.b, cilj, 0.09) : cilj;
          const T1 = [], T2 = []; for (let i = 0; i < N; i++) { const a = (i / N) * TAU - Math.PI / 2, x = Math.cos(a), y = Math.sin(a), v = 1 / (Math.abs(x) ** 5 + Math.abs(y) ** 5) ** 0.2, r = mix((0.9 * ob[i] - 0.06 * (1 - g)) * g, v * (0.975 + 0.16 * (ob[i] - 1)), o); T1.push([gx + x * rx * r, gy + y * ry * r]); const r2 = mix(r * 0.88, r - 0.035, o); T2.push([gx + x * rx * r2, gy + y * ry * r2]); }
          set(m, { d: glatko(T1, true), fill: this.b, 'fill-opacity': F(mix(0.44, 0.17, o) * (1 + 0.3 * G.z) * 100) / 100, stroke: tamnije(this.b, 0.12), 'stroke-opacity': 0.8 }); set(m2, { d: glatko(T2, true), stroke: tamnije(this.b, 0.15) });
          kapi.forEach((z, i) => { const v = meko(t, 0.12 + i * 0.03, 0.4 + i * 0.03), d = z.d * mix(0.8, 1, v) * 0.93; set(z.e, { cx: F(gx + Math.cos(z.a) * rx * d), cy: F(gy + Math.sin(z.a) * ry * d), rx: F(z.r * (0.9 + 0.2 * Math.abs(Math.cos(z.a)))), ry: F(z.r * 0.92), fill: this.b, opacity: F(v * (1 - meko(o, 0, 0.4)) * 100) / 100 }); });
          const pad = ogr(p / 0.3); set(kap, p < 0.32 && k.svjezi ? { transform: `translate(${F(gx)} ${F(gy - 190 * (1 - pad * pad))})`, fill: this.b, opacity: F(meko(p, 0, 0.06) * (1 - meko(p, 0.28, 0.32)) * 100) / 100 } : { opacity: 0 });
          const n = Math.max(1, G.n), Mm = Math.min(G.sw / 2, G.sh / 2 - 16) * 0.84, r0 = ogr(Mm / (0.9 + Math.sqrt(n)), 7, 21), rh = G.rh || 60, ro = Math.min(22, rh * 0.35);
          k.vina.forEach((kv, i) => {
            const d = n === 1 ? 0 : r0 * 1.2 * Math.sqrt(i + 0.42), a = i * 2.4 + (k.sj % 7), kx = kv.kx || (kv.kx = new Opruga(Math.cos(a) * d * 1.22, 60)), ky = kv.ky || (kv.ky = new Opruga(Math.sin(a) * d * 0.92, 60)); kx.na(Math.cos(a) * d * 1.22).korak(KORAK); ky.na(Math.sin(a) * d * 0.92).korak(KORAK);
            const X = mix(gx + kx.x, G.x + 54, o), Y = mix(gy + ky.x, G.y + G.prvi + (kv.i.x + 0.5) * rh, o), r = mix(r0, ro, o), pp = ogr(kv.p.x); kv.xy = [X, Y, r];
            set(kv.gl, { transform: `translate(${F(X)} ${F(Y)}) scale(${F((r / 20) * mix(0.82, 1, pp) * 100) / 100})`, opacity: F(pp * 100) / 100 }); set(kv.sja, { 'fill-opacity': F(kv.z.x * 0.42 * 100) / 100 });
          });
          const ip = (1 - meko(o, 0.05, 0.4)) * meko(p, 0.65, 1); ime.na(G.ime || (G.pise ? '…' : 'Nova'), G.sx + G.sw / 2, G.sy + G.sh - 9, G.sw - 4, 25, 15, 1, { opacity: F(ip * 100) / 100 });
        },
        red(kv, G) { const x = G.x + 90; return { x, y: kv.xy[1], w: G.x + G.w - 22 - x, boja: '#2A1014', boja2: '#5E3D3B', dodir: { x: G.x + 10, y: kv.xy[1] - G.rh / 2, w: G.w - 20, h: G.rh } }; },
        ulaz(G, v, n) { if (G.o > 0.5) return { x: G.x + 54, y: G.y + G.prvi + (n + 0.5) * G.rh + 8, s: 0.42 }; const a = n * 2.4 + (k.sj % 7), r0 = 18, d = n ? r0 * 1.2 * Math.sqrt(n + 0.42) : 0; return { x: G.x + G.w / 2 + Math.cos(a) * d * 1.22, y: G.y + G.h / 2 - 14 + Math.sin(a) * d * 0.92 + 6, s: 0.4 }; },
        gdje: (kv) => ({ x: kv.xy[0], y: kv.xy[1] + 6, s: 0.4 }), lije: 0.18,
      };
    },
    plus(u) {
      const ob = oblik(431), d = el('path', { fill: 'rgba(163,24,43,.05)', stroke: '#A3182B', 'stroke-width': 2.4, 'stroke-dasharray': '8 5.5', 'stroke-linecap': 'round' }, u), nit = el('path', { fill: 'none', stroke: '#A3182B', 'stroke-width': 1.6 }, u), igla = el('g', null, u); el('path', { d: 'M0 0L-3 -34Q0 -40 3 -34Z', fill: '#8E8A90', stroke: '#4C474E', 'stroke-width': 0.8 }, igla); el('path', { d: 'M0 -35V-29', stroke: '#E9DDC7', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, igla);
      const z = znakPlus(u, '#A3182B'), n = new Natpis(u, PISMA.ruka, { fill: 'url(#st-k)', stroke: '#7E1024', 'stroke-width': 0.35 });
      return { crtaj(G) { const cx = G.x + G.w / 2, cy = G.y + G.h / 2 - 14, rx = G.w * 0.43, ry = (G.h / 2 - 16) * 0.88, t = ob.map((r, i) => { const a = (i / N) * TAU - Math.PI / 2; return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]; }); set(d, { d: glatko(t, true), 'stroke-width': F(2.4 + G.z * 1.4), 'fill-opacity': F((1 + 3 * G.z) * 10) / 10 }); const a = t[10]; set(igla, { transform: `translate(${F(a[0])} ${F(a[1])}) rotate(148)` }); set(nit, { d: `M${F(a[0] + 17)} ${F(a[1] + 27)}q9 13 -1 17t-15 -4` }); z(cx, cy, 12 + G.z * 2); n.na('Nova', cx, G.y + G.h - 9, G.w, 25, 16, 1); } };
    },
  });
}
