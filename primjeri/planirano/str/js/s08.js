'use strict';
// 8 Podmorski podrum: potkategorija je amfora na dnu mora, svako vino riba u svojoj boji koja pliva oko nje.
{
  // [visina 0–1, polovica širine]
  const OBLICI = [
    [[0, 0.21], [0.035, 0.165], [0.13, 0.125], [0.21, 0.15], [0.32, 0.36], [0.44, 0.47], [0.58, 0.47], [0.74, 0.36], [0.88, 0.2], [0.96, 0.13], [1, 0.12]],
    [[0, 0.24], [0.04, 0.19], [0.1, 0.16], [0.17, 0.19], [0.27, 0.42], [0.4, 0.495], [0.54, 0.46], [0.7, 0.33], [0.86, 0.19], [0.96, 0.15], [1, 0.16]],
    [[0, 0.19], [0.035, 0.145], [0.16, 0.115], [0.26, 0.16], [0.4, 0.39], [0.54, 0.46], [0.68, 0.41], [0.82, 0.28], [0.93, 0.15], [1, 0.1]],
  ];
  const RED = Array.from({ length: 21 }, (_, i) => i / 20);
  const obris = (t, cx, y, w, h, p) => { const L = [], R = []; for (const v of RED) { if (v > p) break; const r = profil(t, v) * w; L.push([cx - r, y + v * h]); R.push([cx + r, y + v * h]); } return glatko([...L, ...R.reverse()], false) + 'Z'; };
  function riba(u, b) {
    const g = el('g', null, u), t = tamnije(b, 0.42), rep = el('path', { d: 'M-15 0Q-24 -11 -31 -11Q-26 0 -31 11Q-24 11 -15 0Z', fill: tamnije(b, 0.14), stroke: t, 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, g);
    el('path', { d: 'M-5 -9Q2 -20 12 -10Z M-3 9Q1 17 8 9Z', fill: tamnije(b, 0.14), stroke: t, 'stroke-width': 1.1, 'stroke-linejoin': 'round' }, g); el('path', { d: 'M-18 0Q-6 -13 9 -11Q21 -9 24 0Q21 9 9 11Q-6 13 -18 0Z', fill: kugla(b), stroke: t, 'stroke-width': 1.3 }, g);
    el('path', { d: 'M10 -8.6Q6 0 10 8.6M1 -6q-3 3 0 6M1 1q-3 3 0 6M-6 -4q-2.4 3.4 0 7', fill: 'none', stroke: t, 'stroke-width': 1, 'stroke-opacity': 0.6, 'stroke-linecap': 'round' }, g); el('circle', { cx: 16, cy: -2.6, r: 3.2, fill: '#FFFDF4', stroke: t, 'stroke-width': 0.8 }, g); el('circle', { cx: 16.9, cy: -2.4, r: 1.5, fill: '#140A10' }, g); el('path', { d: 'M23 2.6q-3 1.6 -4.4 .4', fill: 'none', stroke: t, 'stroke-width': 1.1, 'stroke-linecap': 'round' }, g);
    return { g, rep };
  }
  SCENE.push({
    id: 8, ime: 'Podmorski podrum', opis: 'Potkategorija je amfora, svako vino riba svoje boje.',
    svijet(c, W, H, q) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1F7280'); g.addColorStop(0.3, '#125060'); g.addColorStop(0.7, '#0A3040'); g.addColorStop(1, '#061B27'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 7; i++) { const x = W * (-0.1 + i * 0.17) + q() * 20, w = 16 + q() * 36, z = c.createLinearGradient(0, 0, 0, H * 0.8); z.addColorStop(0, `rgba(190,240,232,${0.1 + q() * 0.1})`); z.addColorStop(1, 'rgba(190,240,232,0)'); c.fillStyle = z; c.beginPath(); c.moveTo(x, -5); c.lineTo(x + w, -5); c.lineTo(x + w * 2.6 + H * 0.24, H * 0.86); c.lineTo(x + H * 0.2, H * 0.86); c.fill(); }
      for (let i = 0; i < 130; i++) { c.fillStyle = `rgba(214,246,240,${0.05 + q() * 0.16})`; c.beginPath(); c.arc(q() * W, q() * H, 0.5 + q() * 1.2, 0, TAU); c.fill(); }
      const v = c.createRadialGradient(W / 2, H * 0.4, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7); v.addColorStop(0, 'rgba(0,10,16,0)'); v.addColorStop(1, 'rgba(2,10,18,.62)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
    },
    def(d) { d.innerHTML = '<linearGradient id="am-g"><stop offset="0" stop-color="#5E2A1C"/><stop offset=".24" stop-color="#D08158"/><stop offset=".45" stop-color="#B9653F"/><stop offset="1" stop-color="#43190F"/></linearGradient><linearGradient id="am-p" x2="0" y2="1"><stop offset="0" stop-color="#C9B37E"/><stop offset=".4" stop-color="#8E7E5C"/><stop offset="1" stop-color="#2E3436" stop-opacity="0"/></linearGradient>'; },
    mjesta: (n, W, H) => polica(n, W, H, { min: 150, max: 250, dno: 16, vrh: 8, rub: 10 }),
    iza(iza, ispred) {
      this.dna = []; this.uDna = iza; this.mjh = []; const q = sjeme(77); for (let i = 0; i < 16; i++) { const e = el('g', null, ispred), r = 1.6 + q() * q() * 5; el('circle', { r: F(r), fill: 'rgba(210,246,242,.1)', stroke: 'rgba(222,250,246,.6)', 'stroke-width': 1 }, e); el('path', { d: `M${F(-r * 0.5)} ${F(-r * 0.2)}Q${F(-r * 0.4)} ${F(-r * 0.6)} 0 ${F(-r * 0.62)}`, fill: 'none', stroke: 'rgba(255,255,255,.8)', 'stroke-width': 1, 'stroke-linecap': 'round' }, e); this.mjh.push({ e, x: q(), f: q(), v: 0.05 + q() * 0.06, z: q() * TAU }); }
    },
    prije(t, dt, A) {
      // mjehurići; dok je amfora otvorena, ne prelaze preko imena
      for (const m of this.mjh) { const f = (m.f + t * m.v) % 1, x = m.x * A.W + 7 * Math.sin(t * 1.1 + m.z + f * 9); set(m.e, { transform: `translate(${F(x)} ${F(A.visina * (1.02 - f * 1.06))})`, opacity: F(meko(f, 0, 0.08) * (1 - meko(f, 0.86, 1)) * (1 - (A.o || 0) * meko(x, 76, 104)) * 80) / 100 }); }
      const n = M.kat.length + 1, kljuc = n + '|' + A.W + '|' + A.H; if (this.kljuc !== kljuc) { this.kljuc = kljuc; this.redovi = this.mjesta(n, A.W, A.H).rd; }
      this.redovi.forEach((y, i) => { if (this.dna[i]) return; const g = el('g', null, this.uDna), z = sjeme(i * 91 + 7); this.dna[i] = { g, y: new Opruga(y, 70), o: new Opruga(0, 40), a: el('path', { fill: 'url(#am-p)' }, g), b: el('path', { fill: 'none', stroke: 'rgba(255,240,196,.5)', 'stroke-width': 1.3 }, g), t: Array.from({ length: 7 }, () => ({ x: z(), h: 20 + z() * 40, f: z() * TAU, e: el('path', { fill: 'none', stroke: boja('#2E7A5C', '#7E9A3E', z()), 'stroke-width': F(3 + z() * 2.6), 'stroke-linecap': 'round' }, g) })) }; });
      this.dna.forEach((d, i) => {
        const ima = i < this.redovi.length; d.o.na(ima ? 1 : 0).korak(dt); if (ima) d.y.na(this.redovi[i]); d.y.korak(dt); const v = F(d.o.x * (1 - meko(A.o, 0.05, 0.6)) * 100) / 100; set(d.g, { opacity: v }); if (v < 0.02) return; const y = d.y.x, T = []; for (let j = 0; j <= 8; j++) T.push([(j / 8) * (A.W + 20) - 10, y - 4 + 4.4 * Math.sin(j * 1.7 + i * 2)]); const s = glatko(T); set(d.a, { d: s + `L${A.W + 10} ${F(y + 40)}L-10 ${F(y + 40)}Z` }); set(d.b, { d: s });
        for (const a of d.t) { const x = a.x * A.W, l = 9 * Math.sin(t * 0.9 + a.f), l2 = 14 * Math.sin(t * 0.9 + a.f - 0.9); set(a.e, { d: `M${F(x)} ${F(y + 2)}C${F(x + l * 0.4)} ${F(y - a.h * 0.35)} ${F(x - 7 + l)} ${F(y - a.h * 0.6)} ${F(x + l2)} ${F(y - a.h)}` }); }
      });
    },
    otvoreno(n, W, H) { const rh = ogr((H - 40) / Math.max(n, 4), 58, 92); return { x: 6, y: 6, w: W - 12, h: Math.max(H - 14, 22 + n * rh + 20), rh, prvi: 22 }; },
    novo(u, k) {
      const t = OBLICI[k.rbr % OBLICI.length], tama = el('rect', { fill: '#04151F', opacity: 0 }, u), ribeIza = el('g', null, u), am = el('g', null, u), sj = el('ellipse', { fill: 'rgba(2,12,18,.5)' }, am), ru = el('path', { fill: 'none', stroke: '#8A4128', 'stroke-width': 8, 'stroke-linecap': 'round' }, am), ru2 = el('path', { fill: 'none', stroke: '#D08158', 'stroke-width': 3, 'stroke-linecap': 'round' }, am), tij = el('path', { fill: 'url(#am-g)', stroke: '#2E0F09', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, am), cr = el('path', { fill: 'none', stroke: '#2A0F0A', 'stroke-width': 2.2 }, am), poj = el('path', { fill: '#F2DDB4', stroke: '#2A0F0A', 'stroke-width': 1.4 }, am), sar = el('path', { fill: 'none', stroke: '#2A0F0A', 'stroke-width': 1.7, 'stroke-linejoin': 'round' }, am), us = el('ellipse', { fill: '#1C0906', stroke: '#D08158', 'stroke-width': 1.6 }, am), alg = el('path', { fill: 'none', stroke: 'rgba(120,170,96,.75)', 'stroke-width': 2, 'stroke-linecap': 'round' }, am), im = new Natpis(am, PISMA.naslov, { fill: '#2A0F0A' }), ribe = el('g', null, u);
      const pij = Array.from({ length: 9 }, () => el('circle', { fill: 'rgba(214,196,150,.7)', opacity: 0 }, u)), kut = ((k.sj % 7) - 3) * 1.5;
      return {
        lije: 0.25,
        dodano(kv, odmah) { const u = k.vina.filter((x) => x !== kv && !x.brise); kv.staza = u.filter((x) => x.staza).length * 2 < u.length ? 1 : 0; /* gornja ili donja staza ostaje ista dok je riba tu */ const z = sjeme(izSlova(kv.v.id) + k.sj), r = riba(ribe, kv.v.boja); kv.gl = r.g; kv.rep = r.rep; kv.f = z() * TAU; kv.br = 0.42 + z() * 0.26; kv.vi = z(); kv.sj2 = z() * TAU; kv.isp = true; kv.sja = el('ellipse', { rx: 36, ry: 22, fill: 'rgba(255,248,206,.24)', opacity: 0 }); r.g.insertBefore(kv.sja, r.g.firstChild); kv.izl = new Opruga(odmah ? 1 : 0, 5); },
        maknuto(kv) { kv.gl.remove(); },
        crtaj(G) {
          const o = G.o, p = G.p, pad = 1 - meko(p, 0, 0.7), w = G.sw * 0.7, h = G.sh - 14, cx = G.sx + G.sw / 2, y = G.sy + 12 - pad * 170, op = F(meko(p, 0, 0.25) * 100) / 100;
          const Q = G.ot, ispod = (G.H - 38 - (Q.y + Q.prvi + G.n * Q.rh)) / h, pored = (G.W - 250) / (w * 1.12), ve = this.ve || (this.ve = new Opruga(1, 60)); ve.na(ogr(Math.max(ispod, pored), 0.3, Math.min(1.7, (G.W * 0.5) / (w * 1.12)))).korak(KORAK); // velika amfora stane ispod ili pored imena, nikad preko njih
          const mj = mix(1, ve.x, o), ax = mix(cx, G.W - 10 - w * 0.56 * mj, o), ay = mix(y + h, G.ot.vrh + G.H - 26, o); set(am, { opacity: F(mix(1, 0.42 * meko(ve.x, 0.4, 0.6), meko(o, 0, 0.7)) * op * 100) / 100, transform: `translate(${F(ax)} ${F(ay)}) scale(${Math.round(mj * 1000) / 1000}) rotate(${F(kut * (1 - o) + pad * 16 * Math.sin(p * 9) + Math.sin(G.t * 0.5 + k.sj) * 0.7)}) translate(${F(-cx)} ${F(-y - h)})` });
          set(sj, { cx: F(cx), cy: F(G.sy + G.sh - 1), rx: F(w * 0.42 * (1 - pad * 0.6)), ry: 6 });
          if (!isto(this.m || (this.m = {}), cx, y, w, h, G.z)) {
            const R = (v) => profil(t, v) * w; set(tij, { d: obris(t, cx, y, w, h, 1), stroke: G.z > 0.02 ? boja('#2E0F09', '#FFD9A0', G.z) : '#2E0F09', 'stroke-width': F(1.6 + G.z * 1.8) });
            const a = R(0.07), b = R(0.37), ux = w * 0.5; const uh = (s) => `M${F(cx + s * a)} ${F(y + h * 0.07)}C${F(cx + s * ux * 0.98)} ${F(y + h * 0.02)} ${F(cx + s * ux * 1.12)} ${F(y + h * 0.2)} ${F(cx + s * b * 0.96)} ${F(y + h * 0.34)}`; set(ru, { d: uh(-1) + uh(1) }); set(ru2, { d: uh(-1) + uh(1) });
            const luk = (v, s = 1) => { const r = R(v); return [cx - r, y + v * h, r * 2, 5.5 * s]; }, cu = (v) => { const [x0, y0, d, l] = luk(v); return `M${F(x0)} ${F(y0)}q${F(d / 2)} ${F(l * 2)} ${F(d)} 0`; }; set(cr, { d: cu(0.27) + cu(0.3) + cu(0.68) + cu(0.71) + cu(0.86) });
            const [x0, y0, d0, l0] = luk(0.39), [x1, y1, d1] = luk(0.585); set(poj, { d: `M${F(x0)} ${F(y0)}q${F(d0 / 2)} ${F(l0 * 2)} ${F(d0)} 0L${F(x1 + d1)} ${F(y1)}q${F(-d1 / 2)} ${F(l0 * 2)} ${F(-d1)} 0Z` });
            let m = ''; const n = 9; for (const v of [0.635]) { const r = R(v) * 0.94; for (let i = 0; i < n; i++) { const xa = cx - r + (i * 2 * r) / n, z = 5.5 * 2 * (1 - ((i + 0.5) / n - 0.5) ** 2 * 4) * 0.5, s = (2 * r) / n; m += `M${F(xa)} ${F(y + v * h + z + 5)}v-8h${F(s * 0.7)}v5h${F(-s * 0.36)}`; } } set(sar, { d: m });
            const r0 = R(0); set(us, { cx: F(cx), cy: F(y + 1), rx: F(r0), ry: F(r0 * 0.24) }); set(alg, { d: `M${F(cx - R(0.8) * 0.9)} ${F(y + h * 0.86)}q-3 -9 2 -15M${F(cx - R(0.8) * 0.5)} ${F(y + h * 0.9)}q4 -8 0 -13M${F(cx + R(0.8) * 0.7)} ${F(y + h * 0.9)}q-3 -8 2 -12` });
            }
          im.vis = h * 0.195 - 1; im.na(G.ime || (G.pise ? '…' : 'Nova'), cx, y + h * 0.4875 + 5.5, w * 0.84, 19, 13, 2, { opacity: F((1 - meko(o, 0.05, 0.5)) * 100) / 100 });
          pij.forEach((e, i) => { const z = ogr((p - 0.55) / 0.43); set(e, k.svjezi && p < 0.99 && z > 0 ? { cx: F(cx + (i - 4) * w * 0.17 * (0.5 + z)), cy: F(G.sy + G.sh - 2 - Math.sin(Math.PI * z) * (8 + ((i * 5) % 11))), r: F(3 + z * 7), opacity: F((1 - z) * 55) / 100 } : { opacity: 0 }); });
          set(tama, { x: -40, y: F(G.ot.vrh - 40), width: F(G.W + 80), height: F(Math.max(G.H, G.h) + 90), opacity: F(o * 0.42 * 100) / 100 });
          const n = Math.max(1, G.n), sm = ogr(1.02 - n * 0.03, 0.62, 0.98), rh = G.rh || 60;
          const vr = this.vr || (this.vr = new Opruga(sm, 60)); vr.na(sm).korak(KORAK);
          k.vina.forEach((kv) => {
            const iz = kv.izl.na(1).korak(G.dt || 1 / 60) || true, e = ogr(kv.izl.x); void iz; const f = kv.f + G.t * kv.br, a = Math.cos(f), s = Math.sin(f), RX = G.sw * 0.4, x0 = cx + a * RX, y0 = G.sy + G.sh * (kv.staza ? 0.76 + 0.1 * kv.vi : 0.17 + 0.13 * kv.vi) + s * 5 + 3 * Math.sin(G.t * 1.7 + kv.sj2), naprijed = s > 0; // naprijed = pliva ispred amfore
            const isp = o > 0.5 || naprijed; if (isp !== kv.isp) { kv.isp = isp; (isp ? ribe : ribeIza).appendChild(kv.gl); } // red se mijenja samo kad je riba izvan amfore
            const okr = Math.cos(f + Math.PI / 2), sm0 = Math.abs(okr) < 0.16 ? (okr < 0 ? -0.16 : 0.16) : okr, ry = G.y + G.prvi + (kv.i.x + 0.5) * rh, vv = Math.sin(kv.i.x * 1.7 + 0.8), X = mix(mix(cx, x0, meko(e, 0.1, 1)), G.x + 56 + vv * 12 + 3 * Math.sin(G.t * 0.9 + kv.sj2), o), Y = mix(mix(G.sy + 2 - 24 * Math.sin(Math.PI * ogr(e * 1.6)), y0, meko(e, 0.3, 1)), ry + 3 * Math.sin(G.t * 1.2 + kv.sj2), o), sx = mix(sm0 > 0 ? Math.max(0.3, sm0) : Math.min(-0.3, sm0), 1, meko(o, 0.2, 0.7)), pp = ogr(kv.p.x), sv = mix(vr.x * (0.93 + 0.07 * s), Math.min(1.24, rh / 50), o) * (0.4 + 0.6 * pp); kv.xy = [X, Y, sv];
            set(kv.gl, { transform: `translate(${F(X)} ${F(Y)}) rotate(${F(3 * Math.sin(G.t * 1.7 + kv.sj2))}) scale(${Math.round(sv * sx * 100) / 100} ${Math.round(sv * 100) / 100})`, opacity: F(op * pp * 100) / 100 }); set(kv.rep, { transform: `translate(-15 0) scale(${F((0.82 + 0.2 * Math.sin(G.t * 7 + kv.sj2)) * 100) / 100} 1) translate(15 0)` }); set(kv.sja, { opacity: F(kv.z.x * 100) / 100 });
          });
        },
        red(kv, G) { const x = G.x + 112, y = G.y + G.prvi + (kv.i.x + 0.5) * G.rh; return { x, y, w: G.x + G.w - 18 - x, dodir: { x: G.x + 6, y: y - G.rh / 2, w: G.w - 12, h: G.rh } }; },
        ulaz(G, v, n) { return G.o > 0.5 ? { x: G.x + 56, y: G.y + G.prvi + (n + 0.8) * G.rh, s: 0.4 } : { x: G.sx + G.sw / 2, y: G.sy + 34, s: 0.3, kut: 180 }; },
        gdje: (kv) => ({ x: kv.xy[0], y: kv.xy[1] + 14, s: 0.34 }),
      };
    },
    plus(u) {
      const d = el('path', { fill: 'rgba(240,194,123,.06)', stroke: '#F0C27B', 'stroke-width': 1.8, 'stroke-dasharray': '6 6', 'stroke-linecap': 'round' }, u), r = el('path', { fill: 'none', stroke: '#F0C27B', 'stroke-width': 1.8, 'stroke-dasharray': '5 6', 'stroke-linecap': 'round' }, u), z = znakPlus(u), n = new Natpis(u, PISMA.naslov, { fill: '#F0C27B', stroke: '#07202C', 'stroke-width': 4, 'stroke-linejoin': 'round', 'paint-order': 'stroke' }), t = OBLICI[1];
      return { crtaj(G) { const w = G.w * 0.7, h = G.h - 14, cx = G.x + G.w / 2, y = G.y + 12, a = profil(t, 0.07) * w, b = profil(t, 0.35) * w; set(d, { d: obris(t, cx, y, w, h, 1), 'stroke-width': F(1.8 + G.z * 1.6), 'fill-opacity': F((1 + 3 * G.z) * 10) / 10 }); const uh = (s) => `M${F(cx + s * a)} ${F(y + h * 0.07)}C${F(cx + s * w * 0.49)} ${F(y + h * 0.02)} ${F(cx + s * w * 0.56)} ${F(y + h * 0.2)} ${F(cx + s * b)} ${F(y + h * 0.34)}`; set(r, { d: uh(-1) + uh(1) }); z(cx, y + h * 0.39, Math.min(12, h * 0.072) + G.z * 2); n.na('Nova', cx, y + h * 0.64, w * 0.8, 19, 14, 1); } };
    },
  });
}
