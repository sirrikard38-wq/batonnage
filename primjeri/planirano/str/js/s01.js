'use strict';
// 1 Kameni svod: potkategorija je niša isklesana u zidu podruma, a vina su boce složene u njoj. Nova niša se isklesa.
{
  const luk = (x, y, w, h, s, sj) => {
    const q = sjeme(sj), t = [], j = (k = 1) => (q() - 0.5) * 4.6 * k;
    for (let i = 0; i < 4; i++) t.push([x + j(), y + h - (h * (1 - s) * i) / 4]);
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); t.push([x + w / 2 + (Math.cos(a) * w) / 2 + j(0.7), y + h * s - Math.sin(a) * h * s + j(0.7)]); }
    for (let i = 3; i >= 0; i--) t.push([x + w + j(), y + h - (h * (1 - s) * i) / 4]);
    return t;
  };
  /** Boce složene jedna na drugu: polumjer i mjesta (x od sredine, y od poda). */
  const hrpa = (n, w, h) => {
    for (let c = 3; c < 14; c++) {
      const r = Math.min(21, w / (2 * c)), rd = Math.max(1, Math.floor((h - 2 * r) / (1.76 * r)) + 1), m = [];
      for (let k = 0; k < rd; k++) { const u = c - (k % 2), red = Array.from({ length: u }, (_, i) => (i - (u - 1) / 2) * 2 * r).sort((a, b) => Math.abs(a) - Math.abs(b)); for (const x of red) m.push([x, r + k * 1.76 * r]); }
      if (m.length >= n) return { r, m };
    }
    return { r: 5, m: Array.from({ length: n }, (_, i) => [((i % 9) - 4) * 10, 5 + Math.floor(i / 9) * 9]) };
  };
  SCENE.push({
    id: 1, ime: 'Kameni svod', opis: 'Potkategorija je niša u zidu, vina su boce u njoj. Nova se iskleše.',
    svijet(c, W, H, q) {
      c.fillStyle = '#140d0c'; c.fillRect(0, 0, W, H);
      for (let y = -14; y < H + 20;) {
        const h = 40 + q() * 30; let x = -q() * 70;
        while (x < W + 10) {
          const w = 54 + q() * 74, j = () => (q() - 0.5) * 7, t = [[x + 2 + j(), y + 2 + j()], [x + w * 0.5, y + 1 + j() * 0.6], [x + w - 2 + j(), y + 2 + j()], [x + w - 2 + j() * 0.5, y + h * 0.5], [x + w - 2 + j(), y + h - 2 + j()], [x + w * 0.5, y + h - 1 + j() * 0.6], [x + 2 + j(), y + h - 2 + j()], [x + 2 + j() * 0.5, y + h * 0.5]];
          const p = new Path2D(glatko(t, true)), k = q(), b = boja(boja('#3a2d27', '#4f4037', q()), '#5a4a3a', k * k), g = c.createLinearGradient(x, y, x + w * 0.3, y + h); g.addColorStop(0, svjetlije(b, 0.08)); g.addColorStop(1, tamnije(b, 0.36)); c.fillStyle = g; c.fill(p);
          c.save(); c.clip(p); for (let i = 0; i < 34; i++) { c.fillStyle = q() < 0.5 ? 'rgba(0,0,0,.13)' : 'rgba(255,225,190,.06)'; c.beginPath(); c.ellipse(x + q() * w, y + q() * h, 0.6 + q() * 3.6, 0.5 + q() * 1.8, q() * 3, 0, TAU); c.fill(); } c.restore();
          c.strokeStyle = 'rgba(255,220,180,.09)'; c.lineWidth = 1; c.stroke(p); x += w + 2;
        }
        y += h + 2;
      }
      const v = c.createRadialGradient(W * 0.5, H * 0.4, 40, W * 0.5, H * 0.45, Math.max(W, H) * 0.7); v.addColorStop(0, 'rgba(10,4,4,.18)'); v.addColorStop(1, 'rgba(8,3,5,.82)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
    },
    def(d) {
      d.innerHTML = '<radialGradient id="ni-d" cx=".5" cy="1" r="1.05"><stop offset="0" stop-color="#5a3520"/><stop offset=".45" stop-color="#2a1711"/><stop offset="1" stop-color="#0b0506"/></radialGradient><radialGradient id="ni-s"><stop offset="0" stop-color="#ffc476" stop-opacity=".62"/><stop offset=".3" stop-color="#ff9d45" stop-opacity=".24"/><stop offset="1" stop-color="#ff8a30" stop-opacity="0"/></radialGradient><linearGradient id="ni-p" x2="0" y2="1"><stop offset="0" stop-color="#C9B59B"/><stop offset="1" stop-color="#8F7B66"/></linearGradient><linearGradient id="ni-v" x2="0" y2="1"><stop offset="0" stop-color="#fff2d6"/><stop offset="1" stop-color="#d8bd92"/></linearGradient><linearGradient id="ni-o" x2="0" y2="1"><stop offset="0" stop-color="#ff9a2e" stop-opacity=".2"/><stop offset=".35" stop-color="#ffb648"/><stop offset="1" stop-color="#fff3c4"/></linearGradient>';
    },
    mjesta: (n, W, H) => polica(n, W, H, { min: 146, max: 236, dno: 4, rub: 8 }),
    otvoreno(n, W, H) { const vr = 66, rh = ogr((H - vr - 60) / Math.max(n, 4), 52, 84), h = vr + n * rh + 52; return { x: 6, y: Math.max(4, (H - h) * 0.25), w: W - 12, h, rh, prvi: vr }; },
    novo(u, k) {
      const sj = k.sj, kam = Array.from({ length: 18 }, () => el('path', { stroke: '#120a08', 'stroke-width': 1.4 }, u)), rupa = el('path', { fill: '#0a0505' }, u), dub = el('path', { fill: 'url(#ni-d)' }, u), police = el('path', { fill: 'none', stroke: 'rgba(214,176,132,.34)', 'stroke-width': 1.3 }, u), boce = el('g', null, u);
      const pl = el('path', { fill: 'url(#ni-p)', stroke: '#1a0f0c', 'stroke-width': 1.2 }, u), pl2 = el('path', { fill: 'none', stroke: 'rgba(255,245,225,.55)', 'stroke-width': 1.1 }, u);
      const sj1 = new Natpis(u, PISMA.naslov, { fill: 'rgba(255,248,230,.55)' }), im = new Natpis(u, PISMA.naslov, { fill: '#2B1710' });
      const sv = el('g', null, u), sja = el('circle', { r: 74, fill: 'url(#ni-s)' }, sv), vo = el('path', { d: 'M-4.6 0V-17Q-2 -19.4 0 -17.6Q3 -20 4.8 -16.5V0Q0 1.6 -4.6 0ZM4.8 -14Q6.8 -12 5.6 -8Q5 -6.4 4.6 -9Z', fill: 'url(#ni-v)' }, sv), fi = el('path', { d: 'M0 -17V-21', stroke: '#3b1d10', 'stroke-width': 1.3 }, sv), pla = el('path', { fill: 'url(#ni-o)' }, sv);
      const mrv = Array.from({ length: 9 }, (_, i) => { const q = sjeme(sj + i * 7), e = el('path', { d: glatko(mrlja(0, 0, 3 + q() * 5, 2.5 + q() * 4, 6, i + sj, 0.3), true), fill: boja('#8b7867', '#5e5045', q()), opacity: 0 }, u); e.q = [(q() - 0.5) * 130, -40 - q() * 90, q() * 500]; return e; });
      const m = {}, qb = sjeme(sj + 3), bo = kam.map(() => boja('#6f5f52', '#A18C76', qb())), di = kam.map(() => 11 + qb() * 6);
      return {
        dodano(kv) { const g = el('g', null, boce); kv.gl = g; kv.sja = el('ellipse', { fill: 'url(#ni-s)', opacity: 0 }, g); kv.le = el('g', null, g); boca(kv.le, kv.v); kv.kr = el('g', null, g); el('circle', { r: 20, fill: STAKLO[kv.v.vrsta] }, kv.kr); el('circle', { r: 20, fill: 'url(#b-sjena)' }, kv.kr); el('circle', { r: 19.3, fill: 'none', stroke: 'rgba(255,255,255,.42)', 'stroke-width': 1.3 }, kv.kr); el('circle', { r: 13.6, fill: kugla(kv.v.boja), stroke: 'rgba(0,0,0,.5)', 'stroke-width': 1.6 }, kv.kr); el('path', { d: 'M-15.4 -4A16 16 0 0 1 -5 -15.2', fill: 'none', stroke: 'rgba(255,255,255,.7)', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, kv.kr); },
        maknuto(kv) { kv.gl.remove(); },
        crtaj(G) {
          const o = G.o, p = G.p, s = mix(0.4, 0.11, o), x = G.x + 15, y = G.y + 15, w = G.w - 30, h = G.h - 15 - 31, cx = x + w / 2, cy = y + h * 0.62;
          this.b = { x, y, w, h };
          if (!isto(m, x, y, w, h, s, p, G.z)) {
            const r = meko(p, 0.05, 0.9), t = luk(x, y, w, h, s, sj).map((a) => (p < 1 ? [mix(cx, a[0], r), mix(cy, a[1], r)] : a)), d = glatko(t) + 'Z'; set(rupa, { d });
            set(dub, { d: glatko(luk(x + 6, y + 7, w - 7, h - 7, s, sj).map((a) => (p < 1 ? [mix(cx, a[0], r), mix(cy, a[1], r)] : a))) + 'Z' });
            kam.forEach((e, i) => { const a = t[i], b = t[i + 1], sr = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], nx = -(b[1] - a[1]), ny = b[0] - a[0], l = Math.hypot(nx, ny) || 1, dd = -di[i] * r, ox = (nx / l) * dd, oy = (ny / l) * dd, sk = 0.04; void sr; set(e, { d: glatko([[mix(a[0], b[0], sk), mix(a[1], b[1], sk)], [mix(a[0], b[0], 1 - sk), mix(a[1], b[1], 1 - sk)], [mix(a[0], b[0], 1.05) + ox, mix(a[1], b[1], 1.05) + oy], [mix(a[0], b[0], 0.5) + ox * 1.08, mix(a[1], b[1], 0.5) + oy * 1.08], [mix(a[0], b[0], -0.05) + ox, mix(a[1], b[1], -0.05) + oy]], true), fill: G.z > 0.02 ? boja(bo[i], '#FFD9A0', G.z * 0.55) : bo[i], opacity: F(meko(p, 0.1 + i * 0.035, 0.35 + i * 0.035) * 100) / 100 }); });
            const q = sjeme(sj + 9), j = () => (q() - 0.5) * 2.6, y1 = y + h - 1, ls = mix(cx, x - 9, r), rs = mix(cx, x + w + 9, r); set(pl, { d: `M${F(ls + j())} ${F(y1 + 3)}L${F(ls + 5)} ${F(y1 + j() * 0.4)}L${F(rs - 5)} ${F(y1 + j() * 0.4)}L${F(rs + j())} ${F(y1 + 4)}L${F(rs - 3 + j())} ${F(y1 + 27)}L${F(mix(ls, rs, 0.6))} ${F(y1 + 29 + j())}L${F(ls + 4 + j())} ${F(y1 + 27)}Z` }); set(pl2, { d: `M${F(ls + 6)} ${F(y1 + 1.4)}L${F(rs - 6)} ${F(y1 + 1.4)}` });
          }
          mrv.forEach((e, i) => { const [dx, vy, r] = e.q, z = ogr((p - i * 0.02) / 0.8); set(e, p < 0.98 && k.svjezi ? { transform: `translate(${F(cx + dx * z)} ${F(cy + vy * z + 330 * z * z)}) rotate(${F(r * z)})`, opacity: F(meko(z, 0.02, 0.1) * (1 - meko(z, 0.7, 1)) * 100) / 100 } : { opacity: 0 }); });
          // boce: u pregledu im se vidi dno, u otvorenoj niši leže postrance
          const n = Math.max(1, G.n), hp = hrpa(n, G.sw - 52, (G.sh - 46) * 0.72), hr = (this.hr || (this.hr = new Opruga(hp.r, 70))).na(hp.r).korak(KORAK) ? this.hr.x : this.hr.x, pod = y + h - 1, tt = meko(o, 0.12, 0.85), so = ogr(((G.rh || 60) - 15) / 31, 0.05, 1.26);
          let lin = '';
          k.vina.forEach((kv, i) => {
            const a = hp.m[Math.min(hp.m.length - 1, i)], kx = kv.kx || (kv.kx = new Opruga(a[0], 70)), ky = kv.ky || (kv.ky = new Opruga(a[1], 70)); kx.na(a[0]).korak(KORAK); ky.na(a[1]).korak(KORAK);
            const ry = G.y + G.prvi + (kv.i.x + 0.5) * (G.rh || 60), X = mix(cx + kx.x, x + 24, o), Y = mix(pod - ky.x, ry, o), pp = ogr(kv.p.x), r = mix(hr, 14.5 * so, o); kv.xy = [X, Y, r, so];
            set(kv.gl, { transform: `translate(${F(X)} ${F(Y)})`, opacity: F(pp * 100) / 100 });
            set(kv.kr, { transform: `scale(${F((r / 20) * (1 - 0.7 * tt) * (0.6 + 0.4 * pp) * 100) / 100} ${F((r / 20) * (0.6 + 0.4 * pp) * 100) / 100})`, opacity: F((1 - meko(tt, 0.75, 1)) * 100) / 100 });
            set(kv.le, { transform: `rotate(90) scale(${F(mix(hr / 14.5, so, o) * 100) / 100} ${F(Math.max(0.001, tt * so) * 1000) / 1000})`, opacity: tt < 0.02 ? 0 : 1 });
            set(kv.sja, { rx: F(90 * so), ry: 34, cx: F(50 * so), opacity: F(kv.z.x * 100) / 100 });
            if (o > 0.3 && pp > 0.02) { const d = (w - 28) * meko(pp), ly = ry + 14.5 * so; lin += `M${F(x + 14)} ${F(ly + 3)}Q${F(x + 14 + d / 2)} ${F(ly + 4.6)} ${F(x + 14 + d)} ${F(ly + 2.4)}`; }
          });
          set(police, { d: lin || 'M0 0', opacity: F(meko(o, 0.6, 1) * 100) / 100 });
          const ip = (1 - meko(o, 0.05, 0.4)) * meko(p, 0.6, 1), nw = w - 30, nx = cx - 8, ny = y + h + 13; sj1.vis = im.vis = 26; sj1.na(G.ime || (G.pise ? '…' : 'Nova'), nx + 0.6, ny + 1, nw, 18, 13.5, 2, { opacity: F(ip * 100) / 100 }); im.na(G.ime || (G.pise ? '…' : 'Nova'), nx, ny, nw, 18, 13.5, 2, { opacity: F(ip * 100) / 100 });
          const f = 1 + 0.1 * Math.sin(G.t * 9.1 + sj) + 0.07 * Math.sin(G.t * 14.7 + sj * 2), nag = Math.sin(G.t * 3.1 + sj) * 1.5, H = 12.5 * f;
          set(sv, { transform: `translate(${F(x + w - 1)} ${F(y + h)})`, opacity: F(meko(p, 0.75, 1) * 100) / 100 }); set(sja, { cy: -26, opacity: F((0.72 + 0.1 * f) * 100) / 100, r: F(74 + 5 * f) });
          set(pla, { d: `M0 -20C-4.6 -23 ${F(-3.4 + nag * 0.3)} ${F(-20 - H * 0.62)} ${F(nag)} ${F(-20 - H)}C${F(3.6 + nag * 0.3)} ${F(-20 - H * 0.6)} 4.6 -23 0 -20Z` }); void vo; void fi;
        },
        red(kv, G) { const b = this.b, so = kv.xy[3], x = kv.xy[0] + 100 * so + 14; return { x, y: kv.xy[1], w: b.x + b.w - 14 - x, dodir: { x: b.x + 6, y: kv.xy[1] - G.rh / 2, w: b.w - 12, h: G.rh } }; },
        ulaz(G, v, n) { const b = this.b, hp = hrpa(n + 1, b.w - 22, b.h * 0.72), a = hp.m[Math.min(hp.m.length - 1, n)]; if (G.o > 0.5) { const so = Math.min(1.26, (G.rh - 15) / 31); return { x: b.x + 24, y: G.y + G.prvi + (n + 0.5) * G.rh, kut: 90, s: so }; } return { x: b.x + b.w / 2 + a[0] - 14, y: b.y + b.h - a[1], kut: 90, s: 0.34 }; },
        gdje: (kv, G) => (G.o > 0.5 ? { x: kv.xy[0], y: kv.xy[1], kut: 90, s: kv.xy[3] } : { x: kv.xy[0], y: kv.xy[1], s: 0.34, kut: 90 }),
      };
    },
    plus(u) {
      const d = el('path', { fill: 'rgba(240,194,123,.05)', stroke: '#F0C27B', 'stroke-width': 1.7, 'stroke-dasharray': '6 6', 'stroke-linecap': 'round' }, u), puk = el('path', { fill: 'none', stroke: 'rgba(8,3,3,.75)', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, u), z = znakPlus(u), n = new Natpis(u, PISMA.naslov, { fill: '#F0C27B' });
      return { crtaj(G) { const x = G.x + 15, y = G.y + 15, w = G.w - 30, h = G.h - 46, cx = x + w / 2, cy = y + h * 0.55; set(d, { d: glatko(luk(x, y, w, h, 0.4, 77)) + 'Z', 'stroke-width': F(1.7 + G.z * 1.6), 'fill-opacity': F((1 + 3 * G.z) * 10) / 10 }); set(puk, { d: `M${F(cx - 34)} ${F(cy - 30)}l12 13l-5 8l15 6M${F(cx + 38)} ${F(cy - 24)}l-11 8l3 9l-14 5M${F(cx - 24)} ${F(cy + 36)}l9 -12l-3 -7M${F(cx + 26)} ${F(cy + 34)}l-8 -13` }); z(cx, cy, 11 + G.z * 2); n.na('Nova', cx, y + h + 13, w, 18, 14, 1); } };
    },
  });
}
