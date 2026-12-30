'use strict';
// 7 Karta otoka: potkategorija je otok na staroj karti, svako vino kućica s krovom svoje boje. Bocu doveze brod, a novi otok izroni.
{
  const N = 32, T1 = '#4A2C16', T2 = '#6B4423';
  const obala = (sj) => { const q = sjeme(sj), f = [[2, 0.09], [3, 0.09], [5, 0.055], [7, 0.045], [11, 0.02]].map(([n, j]) => [n, q() * TAU, j * (0.6 + q() * 0.8)]); return Array.from({ length: N }, (_, i) => f.reduce((r, [n, z, j]) => r + Math.sin((i / N) * TAU * n + z) * j, 1)); };
  const krug = (ob, cx, cy, rx, ry, o, k, d = 0) => { const t = []; for (let i = 0; i < N; i++) { const a = (i / N) * TAU - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), v = 1 / (Math.abs(c) ** 6 + Math.abs(s) ** 6) ** (1 / 6), r = mix(ob[i] * 0.86, v * (0.965 + 0.13 * (ob[i] - 1)), o) * k; t.push([cx + c * (rx * r + d), cy + s * (ry * r + d)]); } return t; };
  function kuca(u, b) {
    const g = el('g', null, u); el('path', { d: 'M-13 0V-15L0 -27L13 -15V0Z', fill: '#F6EBD0', stroke: T1, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, g); el('path', { d: 'M4 0V-19L13 -15V0Z', fill: 'rgba(74,44,22,.16)' }, g);
    el('path', { d: 'M6.6 -24V-33H11V-20', fill: '#E9D9B4', stroke: T1, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, g); el('path', { d: 'M-17 -13.4L0 -29.6L17 -13.4L12.6 -11.4L0 -23.4L-12.6 -11.4Z', fill: b, stroke: T1, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, g);
    el('path', { d: 'M-4 0V-8Q0 -11.6 4 -8V0Z', fill: tamnije(b, 0.2), stroke: T1, 'stroke-width': 1.1 }, g); el('path', { d: 'M-9.6 -9.6h3.6v3.6h-3.6ZM6 -9.6h3.6v3.6h-3.6Z', fill: '#FFDF8E', stroke: T1, 'stroke-width': 0.9 }, g); return g;
  }
  function brod(u) {
    const g = el('g', null, u); el('path', { d: 'M-26 -6Q0 1 26 -7Q22 10 10 11H-12Q-22 9 -26 -6Z', fill: '#9A6638', stroke: T1, 'stroke-width': 2, 'stroke-linejoin': 'round' }, g); el('path', { d: 'M-22 1Q0 7 22 0', fill: 'none', stroke: T1, 'stroke-width': 1.2 }, g);
    el('path', { d: 'M-17 -4V-78', stroke: T1, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, g); el('path', { d: 'M-15 -76Q28 -62 25 -20Q4 -28 -15 -14Z', fill: '#FFF6E0', 'fill-opacity': 0.55, stroke: T1, 'stroke-width': 1.7, 'stroke-linejoin': 'round' }, g); el('path', { d: 'M-17 -78l-11 4l11 4Z', fill: '#A3182B', stroke: T1, 'stroke-width': 1 }, g); return g;
  }
  /** Ruža vjetrova. */
  function kompas(u) {
    const g = el('g', { opacity: 0 }, u), R = 23; el('circle', { r: F(R * 0.74), fill: 'none', stroke: 'rgba(74,44,22,.7)', 'stroke-width': 0.8 }, g);
    for (const k of [1, 0]) for (let i = 0; i < 4; i++) { const L = k ? R * 0.62 : R, z = el('g', { transform: `rotate(${i * 90 + k * 45})` }, g); el('path', { d: `M0 ${F(-L)}L4.6 -4.6L0 0Z`, fill: '#8A5236' }, z); el('path', { d: `M0 ${F(-L)}L-4.6 -4.6L0 0Z`, fill: '#F6EBD0' }, z); el('path', { d: `M0 ${F(-L)}L4.6 -4.6L0 0L-4.6 -4.6Z`, fill: 'none', stroke: '#5C3820', 'stroke-width': 0.8, 'stroke-linejoin': 'round' }, z); }
    return g;
  }
  SCENE.push({
    id: 7, ime: 'Karta otoka', opis: 'Potkategorija je otok, svako vino kućica. Bocu doveze brod.',
    svijet(c, W, H, q) {
      const g = c.createLinearGradient(0, 0, W * 0.4, H); g.addColorStop(0, '#DCC08C'); g.addColorStop(0.5, '#E6CF9F'); g.addColorStop(1, '#CFAF78'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 1100; i++) { c.fillStyle = q() < 0.6 ? `rgba(120,78,36,${0.02 + q() * 0.06})` : `rgba(255,248,222,${0.03 + q() * 0.1})`; const r = 0.5 + q() * 2.4; c.fillRect(q() * W, q() * H, r, r * 0.7); }
      for (let i = 0; i < 9; i++) { const x = q() * W, y = q() * H, r = 24 + q() * 66, z = c.createRadialGradient(x, y, r * 0.5, x, y, r); z.addColorStop(0, 'rgba(130,82,36,.07)'); z.addColorStop(0.9, 'rgba(130,82,36,.12)'); z.addColorStop(1, 'rgba(130,82,36,0)'); c.fillStyle = z; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
      const px = W * 0.5, py = H * 0.52; c.strokeStyle = 'rgba(107,68,35,.2)'; c.lineWidth = 0.9; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + 0.05; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * 1200, py + Math.sin(a) * 1200); c.stroke(); }
      c.strokeStyle = 'rgba(107,68,35,.36)'; c.lineWidth = 1.1; c.lineCap = 'round'; for (let i = 0; i < W * H / 3600; i++) { const x = q() * W, y = 20 + q() * (H - 40), s = 4 + q() * 3; c.beginPath(); c.moveTo(x - s * 2, y); c.quadraticCurveTo(x - s, y - s * 0.9, x, y); c.quadraticCurveTo(x + s, y - s * 0.9, x + s * 2, y); c.stroke(); }
      const v = c.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.36, W / 2, H / 2, Math.max(W, H) * 0.68); v.addColorStop(0, 'rgba(90,50,20,0)'); v.addColorStop(1, 'rgba(70,36,14,.5)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
    },
    def(d) { d.innerHTML = '<radialGradient id="ot-k" cx=".42" cy=".36" r=".8"><stop offset="0" stop-color="#DDCF93"/><stop offset=".6" stop-color="#C9BC7E"/><stop offset="1" stop-color="#AA9C62"/></radialGradient><linearGradient id="ot-b" x2="0" y2="1"><stop offset="0" stop-color="#EFE3B4"/><stop offset=".55" stop-color="#D3C68A"/><stop offset="1" stop-color="#CDC083"/></linearGradient>'; },
    iza(iza) { this.kom = kompas(iza); this.kv = new Opruga(0, 40); this.kp = null; this.kljuc = ''; },
    prije(t, dt, A) { // stoji samo u praznom kutu zadnjeg reda
      const n = M.kat.length + 1, kljuc = n + '|' + A.W + '|' + A.H;
      if (this.kljuc !== kljuc) { const prvi = !this.kljuc; this.kljuc = kljuc; const m = this.mjesta(n, A.W, A.H).m, st = A.W < 560 ? 2 : A.W < 800 ? 3 : 4, a = m[(Math.ceil(n / st) - 1) * st], z = a.x - 16; this.kc = z >= 60 ? [z / 2 + 6, a.y + a.h / 2 - 8] : null; if (prvi && this.kc) { this.kp = this.kc; this.kv.odmah(1); } }
      const isto1 = this.kc && this.kp && this.kc[0] === this.kp[0] && this.kc[1] === this.kp[1]; this.kv.na(isto1 ? 1 : 0).korak(dt); if (!isto1 && this.kc && this.kv.x < 0.02) this.kp = this.kc;
      set(this.kom, { transform: this.kp ? `translate(${F(this.kp[0])} ${F(this.kp[1])})` : '', opacity: F(ogr(this.kv.x) * (1 - meko(A.o, 0.05, 0.5)) * 90) / 100 });
    },
    mjesta(n, W, H) { const r = polica(n, W, H, { min: 150, max: 244, dno: 20, vrh: 10, rub: 10 }), st = W < 560 ? 2 : W < 800 ? 3 : 4; r.m.forEach((m, i) => { if (!(i === n - 1 && n % st === 1)) m.y += i % 2 ? 8 : -5; }); r.h += 10; return r; },
    otvoreno(n, W, H) { const rh = ogr((H - 88) / Math.max(n, 4), 56, 86), h = 42 + n * rh + 34; return { x: 8, y: Math.max(10, (H - h) * 0.3), w: W - 16, h, rh, prvi: 42 }; },
    novo(u, k) {
      const ob = obala(k.sj), q = sjeme(k.sj + 5), plic = [26, 17, 8].map((d, i) => ({ d, e: el('path', { fill: i ? 'none' : 'rgba(108,140,128,.17)', stroke: T2, 'stroke-width': [0.7, 0.9, 1.1][i], 'stroke-opacity': [0.28, 0.42, 0.6][i] }, u) })), val = Array.from({ length: 3 }, () => el('ellipse', { fill: 'none', stroke: T2, 'stroke-width': 1.3, opacity: 0 }, u));
      const kop = el('path', { fill: 'url(#ot-k)', stroke: T1, 'stroke-width': 2, 'stroke-linejoin': 'round' }, u), unu = el('path', { fill: 'none', stroke: T2, 'stroke-width': 1, 'stroke-opacity': 0.4, 'stroke-dasharray': '4 3' }, u);
      const br = el('g', null, u); for (let i = 0; i < 3; i++) { const x = -26 + i * 21 + q() * 6, h = 15 + q() * 11, y = q() * 5; el('path', { d: `M${F(x - h * 0.72)} ${F(y)}Q${F(x - h * 0.3)} ${F(y - h * 0.55)} ${F(x)} ${F(y - h)}Q${F(x + h * 0.36)} ${F(y - h * 0.5)} ${F(x + h * 0.76)} ${F(y)}`, fill: 'url(#ot-b)', stroke: T1, 'stroke-width': 1.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, br); el('path', { d: `M${F(x + 1)} ${F(y - h + 2)}q${F(h * 0.1)} ${F(h * 0.4)} ${F(h * 0.05)} ${F(h * 0.8)}M${F(x + 4)} ${F(y - h * 0.62)}q${F(h * 0.1)} ${F(h * 0.2)} ${F(h * 0.08)} ${F(h * 0.5)}`, fill: 'none', stroke: T1, 'stroke-width': 1, 'stroke-opacity': 0.7 }, br); }
      const cem = el('g', null, u); for (let i = 0; i < 4; i++) { const x = [-1, -0.8, 0.8, 1][i] * 34 + q() * 6, y = [4, 12, 8, 15][i], h = 13 + q() * 6; el('path', { d: `M${F(x)} ${F(y)}V${F(y - 4)}M${F(x)} ${F(y - 3)}Q${F(x - 5)} ${F(y - 6)} ${F(x)} ${F(y - h - 4)}Q${F(x + 5)} ${F(y - 6)} ${F(x)} ${F(y - 3)}Z`, fill: '#6F7C3E', stroke: T1, 'stroke-width': 1.1, 'stroke-linejoin': 'round' }, cem); }
      const cesta = el('path', { fill: 'none', stroke: '#F3E4BC', 'stroke-width': 7, 'stroke-linecap': 'round' }, u), ces2 = el('path', { fill: 'none', stroke: T2, 'stroke-width': 1.1, 'stroke-dasharray': '5 5' }, u), kuce = el('g', null, u), ime0 = new Natpis(u, PISMA.karta, { fill: '#DFC792', stroke: '#DFC792', 'stroke-width': 5, 'stroke-linejoin': 'round' }), ime = new Natpis(u, PISMA.karta, { fill: '#33190A' });
      return {
        lije: 0.3,
        dodano(kv) { kv.gl = el('g', null, kuce); kv.sja = el('circle', { cy: -14, r: 32, fill: '#FFEFB8', opacity: 0 }, kv.gl); kuca(kv.gl, sjaj(kv.v.boja) > 0.6 ? kv.v.boja : svjetlije(kv.v.boja, 0.08)); },
        maknuto(kv) { kv.gl.remove(); },
        crtaj(G) {
          const o = G.o, p = G.p, g = meko(p, 0.12, 0.95), cx = G.x + G.w / 2, cy = G.y + G.h / 2 - 13 * (1 - o), rx = G.w / 2 - 10 * (1 - o), ry = G.h / 2 - 22 * (1 - o), op = F(meko(p, 0.05, 0.4) * 100) / 100;
          if (!isto(this.m || (this.m = {}), cx, cy, rx, ry, g, o)) { set(kop, { d: glatko(krug(ob, cx, cy, rx, ry, o, g), true), opacity: op }); set(unu, { d: glatko(krug(ob, cx, cy, rx, ry, o, g, -5), true), opacity: op }); plic.forEach((z) => set(z.e, { d: glatko(krug(ob, cx, cy, rx, ry, o, g, z.d * (1 - 0.5 * o)), true), opacity: op })); }
          set(kop, { 'stroke-width': F(2 + G.z * 2), stroke: G.z > 0.02 ? boja(T1, '#A3182B', G.z) : T1 });
          val.forEach((e, i) => { const z = ogr((p - i * 0.14) / 0.72); set(e, p < 0.99 && k.svjezi ? { cx: F(cx), cy: F(cy + 6), rx: F(rx * (0.3 + z)), ry: F(ry * (0.24 + z * 0.8)), opacity: F((1 - z) * meko(z, 0, 0.15) * 80) / 100 } : { opacity: 0 }); });
          const vg = F(mix(1, 0.62, o) * meko(p, 0.55, 1) * 100) / 100, n = Math.max(1, G.n), zag = n > 5, red = zag ? Math.ceil(n / 2) : n, sx = G.sx + G.sw / 2, sy = G.sy + G.sh / 2 - 13, sh = G.sh - 26;
          if (!isto(this.m2 || (this.m2 = {}), G.sw, G.sh, G.sx, G.sy)) { const t = krug(ob, sx, sy, G.sw / 2 - 10, G.sh / 2 - 22, 0, 1); this.rk = (raspon(t, sy, sy + sh * 0.2) || [sx - 50, sx + 50]).map((v) => v - sx); }
          const sir = this.rk[1] - this.rk[0] - 16, ksr = (this.rk[0] + this.rk[1]) / 2, hs = ogr(Math.min(1.08, sir / (red * 34), (sh * (zag ? 0.24 : 0.36)) / 32), 0.45, 1.08);
          const mb = Math.min(1.25, G.sw / 130); const vb = Math.min(1.7, (G.W - 250) / 78); set(br, { transform: `translate(${F(mix(cx + 2, G.x + G.w - 23 - 37 * vb, o))} ${F(mix(sy - sh * 0.13, G.y + 84, o))}) scale(${F(mix(mb, vb, o) * 100) / 100})`, opacity: vg }); set(cem, { transform: `translate(${F(mix(cx, G.x + G.w - 96, o))} ${F(mix(sy + sh * 0.14, G.y + G.h - 58, o))}) scale(${F(mix(mb, 1.5, o) * 100) / 100})`, opacity: vg });
          const rh = G.rh || 60, so = Math.min(1.42, rh / 46), hod = [], hv = this.hv || (this.hv = new Opruga(hs, 60)); hv.na(hs).korak(KORAK);
          k.vina.forEach((kv, i) => {
            const r2 = zag && i >= red ? 1 : 0, uk = zag ? (r2 ? n - red : red) : n, j = i - r2 * red, tx = ksr + (j - (uk - 1) / 2) * Math.min(36 * hs, sir / Math.max(1, uk)), ty = (zag ? (r2 ? sh * 0.13 : -sh * 0.09) : 0) + ((i * 7) % 3) * 2 - 2, kx = kv.kx || (kv.kx = new Opruga(tx, 60)), ky = kv.ky || (kv.ky = new Opruga(ty, 60)); kx.na(tx).korak(KORAK); ky.na(ty).korak(KORAK);
            const ry2 = G.y + G.prvi + (kv.i.x + 0.5) * rh, sv = Math.sin(kv.i.x * 1.9 + 0.6) * 9, X = mix(cx + kx.x, G.x + 60 + sv, o), Y = mix(sy + sh * 0.18 + ky.x, ry2 + 15 * so * 0.9, o), s = mix(hv.x, so, o), pp = ogr(kv.p.x, 0, 1.2); kv.xy = [X, Y, s]; hod.push([mix(G.x + 70, X + 1, ogr(pp)), Y + 1]);
            set(kv.gl, { transform: `translate(${F(X)} ${F(Y)}) scale(${F(s * 100) / 100} ${F(s * pp * 100) / 100})`, opacity: F(meko(pp, 0, 0.3) * op * 100) / 100 }); set(kv.sja, { opacity: F(kv.z.x * 85) / 100 });
          });
          const dc = o > 0.05 && hod.length ? glatko([[G.x + 34, G.y + 14 + (G.prvi || 0) * 0.3], ...hod, [G.x + 78, G.y + G.h - 14]]) : 'M0 -99'; set(cesta, { d: dc, opacity: F(meko(o, 0.5, 1) * 100) / 100 }); set(ces2, { d: dc, opacity: F(meko(o, 0.5, 1) * 90) / 100 });
          const ip = F((1 - meko(o, 0.05, 0.4)) * meko(p, 0.65, 1) * 100) / 100, t = G.ime || (G.pise ? '…' : 'Nova'), iy = G.sy + G.sh - 15, ix = sx, iw = G.sw - 10; ime0.na(t, ix, iy, iw, 23, 14, 1, { opacity: F(ip * 82) / 100 }); ime.na(t, ix, iy, iw, 23, 14, 1, { opacity: ip });
        },
        red(kv, G) { const x = G.x + 104, ry = G.y + G.prvi + (kv.i.x + 0.5) * G.rh; return { x, y: ry, w: G.x + G.w - 30 - x, boja: '#33190A', boja2: '#5C3A1E', dodir: { x: G.x + 12, y: ry - G.rh / 2, w: G.w - 24, h: G.rh } }; },
        ulaz(G, v, n, L) {
          if (L && !L.brod) { L.brod = brod(L.g); L.g.insertBefore(L.brod, L.g.firstChild); }
          const kr = G.o > 0.5 ? { x: G.x + 46, y: G.y + G.prvi + (n + 0.5) * G.rh + 14, s: 0.42 } : { x: G.x + G.w / 2 + (G.x + G.w / 2 < G.W / 2 ? 1 : -1) * G.w * 0.4, y: G.y + G.h * 0.62, s: 0.42 };
          return { ...kr, traje: 1.35, put(q, od, z) { const e = meko(q), X = z.left + kr.x, Y = z.top + kr.y; return { x: mix(od.x, X, e) + Math.sin(e * Math.PI) * 34 * (X > od.x ? 1 : -1), y: mix(od.y, Y, e) + Math.sin(q * 15) * 2.4, kut: Math.sin(q * 13) * 5 * (1 - meko(q, 0.8, 1)), s: mix(od.s, kr.s, e) }; } };
        },
        gdje: (kv) => ({ x: kv.xy[0], y: kv.xy[1], s: 0.36 }),
      };
    },
    plus(u) {
      const ob = obala(913), d = el('path', { fill: 'rgba(246,235,208,.35)', stroke: '#8E2A22', 'stroke-width': 1.9, 'stroke-dasharray': '7 6', 'stroke-linecap': 'round' }, u), z = znakPlus(u, '#8E2A22'), n = new Natpis(u, PISMA.karta, { fill: '#6E1E18' });
      return { crtaj(G) { const cx = G.x + G.w / 2, cy = G.y + G.h / 2 - 13; set(d, { d: glatko(krug(ob, cx, cy, G.w / 2 - 10, G.h / 2 - 22, 0, 1), true), 'stroke-width': F(1.9 + G.z * 1.6), 'fill-opacity': F((0.35 + 0.4 * G.z) * 100) / 100 }); z(cx, cy, 12 + G.z * 2); n.na('Nova', cx, G.y + G.h - 15, G.w * 0.8, 23, 15, 1); } };
    },
  });
}
