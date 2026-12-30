'use strict';
// 9 Zviježđa: potkategorija je zviježđe (čaša, grozd, boca, vadičep…), svako vino zvijezda svoje boje. Novo zviježđe ostavi zvijezda padalica.
{
  // točke u kvadratu −1…1, spojnice, crtež iz starog atlasa i redoslijed kojim točke zauzimaju vina
  const LIKOVI = [
    { t: [[-0.5, -0.92], [0.5, -0.92], [-0.6, -0.38], [0.6, -0.38], [0, 0.12], [0, 0.66], [-0.42, 0.93], [0.42, 0.93]], s: [[0, 1], [0, 2], [2, 4], [4, 3], [3, 1], [4, 5], [5, 6], [5, 7]], c: 'M-50 -92C-68 -40 -56 6 -5 14L-4 74Q-6 88 -42 93H42Q6 88 4 74L5 14C56 6 68 -40 50 -92ZM-61 -40Q0 -26 61 -40', r: [2, 3, 4, 0, 1, 5, 6, 7] },
    { t: [[0.06, -0.96], [0.62, -0.7], [-0.62, -0.36], [0, -0.42], [0.6, -0.3], [-0.34, 0.08], [0.32, 0.1], [0, 0.5], [0.04, 0.94]], s: [[0, 3], [0, 1], [1, 4], [2, 3], [3, 4], [2, 5], [3, 5], [3, 6], [4, 6], [5, 7], [6, 7], [7, 8]], c: 'M4 -96Q8 -76 2 -62M6 -84Q34 -98 62 -72Q48 -52 26 -58Q12 -62 6 -84M-40 -56a21 21 0 1 0 1 0ZM0 -62a21 21 0 1 0 1 0ZM40 -52a21 21 0 1 0 1 0ZM-22 -16a21 21 0 1 0 1 0ZM20 -14a21 21 0 1 0 1 0ZM0 24a21 21 0 1 0 1 0ZM2 64a15 15 0 1 0 1 0Z', r: [3, 5, 6, 2, 4, 7, 8, 1, 0] },
    { t: [[-0.15, -0.95], [0.15, -0.95], [0.16, -0.42], [0.38, -0.12], [0.38, 0.92], [-0.38, 0.92], [-0.38, -0.12], [-0.16, -0.42], [0, 0.36]], s: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [6, 8], [8, 3]], c: 'M-14 -95H14V-44C14 -26 40 -26 40 -2V88Q40 94 34 94H-34Q-40 94 -40 88V-2C-40 -26 -14 -26 -14 -44ZM-40 16H40V60H-40ZM-14 -78H14', r: [8, 3, 6, 2, 4, 5, 7, 1, 0] },
    { t: [[-0.72, -0.86], [0, -0.74], [0.72, -0.86], [0, -0.3], [0.28, -0.06], [-0.24, 0.16], [0.24, 0.4], [-0.16, 0.64], [0.04, 0.95]], s: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]], c: 'M-78 -94Q-40 -104 0 -86Q40 -104 78 -94Q80 -76 62 -76Q28 -84 6 -66V-32Q34 -22 30 -6Q20 8 -26 14Q-32 26 24 38Q30 50 -16 62Q-20 72 4 96M-6 -32V-66Q-28 -84 -62 -76Q-80 -76 -78 -94', r: [1, 4, 5, 6, 3, 0, 2, 7, 8] },
    { t: [[-0.5, -0.8], [0.5, -0.8], [0.72, 0], [0.5, 0.8], [-0.5, 0.8], [-0.72, 0], [0, 0.02], [0, -0.86], [0, 0.88]], s: [[0, 7], [7, 1], [1, 2], [2, 3], [3, 8], [8, 4], [4, 5], [5, 0], [5, 6], [6, 2]], c: 'M-50 -84Q0 -98 50 -84Q90 0 50 84Q0 98 -50 84Q-90 0 -50 -84ZM-66 -46Q0 -32 66 -46M-66 46Q0 60 66 46M-22 -91Q-40 0 -22 91M22 -91Q40 0 22 91', r: [6, 0, 2, 4, 1, 5, 3, 7, 8] },
    { t: [[0, -0.95], [0.34, -0.64], [0, -0.32], [-0.34, -0.64], [0, 0.1], [0, 0.55], [0, 0.95], [0.4, 0.92], [0.36, 0.55]], s: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5], [5, 6], [6, 7], [5, 8]], c: 'M0 -100C46 -100 46 -30 8 -28V48H42V62H8V84H46V100H-8V-28C-46 -30 -46 -100 0 -100ZM0 -84C24 -84 24 -46 0 -46C-24 -46 -24 -84 0 -84Z', r: [2, 1, 3, 4, 0, 5, 6, 7, 8] },
  ];
  const zboja = (b) => (sjaj(b) < 0.36 ? boja(b, '#FF7C94', 0.62) : svjetlije(b, 0.14));
  const ISKRA = 'M0 -13Q1.5 -1.5 13 0Q1.5 1.5 0 13Q-1.5 1.5 -13 0Q-1.5 -1.5 0 -13Z';
  SCENE.push({
    id: 9, ime: 'Zviježđa', opis: 'Potkategorija je zviježđe, svako vino zvijezda svoje boje.',
    svijet(c, W, H, q) {
      const g = c.createLinearGradient(0, 0, W * 0.5, H); g.addColorStop(0, '#070A1E'); g.addColorStop(0.5, '#10143A'); g.addColorStop(1, '#0A0A1C'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const put = (s) => [W * (1.1 - 1.2 * s) + Math.sin(s * 5) * 22, H * (-0.05 + 1.1 * s)];
      for (let i = 0; i < 34; i++) { const [x, y] = put(i / 33), r = 50 + q() * 76, z = c.createRadialGradient(x, y, 0, x, y, r), b = q() < 0.4 ? '150,92,168' : q() < 0.6 ? '88,112,200' : '196,120,136'; z.addColorStop(0, `rgba(${b},${0.05 + q() * 0.06})`); z.addColorStop(1, `rgba(${b},0)`); c.fillStyle = z; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
      for (let i = 0; i < 900; i++) { const [x, y] = put(q()), a = (q() + q() + q() - 1.5) * 74; c.fillStyle = `rgba(226,226,255,${0.08 + q() * 0.34})`; const r = 0.4 + q() * q() * 1; c.fillRect(x + a, y + a * 0.6, r, r); }
      for (let i = 0; i < 240; i++) { c.fillStyle = `rgba(255,250,240,${0.12 + q() * 0.5})`; c.beginPath(); c.arc(q() * W, q() * H, 0.35 + q() * q() * 1.1, 0, TAU); c.fill(); }
      c.strokeStyle = 'rgba(150,170,230,.1)'; c.lineWidth = 0.8; for (let i = 1; i < 6; i++) { c.beginPath(); c.arc(W * 0.5, H * 1.35, i * H * 0.24, 0, TAU); c.stroke(); } for (let i = 0; i < 14; i++) { const a = -Math.PI * (i / 13); c.beginPath(); c.moveTo(W * 0.5, H * 1.35); c.lineTo(W * 0.5 + Math.cos(a) * H * 1.6, H * 1.35 + Math.sin(a) * H * 1.6); c.stroke(); }
    },
    def(d) { d.innerHTML = '<linearGradient id="zv-r"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#FFF6DC"/></linearGradient>'; },
    mjesta: (n, W, H) => polica(n, W, H, { min: 148, max: 250, dno: 15, vrh: 8, rub: 14 }),
    otvoreno(n, W, H) { const rh = ogr((H - 40) / Math.max(n, 4), 58, 92); return { x: 6, y: 6, w: W - 12, h: Math.max(H - 14, 20 + n * rh + 20), rh, prvi: 20 }; },
    novo(u, k) {
      const li = LIKOVI[k.rbr % LIKOVI.length], q = sjeme(k.sj), crt = el('path', { d: li.c, fill: 'rgba(120,146,226,.09)', stroke: 'rgba(150,176,246,.3)', 'fill-rule': 'evenodd', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, u), veze = el('path', { fill: 'none', stroke: '#C9D6FF', 'stroke-width': 1.2, 'stroke-linecap': 'round', pathLength: 1 }, u), niz = el('path', { fill: 'none', stroke: '#C9D6FF', 'stroke-width': 1.2, 'stroke-linecap': 'round' }, u);
      const male = li.t.map(() => ({ f: q() * TAU, v: 1.2 + q() * 1.6, e: el('circle', { r: 2.1, fill: '#FFFFFF' }, u) })), zv = el('g', null, u), im = new Natpis(u, PISMA.naslov, { fill: '#F3F1FF' }), pad = el('g', { opacity: 0 }, u); el('path', { d: 'M-120 -1.2L0 -2.4V2.4L-120 1.2Z', fill: 'url(#zv-r)' }, pad); el('path', { d: ISKRA, fill: '#FFF6DC' }, pad);
      const visak = Array.from({ length: 12 }, (_, i) => { const a = i * 2.4 + q(), r = 0.62 + q() * 0.3; return [Math.cos(a) * r * 1.05, Math.sin(a) * r * 0.8]; });
      const mjesto = (i) => (i < li.r.length ? li.t[li.r[i]] : visak[(i - li.r.length) % visak.length]);
      return {
        lije: 0.1,
        dodano(kv) { const b = zboja(kv.v.boja), g = el('g', null, zv); kv.gl = g; kv.sja = el('circle', { r: 30, fill: halo(b), opacity: 0.85 }, g); kv.sja2 = el('circle', { r: 21, fill: 'none', stroke: '#FFF6DC', 'stroke-width': 1.3, 'stroke-dasharray': '3 4', opacity: 0 }, g); kv.is = el('path', { d: ISKRA, fill: svjetlije(b, 0.4) }, g); el('circle', { r: 4.7, fill: b }, g); el('circle', { r: 2.4, fill: '#FFFFFF' }, g); kv.ft = q() * TAU; kv.bl = 0; },
        stigao(kv) { kv.bl = 1; },
        maknuto(kv) { kv.gl.remove(); },
        crtaj(G) {
          const o = G.o, p = G.p, sx = G.sx + G.sw / 2, sy = G.sy + (G.sh - 26) / 2, m0 = Math.min(G.sw * 0.44, (G.sh - 34) / 2 / 1.0), sl = this.sl || (this.sl = Math.max(...li.t.map((t) => Math.abs(t[0]))) + 0.08), mv = Math.min(G.W * 0.46, G.H * 0.42, (G.W - 236) / (2 * sl)), cx = mix(sx, G.W - 10 - sl * mv, o), cy = mix(sy, G.ot.vrh + G.H * 0.5, o), m = mix(m0, mv, o), rh = G.rh || 60, kr = ((k.sj % 9) - 4) * 1.6 * (1 - o) + Math.sin(G.t * 0.22 + k.sj) * 1.2, R = (kr * Math.PI) / 180, C = Math.cos(R), Z = Math.sin(R), pt = (t) => [cx + (t[0] * C - t[1] * Z) * m, cy + (t[0] * Z + t[1] * C) * m];
          const pc = meko(p, 0.4, 0.98), tama = 1 - 0.62 * o; set(crt, { transform: `translate(${F(cx)} ${F(cy)}) rotate(${F(kr)}) scale(${Math.round(m * 10) / 1000})`, 'stroke-width': F((1.2 / m) * 1000) / 10, opacity: F(meko(p, 0.7, 1) * mix(1, 0.75, o) * (1 + G.z * 1.4) * 100) / 100 });
          const L = li.t.map(pt); set(veze, { d: li.s.map(([a, b]) => { const x = L[a], y = L[b], dx = y[0] - x[0], dy = y[1] - x[1], l = Math.hypot(dx, dy) || 1, r = Math.min(7, l * 0.2); return `M${F(x[0] + (dx / l) * r)} ${F(x[1] + (dy / l) * r)}L${F(y[0] - (dx / l) * r)} ${F(y[1] - (dy / l) * r)}`; }).join(''), 'stroke-dasharray': pc < 1 ? `${Math.round(pc * 1000) / 1000} 2` : 'none', opacity: F(0.6 * tama * (1 + G.z * 0.8) * 100) / 100, 'stroke-width': F(1.2 + G.z) });
          const n = k.vina.length, zauz = new Set(li.r.slice(0, o > 0.5 ? 0 : n)); male.forEach((z, i) => { const v = meko(p, 0.36 + i * 0.05, 0.5 + i * 0.05); set(z.e, { cx: F(L[i][0]), cy: F(L[i][1]), r: F(2.1 * v), opacity: F((zauz.has(i) ? 0.25 : 0.62 + 0.36 * Math.sin(G.t * z.v + z.f)) * tama * 100) / 100 }); });
          const nz = [], vz = ogr(1.12 - n * 0.035, 0.62, 1.08);
          k.vina.forEach((kv, i) => {
            const c = mjesto(i), kx = kv.kx || (kv.kx = new Opruga(c[0], 50)), ky = kv.ky || (kv.ky = new Opruga(c[1], 50)); kx.na(c[0]).korak(1 / 60); ky.na(c[1]).korak(1 / 60); const a = pt([kx.x, ky.x]), ry = G.y + G.prvi + (kv.i.x + 0.5) * rh, X = mix(a[0], G.x + 50 + Math.sin(kv.i.x * 2.1 + 1) * 17, o), Y = mix(a[1], ry, o), pp = Math.max(0, kv.p.x), tr = 1 + 0.1 * Math.sin(G.t * 2.1 + kv.ft); kv.bl = Math.max(0, kv.bl - (G.dt || 1 / 60) * 1.5); kv.xy = [X, Y]; nz.push([mix(G.x + 50, X, ogr(pp)), Y]);
            set(kv.gl, { transform: `translate(${F(X)} ${F(Y)}) scale(${F(pp * mix(vz, 1.32, o) * 100) / 100})` }); set(kv.is, { transform: `scale(${F(tr * (1 + kv.bl * 2.2) * 100) / 100})` }); set(kv.sja, { opacity: F((0.72 + 0.16 * Math.sin(G.t * 1.6 + kv.ft) + 0.3 * kv.z.x) * 100) / 100, r: F(30 * (1 + kv.bl * 0.9)) }); set(kv.sja2, { opacity: F(kv.z.x * 90) / 100, transform: `rotate(${F(G.t * 20)})` });
          });
          let d = ''; for (let i = 1; i < nz.length; i++) { const x = nz[i - 1], y = nz[i], dx = y[0] - x[0], dy = y[1] - x[1], l = Math.hypot(dx, dy) || 1, r = Math.min(18, l * 0.3); d += `M${F(x[0] + (dx / l) * r)} ${F(x[1] + (dy / l) * r)}L${F(y[0] - (dx / l) * r)} ${F(y[1] - (dy / l) * r)}`; } set(niz, { d: d || 'M0 -99', opacity: F(meko(o, 0.55, 1) * 65) / 100 });
          const z = ogr(p / 0.42); set(pad, k.svjezi && p < 0.46 ? { transform: `translate(${F(mix(sx - 250, sx, z))} ${F(mix(sy - 190, sy, z))}) rotate(37)`, opacity: F(meko(z, 0, 0.12) * (1 - meko(p, 0.38, 0.46)) * 100) / 100 } : { opacity: 0 });
          im.na(G.ime || (G.pise ? '…' : 'Nova'), sx, G.sy + G.sh - 11, G.sw - 6, 20, 13, 1, { opacity: F((1 - meko(o, 0.05, 0.4)) * meko(p, 0.6, 1) * 100) / 100 });
        },
        red(kv, G) { const x = G.x + 96, y = G.y + G.prvi + (kv.i.x + 0.5) * G.rh; return { x, y, w: G.x + G.w - 18 - x, boja: '#FFFFFF', boja2: '#C3CBEA', dodir: { x: G.x + 6, y: y - G.rh / 2, w: G.w - 12, h: G.rh } }; },
        ulaz(G, v, n) {
          const sx = G.sx + G.sw / 2, sy = G.sy + (G.sh - 26) / 2, m0 = Math.min(G.sw * 0.44, (G.sh - 34) / 2), c = mjesto(n), kr = G.o > 0.5 ? { x: G.x + 50 + Math.sin(n * 2.1 + 1) * 17, y: G.y + G.prvi + (n + 0.5) * G.rh } : { x: sx + c[0] * m0, y: sy + c[1] * m0 };
          // boca se zavrti i smanji u iskru
          return { ...kr, s: 0.04, traje: 0.95, put(q, od, z) { const e = meko(q), X = z.left + kr.x, Y = z.top + kr.y; return { x: mix(od.x, X, e) + Math.sin(e * Math.PI) * 46, y: mix(od.y, Y, e) - Math.sin(e * Math.PI) * 40, kut: e * 540, s: mix(od.s, 0.05, meko(q, 0.25, 1)), vid: 1 - meko(q, 0.9, 1) * 0.7 }; } };
        },
        gdje: (kv) => ({ x: kv.xy[0], y: kv.xy[1], s: 0.12 }),
      };
    },
    plus(u) {
      const q = sjeme(8), t = [[-0.5, -0.7], [0.36, -0.86], [0.72, -0.1], [0.4, 0.62], [-0.36, 0.74], [-0.74, 0.06]], d = el('path', { fill: 'rgba(240,194,123,.04)', stroke: '#F0C27B', 'stroke-width': 1.5, 'stroke-dasharray': '3 7', 'stroke-linecap': 'round' }, u), zv = t.map(() => ({ f: q() * TAU, e: el('path', { d: ISKRA, fill: '#F0C27B' }, u) })), z = znakPlus(u), n = new Natpis(u, PISMA.naslov, { fill: '#F0C27B' });
      return { crtaj(G) { const cx = G.x + G.w / 2, cy = G.y + (G.h - 26) / 2, m = Math.min(G.w * 0.44, (G.h - 34) / 2) * 0.94, L = t.map((a) => [cx + a[0] * m, cy + a[1] * m]); set(d, { d: 'M' + L.map((a) => F(a[0]) + ' ' + F(a[1])).join('L') + 'Z', 'stroke-width': F(1.5 + G.z * 1.6), 'fill-opacity': F((1 + 4 * G.z) * 10) / 10 }); zv.forEach((a, i) => set(a.e, { transform: `translate(${F(L[i][0])} ${F(L[i][1])}) scale(${F((0.62 + 0.14 * Math.sin(G.t * 1.7 + a.f)) * 100) / 100})` })); z(cx, cy, 12 + G.z * 2); n.na('Nova', cx, G.y + G.h - 11, G.w, 20, 14, 1); } };
    },
  });
}
