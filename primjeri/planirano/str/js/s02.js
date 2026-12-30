'use strict';
// 2 Trs: potkategorija je grozd na starom trsu, svako vino jedna zrela bobica. Nova potkategorija je nova mladica.
{
  const REDOVI = [[3, 4, 3, 2, 1], [4, 5, 4, 3, 2, 1], [5, 6, 5, 4, 3, 2, 1], [6, 7, 8, 7, 6, 5, 4, 3, 2, 1]];
  const grozd = (n, sj) => {
    const u = REDOVI.find((r) => r.reduce((a, b) => a + b, 0) >= n + 4) || REDOVI[3], q = sjeme(sj), m = [], sr = Math.max(...u);
    u.forEach((c, r) => { for (let i = 0; i < c; i++) m.push({ x: (i - (c - 1) / 2) * 1.86 + (q() - 0.5) * 0.36, y: r * 1.62 + (q() - 0.5) * 0.3 + 0.9, d: Math.hypot((i - (c - 1) / 2) * 1.1, r - 1.3) + q() * 1.3 }); });
    return { m: m.sort((a, b) => a.d - b.d), sr: sr * 1.86, vis: u.length * 1.62 + 0.6 };
  };
  /** Vanjski obris grozda: iz sredine u svakom smjeru najdalji rub neke bobice. */
  const obrisG = (gz, r = 1.12, n = 96) => { const cy = gz.vis * 0.36, t = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, ux = Math.sin(a), uy = -Math.cos(a); let d = 0; for (const b of gz.m) { const x = b.x, y = b.y - cy, p = x * ux + y * uy, D = r * r - (x * x + y * y - p * p); if (D >= 0) d = Math.max(d, p + Math.sqrt(D)); } t.push([ux * d, cy + uy * d]); } return t; };
  const listD = (k) => { const t = []; for (let i = 0; i < 46; i++) { const a = (i / 46) * TAU, b = Math.abs(a > Math.PI ? a - TAU : a); let r = 0.6 + 0.4 * Math.pow(Math.abs(Math.cos(a * 2.5)), 0.75); r *= b > 2.5 ? mix(1, 0.35, (b - 2.5) / 0.65) : 1; r *= 1 + 0.055 * Math.sin(a * 21); t.push([Math.sin(a) * r * k, -Math.cos(a) * r * k]); } return glatko(t, true); };
  const L20 = listD(20), ZILE = 'M0 6V-17M0 0L-12 -9M0 0L12 -9M0 2L-11 8M0 2L11 8';
  function list(u, b) { const g = el('g', null, u); el('path', { d: L20, fill: b, stroke: tamnije(b, 0.45), 'stroke-width': 1 }, g); el('path', { d: ZILE, fill: 'none', stroke: svjetlije(b, 0.32), 'stroke-width': 1, 'stroke-linecap': 'round', opacity: 0.75 }, g); return g; }
  /** Grana koja se stanjuje: od debla do vrha, `k` = koliko je narasla. */
  const grana = (a, b, c, d, k, w0, w1) => {
    const L = [], R = []; const t = (s) => { const z = 1 - s; return [z * z * z * a[0] + 3 * z * z * s * b[0] + 3 * z * s * s * c[0] + s * s * s * d[0], z * z * z * a[1] + 3 * z * z * s * b[1] + 3 * z * s * s * c[1] + s * s * s * d[1]]; };
    for (let i = 0; i <= 12; i++) { const s = (i / 12) * k, p = t(s), n = t(Math.min(1, s + 0.01)), m = t(Math.max(0, s - 0.01)), l = Math.hypot(n[0] - m[0], n[1] - m[1]) || 1, w = (mix(w0, w1, i / 12) * (1 + 0.16 * Math.sin(i * 2.1))) / 2, x = (-(n[1] - m[1]) / l) * w, y = ((n[0] - m[0]) / l) * w; L.push([p[0] + x, p[1] + y]); R.push([p[0] - x, p[1] - y]); }
    return { d: glatko([...L, ...R.reverse()], true), t };
  };
  SCENE.push({
    id: 2, ime: 'Stari trs', opis: 'Potkategorija je grozd, svako vino zrela bobica. Zelene čekaju nova vina.',
    svijet(c, W, H, q) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#120b1d'); g.addColorStop(0.5, '#2a1526'); g.addColorStop(0.74, '#5a2830'); g.addColorStop(0.8, '#3a1a22'); g.addColorStop(1, '#0f070c'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,240,220,${0.12 + q() * 0.4})`; c.fillRect(q() * W, q() * H * 0.5, 1.1, 1.1); }
      const mx = W * 0.17, my = H * 0.735, mr = 27, z = c.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 5); z.addColorStop(0, 'rgba(255,220,170,.3)'); z.addColorStop(1, 'rgba(255,200,150,0)'); c.fillStyle = z; c.fillRect(mx - 140, my - 140, 280, 280); c.fillStyle = '#F3DDB4'; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill(); c.fillStyle = 'rgba(160,110,80,.22)'; [[-8, -6, 6], [7, 4, 8], [-4, 11, 4]].forEach(([a, b, r]) => { c.beginPath(); c.arc(mx + a, my + b, r, 0, TAU); c.fill(); });
      [[0.76, '#2f1520', 16], [0.81, '#1f0e17', 22], [0.9, '#12080d', 18]].forEach(([v, b, a], k) => { c.fillStyle = b; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 8) c.lineTo(x, H * v - a * Math.sin(x / (70 + 26 * k) + k * 2.2) - a * 0.4 * Math.sin(x / 31 + k)); c.lineTo(W, H); c.fill(); });
      c.strokeStyle = 'rgba(190,110,96,.16)'; c.lineWidth = 2.4; for (let i = -9; i < 18; i++) { c.setLineDash([2, 5]); c.beginPath(); c.moveTo(W * 0.62 + i * 6, H * 0.83); c.quadraticCurveTo(W * 0.55 + i * 22, H * 0.9, W * 0.4 + i * 58, H); c.stroke(); } c.setLineDash([]);
    },
    def(d) { d.innerHTML = '<linearGradient id="tr-d"><stop offset="0" stop-color="#20120d"/><stop offset=".35" stop-color="#7a5238"/><stop offset=".6" stop-color="#4d3022"/><stop offset="1" stop-color="#190d0a"/></linearGradient><linearGradient id="tr-g" x2="0" y2="1"><stop offset="0" stop-color="#8a5f42"/><stop offset="1" stop-color="#2c1a12"/></linearGradient>'; },
    mjesta(n, W, H) { const r = polica(n, W, H, { min: 147, max: 250, dno: 6, vrh: 9, rub: 8 }); if (n % (W < 560 ? 2 : W < 800 ? 3 : 4) === 1 && n > 1) r.m[n - 1].x = W * 0.5 + 12; return r; },
    iza(iza) { this.deblo = el('path', { fill: 'url(#tr-d)' }, iza); this.kora = el('path', { fill: 'none', stroke: 'rgba(12,5,4,.5)', 'stroke-width': 1.4, 'stroke-linecap': 'round' }, iza); this.vrhY = null; },
    prije(t, dt, A) {
      const m = A.plus.mj, sad = Math.min(...A.kat.filter((k) => !k.brise).map((k) => k.mj ? k.mj.y : 1e4), m.y) + 6; this.vrhY = this.vrhY || new Opruga(sad, 60); this.vrhY.na(sad).korak(dt);
      set(this.deblo, { opacity: F((1 - 0.8 * meko(A.o, 0.1, 0.8)) * 100) / 100 }); set(this.kora, { opacity: F((1 - meko(A.o, 0.1, 0.8)) * 100) / 100 });
      const x = A.W / 2, y0 = this.vrhY.x, y1 = Math.max(A.visina, A.H) + 8, L = [], R = []; if (isto(this.mk || (this.mk = {}), x, y0, y1)) return;
      for (let i = 0; i <= 9; i++) { const s = i / 9, y = mix(y0, y1, s), w = mix(5, 17, Math.pow(s, 0.8)) * (1 + 0.14 * Math.sin(i * 2.4)), cx = x + 7 * Math.sin(i * 1.25 + 0.6) * (0.5 + 0.5 * s); L.push([cx - w / 2, y]); R.push([cx + w / 2, y]); }
      set(this.deblo, { d: glatko([...L, ...R.reverse()], true) }); let k = ''; for (let i = 1; i < 9; i++) { const a = L[i], b = L[i + 1] || L[i]; k += `M${F(a[0] + 4)} ${F(a[1])}Q${F(a[0] + 7)} ${F((a[1] + b[1]) / 2)} ${F(b[0] + 5)} ${F(b[1] - 9)}`; } set(this.kora, { d: k });
    },
    otvoreno(n, W, H) { const vr = 56, rh = ogr((H - vr - 24) / Math.max(n, 4), 54, 88); return { x: 10, y: 6, w: W - 20, h: Math.max(H - 14, vr + n * rh + 20), rh, prvi: vr }; },
    novo(u, k) {
      const tama = el('rect', { fill: '#10070E', opacity: 0 }, u), gr = el('path', { fill: 'url(#tr-g)' }, u), vit = el('path', { fill: 'none', stroke: '#8C9A4E', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, u), pet = el('path', { fill: 'none', stroke: '#7C6A3A', 'stroke-width': 1.8, 'stroke-linecap': 'round' }, u), zad = el('g', null, u), zel = el('g', null, u), bob = el('g', null, u), pred = el('g', null, u), pl = plocica(u);
      const q = sjeme(k.sj + 4), BL = ['#5E6E31', '#7A7F35', '#A0702C', '#8E4A2A', '#4F6236'], li = Array.from({ length: 5 }, (_, i) => { const g = list(i < 3 ? zad : pred, BL[Math.floor(q() * BL.length)]); return { g, s: [0.34, 0.6, 0.92, 0.5, 0.8][i], x: (q() - 0.5) * 12, y: [-9, -13, -8, 8, 6][i] + (q() - 0.5) * 6, k: (q() - 0.5) * 120, v: 0.72 + q() * 0.42 }; });
      const zb = []; let br = -1;
      return {
        dodano(kv) { const g = el('g', null, bob); kv.gl = g; kv.sja = el('circle', { r: 26, fill: 'rgba(255,232,180,.34)', opacity: 0 }, g); el('circle', { r: 20, fill: kugla(kv.v.boja), stroke: tamnije(kv.v.boja, 0.55), 'stroke-width': 1 }, g); el('path', { d: 'M-12.5 -3.5A13 13 0 0 1 -3 -12.6', fill: 'none', stroke: 'rgba(255,255,255,.8)', 'stroke-width': 3, 'stroke-linecap': 'round' }, g); el('circle', { cx: 8, cy: 9, r: 3, fill: 'rgba(255,255,255,.16)' }, g); },
        maknuto(kv) { kv.gl.remove(); },
        crtaj(G) {
          const o = G.o, p = G.p, des = G.sx + G.sw / 2 > G.W / 2 ? 1 : -1, cx = G.sx + G.sw / 2, yv = G.sy + 20, D = [G.W / 2 + 4 * des, yv + 34], V = [cx + des * G.sw * 0.4, yv + 3], ras = meko(p, 0, 0.6), g = grana(D, [mix(D[0], cx, 0.35), yv + 24], [mix(D[0], cx, 0.8), yv - 14], V, Math.max(0.02, ras), 11, 2.4), vg = 1 - meko(o, 0.1, 0.6), nj = Math.sin(G.t * 0.8 + k.sj) * 1.1;
          set(gr, { d: g.d, opacity: F(vg * 100) / 100 }); const ve = g.t(Math.max(0.02, ras)); set(vit, { d: `M${F(ve[0])} ${F(ve[1])}q${10 * des} -9 ${15 * des} 0t${-7 * des} 5t${5 * des} -5`, opacity: F(vg * meko(p, 0.45, 0.7) * 100) / 100 });
          set(tama, { x: -40, y: F(G.ot.vrh - 40), width: F(G.W + 80), height: F(Math.max(G.H, G.h) + 90), opacity: F(o * 0.72 * 100) / 100 });
          li.forEach((l, i) => { const s = l.s * ras, a = g.t(s), r = meko(p, 0.25 + i * 0.07, 0.62 + i * 0.07), kx = [G.x + 26, G.x + G.w - 34, G.x + 66, G.x + G.w - 72, G.x + 104][i], ky = G.y + [30, 34, 22, 24, 30][i]; set(l.g, { transform: `translate(${F(mix(a[0] + l.x, kx, o))} ${F(mix(a[1] + l.y, ky, o))}) rotate(${F(l.k + nj * 2.4 + Math.sin(G.t * 1.1 + i * 1.7 + k.sj) * 3)}) scale(${F(l.v * r * (1 + 0.35 * o + 0.12 * G.z) * 100) / 100})` }); });
          // grozd
          const n = G.n, gz = this.gz && this.gzn === Math.max(n, 0) ? this.gz : ((this.gzn = n), (this.gz = grozd(n, k.sj))), R = Math.min(13.5, (G.sw - 26) / gz.sr, (G.sh - 62) / gz.vis), y0 = yv + 28, rast = meko(p, 0.5, 1);
          if (br !== gz.m.length) { br = gz.m.length; while (zb.length < br) { const e = el('g', null, zel); el('circle', { r: 20, fill: '#66753A', stroke: '#A4B266', 'stroke-width': 1.6 }, e); el('path', { d: 'M-11 -4A12 12 0 0 1 -3 -11.4', fill: 'none', stroke: 'rgba(240,250,200,.55)', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, e); zb.push(e); } }
          const rh = G.rh || 60, ro = Math.min(23, rh * 0.36); let st = '';
          zb.forEach((e, i) => {
            const a = gz.m[i]; if (!a) return set(e, { opacity: 0 }); const z = i >= n ? 1 : 0, j = i - n, red = (j >> 1) + ((j & 1) ? 0.5 : 0), ide = z && red < n - 0.4 && j < n * 2 ? 1 : 0;
            const sx = mix(cx + a.x * R + nj * (0.3 + a.y * 0.16), G.x + 50 + [16, -14, -20, 20][j & 3] + a.x * 1.2, ide * o), sy = mix(y0 + a.y * R, G.y + G.prvi + (red + (j & 1 ? 0.52 : 0.5)) * rh + [-15, 4, 14, -6][j & 3], ide * o), r = mix(R * 0.74, ro * [0.5, 0.42, 0.46, 0.38][j & 3], ide * o);
            set(e, { transform: `translate(${F(sx)} ${F(sy)}) scale(${F(((r * rast) / 20) * 100) / 100})`, opacity: F(z * (ide ? 0.88 : vg * 0.88) * 100) / 100 });
          });
          k.vina.forEach((kv, i) => {
            const a = gz.m[Math.min(gz.m.length - 1, i)], kx = kv.kx || (kv.kx = new Opruga(a.x, 60)), ky = kv.ky || (kv.ky = new Opruga(a.y, 60)); kx.na(a.x).korak(KORAK); ky.na(a.y).korak(KORAK);
            const z = i % 2 ? 1 : -1, ry = G.y + G.prvi + (kv.i.x + 0.5) * rh, X = mix(cx + kx.x * R + nj * (0.3 + ky.x * 0.16), G.x + 50 + z * 13, o), Y = mix(y0 + ky.x * R, ry, o), pp = Math.max(0, kv.p.x), r = mix(R * 1.06, ro, o); kv.xy = [X, Y, r];
            set(kv.gl, { transform: `translate(${F(X)} ${F(Y)}) scale(${F((r / 20) * pp * (1 + 0.12 * kv.z.x) * 100) / 100})` }); set(kv.sja, { opacity: F(kv.z.x * 100) / 100 });
            st += `M${F(G.x + 50 - z * 2)} ${F(ry - rh * 0.34)}Q${F(G.x + 50)} ${F(ry - 6)} ${F(X)} ${F(Y - r * 0.8)}`;
          });
          const kr = G.y + G.prvi + Math.max(0, n - 0.6) * rh; set(pet, { d: o > 0.02 ? `M${F(G.x + 50)} ${F(G.y + 24)}Q${F(G.x + 58)} ${F((G.y + kr) / 2)} ${F(G.x + 49)} ${F(kr)}` + st : `M${F(cx + 1)} ${F(yv - 2)}Q${F(cx - 2 + nj)} ${F(yv + 14)} ${F(cx + nj * 0.4)} ${F(y0 + 6)}`, opacity: F((o > 0.02 ? meko(o, 0.4, 0.9) : rast) * 100) / 100 });
          const ya = yv + 8; pl.na(G, cx, ya + 5, G.sw - 14, [cx - 9, yv - 5], [cx + 9, yv - 5], (1 - meko(o, 0.05, 0.4)) * meko(p, 0.6, 1));
        },
        red(kv, G) { const x = G.x + 98; return { x, y: kv.xy[1], w: G.x + G.w - 14 - x, dodir: { x: G.x + 8, y: kv.xy[1] - G.rh / 2, w: G.w - 16, h: G.rh } }; },
        ulaz(G, v, n) { if (G.o > 0.5) return { x: G.x + 50, y: G.y + G.prvi + (n + 0.75) * G.rh, s: 0.36 }; const gz = grozd(n + 1, k.sj), a = gz.m[Math.min(gz.m.length - 1, n)], R = Math.min(13.5, (G.sw - 26) / gz.sr, (G.sh - 62) / gz.vis); return { x: G.sx + G.sw / 2 + a.x * R, y: G.sy + 48 + a.y * R + 12, s: 0.2 }; },
        gdje: (kv) => ({ x: kv.xy[0], y: kv.xy[1] + 14, s: 0.3 }),
      };
    },
    plus(u) {
      const gr = el('path', { fill: 'none', stroke: '#F0C27B', 'stroke-width': 1.8, 'stroke-dasharray': '6 6', 'stroke-linecap': 'round' }, u), gz = grozd(4, 11), og = obrisG(gz), ob = el('path', { fill: 'rgba(240,194,123,.06)', stroke: '#F0C27B', 'stroke-width': 1.7, 'stroke-dasharray': '6 6', 'stroke-linecap': 'round' }, u), z = znakPlus(u), n = new Natpis(u, PISMA.ruka, { fill: '#F0C27B' });
      return { crtaj(G) { const cx = G.x + G.w / 2, yv = G.y + 20, R = Math.min(13.5, (G.w - 26) / gz.sr, (G.h - 78) / gz.vis), des = cx > G.W / 2 ? 1 : -1; set(gr, { d: `M${F(G.W / 2 + 6 * des)} ${F(yv + 34)}C${F(mix(G.W / 2, cx, 0.35))} ${F(yv + 24)} ${F(mix(G.W / 2, cx, 0.8))} ${F(yv - 14)} ${F(cx + des * G.w * 0.36)} ${F(yv + 3)}` }); set(ob, { d: glatko(og.map(([x, y]) => [cx + x * R, yv + 27 + y * R]), true), 'stroke-width': F(1.7 + G.z * 1.5), 'fill-opacity': F((1 + 3 * G.z) * 10) / 10 }); z(cx, yv + 27 + gz.vis * R * 0.36, Math.min(12, R * 1.05) + G.z * 2); n.na('Nova', cx, yv + 28 + gz.vis * R + 13, G.w, 22, 16, 1); } };
    },
  });
}
