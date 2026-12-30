'use strict';
// 3 Dekanteri: potkategorija je dekanter, svako vino jedan sloj u njemu; novo vino se dolije odozgo.
{
  // [visina 0–1, pomak sredine, polovica širine]
  const OBLICI = [
    [[0, 0, 0.15], [0.03, 0, 0.115], [0.12, 0, 0.082], [0.28, 0, 0.082], [0.38, 0, 0.14], [0.52, 0, 0.34], [0.68, 0, 0.475], [0.8, 0, 0.5], [0.9, 0, 0.46], [0.97, 0, 0.36], [1, 0, 0.28]],
    [[0, 0.24, 0.13], [0.03, 0.235, 0.1], [0.14, 0.2, 0.075], [0.3, 0.12, 0.08], [0.42, 0.05, 0.17], [0.56, -0.01, 0.37], [0.7, -0.02, 0.47], [0.82, 0, 0.49], [0.92, 0, 0.42], [1, 0, 0.27]],
    [[0, 0, 0.13], [0.03, 0, 0.1], [0.14, 0, 0.078], [0.3, 0, 0.08], [0.44, 0, 0.13], [0.6, 0.0, 0.24], [0.78, 0, 0.39], [0.9, 0, 0.49], [0.96, 0, 0.5], [1, 0, 0.43]],
    [[0, -0.27, 0.12], [0.03, -0.265, 0.095], [0.13, -0.24, 0.072], [0.27, -0.17, 0.078], [0.38, -0.08, 0.17], [0.52, 0, 0.43], [0.68, 0.01, 0.495], [0.83, 0, 0.49], [0.93, 0, 0.42], [1, 0, 0.3]],
    [[0, 0, 0.14], [0.03, 0, 0.11], [0.12, 0, 0.08], [0.22, 0, 0.1], [0.32, 0, 0.22], [0.4, 0, 0.235], [0.48, 0, 0.17], [0.6, 0, 0.33], [0.76, 0, 0.485], [0.88, 0, 0.47], [0.96, 0, 0.36], [1, 0, 0.27]],
    [[0, 0.05, 0.13], [0.03, 0.05, 0.1], [0.13, 0.04, 0.08], [0.26, 0.02, 0.09], [0.36, 0, 0.27], [0.5, 0, 0.42], [0.66, 0, 0.44], [0.82, 0, 0.38], [0.93, 0, 0.27], [1, 0, 0.23]],
  ];
  const VELIK = (vr) => [[0, 0, 0.17], [vr * 0.12, 0, 0.125], [vr * 0.4, 0, 0.095], [vr * 0.62, 0, 0.13], [vr * 0.86, 0, 0.4], [vr * 1.05, 0, 0.485], [vr * 1.4, 0.0, 0.5], [0.6, 0.004, 0.493], [0.86, 0, 0.5], [0.96, 0, 0.46], [1, 0, 0.36]];
  const RED = Array.from({ length: 27 }, (_, i) => { const x = i / 26; return x < 0.3 ? x * 0.62 : 0.186 + (x - 0.3) * (0.814 / 0.7); });
  const uzorak = (t) => { const c = t.map((p) => [p[0], p[1]]), w = t.map((p) => [p[0], p[2]]); return RED.map((v) => { const a = profil(c, v), b = profil(w, v); return [a - b, a + b]; }); };
  const MALI = OBLICI.map(uzorak); let vel = null, velK = 0;
  const rub = (G, m, o, vr) => {
    if (o > 0 && velK !== vr) { velK = vr; vel = uzorak(VELIK(vr)); }
    const L = [], R = [], cx = G.x + G.w / 2;
    RED.forEach((v, i) => { const a = o > 0 ? mix(m[i][0], vel[i][0], o) : m[i][0], b = o > 0 ? mix(m[i][1], vel[i][1], o) : m[i][1], y = G.y + v * G.h; L.push([cx + a * G.w, y]); R.push([cx + b * G.w, y]); });
    return { L, R, d: glatko([...L, ...R.reverse()], false) + 'Z', cx };
  };
  let br = 0;
  SCENE.push({
    id: 3, ime: 'Dekanteri u slojevima', opis: 'Potkategorija je dekanter, svako vino sloj. Novo se dolije odozgo.',
    svijet(c, W, H, q) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#120a0f'); g.addColorStop(0.55, '#1f1113'); g.addColorStop(1, '#0d070b'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) { const x = q() * W, y = q() * H * 0.95, r = 10 + q() * 44, a = 0.03 + q() * 0.07, z = c.createRadialGradient(x, y, r * 0.2, x, y, r); const b = q() < 0.5 ? '240,178,96' : '190,70,60'; z.addColorStop(0, `rgba(${b},${a})`); z.addColorStop(0.86, `rgba(${b},${a * 0.8})`); z.addColorStop(1, `rgba(${b},0)`); c.fillStyle = z; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
      const v = c.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.25, W / 2, H * 0.5, Math.max(W, H) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,1,4,.7)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
    },
    def(d) {
      d.innerHTML = '<linearGradient id="dk-s"><stop offset="0" stop-color="#12050a" stop-opacity=".5"/><stop offset=".16" stop-color="#fff" stop-opacity=".1"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".84" stop-color="#12050a" stop-opacity=".06"/><stop offset="1" stop-color="#12050a" stop-opacity=".55"/></linearGradient><linearGradient id="dk-p" x2="0" y2="1"><stop offset="0" stop-color="#6b432a"/><stop offset=".3" stop-color="#4a2c1b"/><stop offset="1" stop-color="#24130d"/></linearGradient>';
    },
    mjesta: (n, W, H) => polica(n, W, H, { min: 150, max: 250, dno: 16 }),
    prije(t, dt, A) { police(A, 'url(#dk-p)'); },
    iza(iza) { A.sc.police = []; A.sc.uPolice = iza; },
    otvoreno(n, W, H) { const rh = ogr((H - 150) / Math.max(n, 3), 54, 84), vr = 118, h = Math.max(vr + n * rh + 26, Math.min(H - 26, vr + n * rh + 60)); return { x: 14, y: 14, w: W - 28, h, rh, vr }; },
    novo(u, k) {
      const id = 'dk' + ++br, cp = el('clipPath', { id }, u), cpd = el('path', null, cp);
      const sj = el('ellipse', { fill: 'rgba(0,0,0,.45)' }, u), staklo = el('path', { fill: 'rgba(255,240,225,.055)' }, u);
      const sl = el('g', { 'clip-path': `url(#${id})` }, u), mlaz = el('path', { fill: 'none', 'stroke-linecap': 'round', opacity: 0 }, sl);
      const sjena = el('path', { fill: 'url(#dk-s)' }, u);
      const od1 = el('path', { fill: 'none', stroke: 'rgba(255,255,255,.62)', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, u), od2 = el('path', { fill: 'none', stroke: 'rgba(255,255,255,.3)', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, u);
      const obris = el('path', { fill: 'none', stroke: '#F3DDB8', 'stroke-width': 1.7, 'stroke-linejoin': 'round', pathLength: 1 }, u), usta = el('ellipse', { fill: 'rgba(20,8,12,.5)', stroke: '#F3DDB8', 'stroke-width': 1.5 }, u);
      const pl = plocica(u);
      const m = MALI[k.rbr % MALI.length];
      return {
        lije: 1.05,
        dodano(kv) { const g = el('g'); kv.f = el('path', { fill: kv.v.boja }, g); kv.c = el('path', { fill: 'none', stroke: svjetlije(kv.v.boja, sjaj(kv.v.boja) > 0.55 ? 0.55 : 0.32), 'stroke-width': 1.6 }, g); kv.sl = g; sl.insertBefore(g, mlaz.nextSibling); kv.q = Math.random() * 9; },
        maknuto(kv) { kv.sl.remove(); },
        crtaj(G) {
          const o = G.o, p = G.p, vr = G.ot.vr ? G.ot.vr / G.ot.h : 0.2, r = rub(G, m, o, F(vr * 1000) / 1000); this.r = r;
          set(cpd, { d: r.d }); set(staklo, { d: r.d, opacity: F(p * 100) / 100 }); set(sjena, { d: r.d, opacity: F(p * 100) / 100 });
          set(obris, { d: r.d, 'stroke-dasharray': p < 1 ? `${meko(p, 0, 0.85)} 2` : 'none', 'stroke-width': F(1.7 + G.z * 1.6), stroke: G.z > 0.02 ? boja('#F3DDB8', '#FFE9B8', G.z) : '#F3DDB8' });
          const top = r.L[0], tr = r.R[r.R.length - 1], ux = (top[0] + tr[0]) / 2, uw = (tr[0] - top[0]) / 2; set(usta, { cx: F(ux), cy: F(top[1]), rx: F(uw), ry: F(uw * 0.24), opacity: F(meko(p, 0.7, 1) * 100) / 100 });
          set(sj, { cx: F(r.cx), cy: F(G.y + G.h + 1), rx: F(G.w * 0.46), ry: F(5 + 3 * o), opacity: F(p * (1 - o) * 100) / 100 });
          // slojevi: prvo spremljeno vino je na dnu
          const n = G.n || 1, yb = G.y + G.h, tm = Math.min(0.125, 0.5 / n) * G.h; let ys = yb - 0.02 * G.h * (1 - o), yo = yb - 20 * o; const x0 = G.x - 4, x1 = G.x + G.w + 4;
          let dno = 0;
          for (const kv of [...k.vina]) {
            const pp = ogr(kv.p.x) * (kv.tok === undefined ? 1 : meko(kv.tok, 0.2, 0.96)), a = (1.1 + (kv.tok !== undefined ? 3.4 * Math.sin(Math.PI * ogr(kv.tok)) : 0)) * (1 + o * 0.9);
            dno += pp * mix(tm, G.ot.rh || 60, o); const y = mix(ys, yo, o) - dno; kv.y = y; kv.hh = pp * mix(tm, G.ot.rh || 60, o);
            const t = []; for (let i = 0; i <= 6; i++) { const x = mix(x0, x1, i / 6); t.push([x, y + a * Math.sin(i * 1.35 + kv.q + G.t * 0.55) + a * 0.5 * Math.sin(i * 2.3 - G.t * 0.37 + kv.q * 2)]); }
            const kr = glatko(t); set(kv.f, { d: kr + `L${F(x1)} ${F(yb + 6)}L${F(x0)} ${F(yb + 6)}Z`, 'fill-opacity': F(0.94 * meko(pp, 0, 0.08) * 100) / 100, fill: kv.z.x > 0.01 ? svjetlije(kv.v.boja, kv.z.x * 0.16) : kv.v.boja }); set(kv.c, { d: kr, opacity: F(0.9 * meko(pp, 0.03, 0.15) * 100) / 100 });
          }
          this.povrsina = mix(ys, yo, o) - dno;
          const lj = k.vina.find((x) => x.tok !== undefined);
          if (lj) { // (mlaz ide niz grlo, a iz grla pada ravno)
            const s = lj.tok, a = meko(s, 0.05, 0.24), b = meko(s, 0.8, 1), j = r.R.length - 1, sr = (i) => [(r.L[i][0] + r.R[j - i][0]) / 2, r.L[i][1]], c = o < 0.5 ? [sr(0), sr(4), sr(7), sr(9)] : [sr(0), sr(3)], z0 = c[c.length - 1], y1 = this.povrsina + 4;
            const tt = [[c[0][0], c[0][1] - 5], ...c, [z0[0] + 0.8 * Math.sin(G.t * 9), (z0[1] + y1) / 2], [z0[0], y1]], uk = tt.length - 1, po = (x) => { x *= uk; const i = Math.min(uk - 1, Math.floor(x)); return [mix(tt[i][0], tt[i + 1][0], x - i), mix(tt[i][1], tt[i + 1][1], x - i)]; };
            set(mlaz, { d: glatko(Array.from({ length: 9 }, (_, i) => po(mix(b, a, i / 8)))), stroke: lj.v.boja, 'stroke-width': F(3.4 + o), opacity: 1 }); } else set(mlaz, { opacity: 0 });
          const B = r.L.map((q) => [q[0] + G.w * 0.045 + 2, q[1]]).slice(12, 21); set(od1, { d: glatko(B), opacity: F(meko(p, 0.6, 1) * (1 - 0.45 * o) * 100) / 100 });
          const D = r.R.slice().reverse().map((q) => [q[0] - G.w * 0.04 - 2, q[1]]).slice(17, 22); set(od2, { d: glatko(D), opacity: F(meko(p, 0.6, 1) * 100) / 100 });
          const c5 = r.L[9], d5 = r.R[r.R.length - 1 - 9], c3 = r.L[5], d3 = r.R[r.R.length - 1 - 5];
          pl.na(G, (c5[0] + d5[0]) / 2, G.y + G.h * 0.4, G.sw - 12, c3, d3, (1 - meko(o, 0.05, 0.45)) * meko(p, 0.75, 1));
        },
        red(kv, G) { const h = kv.hh, y = kv.y + h / 2; const b = naPodlozi(kv.v.boja); return { x: G.x + G.w / 2, y, w: G.w - 70, sidro: 'middle', boja: b, boja2: b, vid: meko(h / (G.ot.rh || 60), 0.5, 0.95), dodir: { x: G.x + 6, y: kv.y, w: G.w - 12, h: Math.max(1, h) } }; },
        ulaz(G) { const s = 0.5, a = 116, x = (this.r.L[0][0] + this.r.R[this.r.R.length - 1][0]) / 2, R = (a * Math.PI) / 180; return { x: x - 97 * s * Math.sin(R) + 1, y: G.y - 7 + 97 * s * Math.cos(R), kut: a, s }; },
        gdje(kv, G) { return { x: G.x + G.w / 2, y: kv.y + kv.hh, s: 0.36 }; },
      };
    },
    plus(u) {
      const d = el('path', { fill: 'rgba(240,194,123,.05)', stroke: '#F0C27B', 'stroke-width': 1.6, 'stroke-dasharray': '5 6', 'stroke-linecap': 'round' }, u), z = znakPlus(u), n = new Natpis(u, PISMA.ruka, { fill: '#F0C27B' });
      return { crtaj(G) { const r = rub(G, MALI[2], 0, 0); set(d, { d: r.d, 'stroke-width': F(1.6 + G.z * 1.6), 'fill-opacity': F((1 + G.z * 3) * 10) / 10 }); z(r.cx, G.y + G.h * 0.68, 11 + G.z * 2); n.na('Nova', r.cx, G.y + G.h * 0.86, G.w - 20, 22, 16, 1); } };
    },
  });
}
