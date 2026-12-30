'use strict';
// 5 Krtičin podrum: presjek zemlje ispod vinograda. Potkategorija je komora, vina su boce u njoj; novu iskopa krtica, a boca se dokotrlja tunelom.
{
  const TLO = 58, N = 24, OB = '#93643F', MR = '#170B08';
  const rov = (W, y) => W / 2 + (W < 560 ? 1 : 1) * (9 * Math.sin(y / 47) + 5 * Math.sin(y / 23 + 1));
  const vrata = (r, W) => { const cx = r.x + r.w / 2, sred = Math.abs(cx - W / 2) < r.w * 0.4; if (sred) return { x: cx + 4, y: r.y + 10, s: 0 }; const s = cx < W / 2 ? 1 : -1; return { x: cx + s * (r.w / 2 - 8), y: r.y + r.h * 0.66, s }; };
  /** Točke tunela od površine do komore. */
  const put = (r, W, unutra = 10) => { const v = vrata(r, W), t = []; if (!v.s) { for (let y = TLO - 8; y < v.y - 24; y += 22) t.push([rov(W, y), y]); t.push([v.x, v.y + unutra]); return t; } const y1 = v.y - 24; for (let y = TLO - 8; y < y1; y += 22) t.push([rov(W, y), y]); t.push([rov(W, y1), y1]); t.push([mix(rov(W, y1), v.x, 0.42), v.y - 4]); t.push([v.x - v.s * unutra, v.y]); return t; };
  const duz = (t) => { const L = [0]; for (let i = 1; i < t.length; i++) L.push(L[i - 1] + Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1])); return (s) => { const c = s * L[L.length - 1]; let i = 1; while (i < L.length - 1 && L[i] < c) i++; const k = ogr((c - L[i - 1]) / (L[i] - L[i - 1] || 1)); return [mix(t[i - 1][0], t[i][0], k), mix(t[i - 1][1], t[i][1], k), c]; }; };
  const obris = (x, y, w, h, sj, o, r, pod) => { const q = sjeme(sj), t = []; for (let i = 0; i < N; i++) { const a = (i / N) * TAU - Math.PI / 2, c = Math.cos(a), s = Math.sin(a), e = mix(2.7, 6, o), v = 1 / (Math.abs(c) ** e + Math.abs(s) ** e) ** (1 / e), z = 1 + (q() - 0.5) * mix(0.11, 0.024, o); const yy = y + h / 2 + s * v * z * (h / 2) * r; t.push([x + w / 2 + c * v * z * (w / 2) * r, Math.min(yy, pod + (q() - 0.5) * 3)]); } return t; };
  SCENE.push({
    id: 5, ime: 'Krtičin podrum', opis: 'Potkategorija je komora. Novu iskopa krtica, a boca se dokotrlja tunelom.',
    svijet(c, W, H, q) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#4A2C1B'); g.addColorStop(0.35, '#3A2016'); g.addColorStop(0.7, '#2A1712'); g.addColorStop(1, '#190D0B'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 5; i++) { const y = H * (0.18 + i * 0.18); c.fillStyle = i % 2 ? 'rgba(120,76,46,.13)' : 'rgba(0,0,0,.13)'; c.beginPath(); c.moveTo(0, y + 40); for (let x = 0; x <= W; x += 10) c.lineTo(x, y + 9 * Math.sin(x / 61 + i * 2) + 4 * Math.sin(x / 23 + i)); for (let x = W; x >= 0; x -= 10) c.lineTo(x, y + 34 + 8 * Math.sin(x / 48 + i)); c.fill(); }
      for (let i = 0; i < 900; i++) { c.fillStyle = q() < 0.55 ? `rgba(0,0,0,${0.08 + q() * 0.2})` : `rgba(205,150,104,${0.05 + q() * 0.13})`; c.beginPath(); c.ellipse(q() * W, q() * H, 0.6 + q() * 2, 0.5 + q() * 1.2, q() * 3, 0, TAU); c.fill(); }
      for (let i = 0; i < 24; i++) { const x = q() * W, y = 40 + q() * (H - 40), r = 4 + q() * 12, p = new Path2D(glatko(mrlja(x, y, r * 1.2, r * 0.8, 8, i + 40, 0.2), true)); c.fillStyle = boja('#6E5A4C', '#4B3A31', q()); c.fill(p); c.strokeStyle = 'rgba(255,225,190,.16)'; c.lineWidth = 1; c.stroke(p); }
      c.strokeStyle = 'rgba(214,190,160,.32)'; c.lineWidth = 1.7; [[0.09, 0.84, 13], [0.93, 0.4, 11]].forEach(([a, b, R]) => { c.beginPath(); for (let i = 0; i < 90; i++) { const r = (i / 90) * R, t = i * 0.21; c.lineTo(W * a + Math.cos(t) * r, H * b + Math.sin(t) * r); } c.stroke(); });
    },
    def(d) { d.innerHTML = '<radialGradient id="kr-d" cx=".74" cy=".2" r="1"><stop offset="0" stop-color="#7A4A26"/><stop offset=".34" stop-color="#40241A"/><stop offset="1" stop-color="#150A08"/></radialGradient><radialGradient id="kr-v"><stop offset=".3" stop-color="#170B08" stop-opacity=".95"/><stop offset="1" stop-color="#170B08" stop-opacity="0"/></radialGradient><linearGradient id="kr-n" x2="0" y2="1"><stop offset="0" stop-color="#161026"/><stop offset=".6" stop-color="#5A2E3C"/><stop offset="1" stop-color="#B0603E"/></linearGradient><radialGradient id="kr-s"><stop offset="0" stop-color="#FFD48A" stop-opacity=".75"/><stop offset=".35" stop-color="#FFB054" stop-opacity=".25"/><stop offset="1" stop-color="#FF9A3A" stop-opacity="0"/></radialGradient>'; },
    mjesta(n, W, H) { const r = polica(n, W, H, { min: 130, max: 224, dno: 6, vrh: TLO + 8, rub: 6 }), st = W < 560 ? 2 : W < 800 ? 3 : 4; if (st === 2) r.m.forEach((m, i) => { const des = i % 2; if (i === n - 1 && n % 2) return; m.w = W / 2 - 30; m.x = des ? W / 2 + 22 : 8; m.y += des ? 9 : -2; }); return r; },
    iza(iza) { this.po = el('g', null, iza); this.t1 = el('path', { fill: 'none', stroke: OB, 'stroke-width': 25, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, iza); this.t2 = el('path', { fill: 'none', stroke: MR, 'stroke-width': 20, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, iza); this.cr = el('path', { fill: 'none', stroke: '#F0C27B', 'stroke-width': 1.6, 'stroke-dasharray': '5 6', 'stroke-linecap': 'round' }, iza); this.humak = el('g', null, iza); this.sir = 0; },
    prije(t, dt, A) {
      const W = A.W; if (this.sir !== W) { // površina: nebo, trava i redovi loze
        this.sir = W; this.po.textContent = ''; this.humak.textContent = ''; const q = sjeme(9), tr = []; for (let x = -10; x <= W + 10; x += 14) tr.push([x, TLO - 8 + 3 * Math.sin(x / 40) + (q() - 0.5) * 3]); el('rect', { x: -10, y: -60, width: W + 20, height: TLO + 60, fill: 'url(#kr-n)' }, this.po);
        for (let i = 0; i < 26; i++) el('circle', { cx: F(q() * W), cy: F(q() * 30), r: F(0.5 + q() * 0.7), fill: '#FFF1DC', opacity: F(0.3 + q() * 0.5) }, this.po);
        let l = '', s = ''; for (let x = 12; x < W; x += 30) { if (Math.abs(x - W / 2) < 26) continue; const y = TLO - 8 + 3 * Math.sin(x / 40); s += `M${x} ${F(y)}V${F(y - 27)}`; l += `M${x - 13} ${F(y - 22)}q6 -7 12 -2q7 -8 13 0q3 7 -3 9q-9 4 -13 -1q-7 3 -9 -6Z`; for (let i = 0; i < 3; i++) el('circle', { cx: F(x - 7 + i * 5), cy: F(y - 11 + (i % 2) * 3), r: 1.7, fill: '#8E2A48' }, this.po); } el('path', { d: s, stroke: '#2A1712', 'stroke-width': 2.4 }, this.po); el('path', { d: l, fill: '#3F5A2C' }, this.po);
        el('path', { d: glatko(tr) + `L${W + 10} ${TLO + 6}L-10 ${TLO + 6}Z`, fill: '#4A2C1B' }, this.po); let b = ''; for (let x = 0; x < W; x += 4) b += `M${x} ${F(TLO - 6 + 3 * Math.sin(x / 40))}l${F((q() - 0.5) * 5)} ${F(-4 - q() * 6)}`; el('path', { d: b, stroke: '#6E8A3C', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, this.po);
        el('path', { d: `M${W / 2 - 34} ${TLO - 4}Q${W / 2 - 18} ${TLO - 24} ${W / 2 - 9} ${TLO - 17}Q${W / 2} ${TLO - 13} ${W / 2 + 10} ${TLO - 18}Q${W / 2 + 22} ${TLO - 23} ${W / 2 + 36} ${TLO - 4}Z`, fill: '#5A3823', stroke: '#2A1610', 'stroke-width': 1 }, this.humak); el('ellipse', { cx: W / 2, cy: TLO - 14, rx: 10.5, ry: 4.4, fill: MR }, this.humak);
        let kor = ''; for (let i = 0; i < 9; i++) { const x = (i + 0.5) * (W / 9) + (q() - 0.5) * 20; kor += `M${F(x)} ${TLO - 2}q${F((q() - 0.5) * 14)} ${F(12 + q() * 12)} ${F((q() - 0.5) * 18)} ${F(24 + q() * 26)}`; } el('path', { d: kor, fill: 'none', stroke: 'rgba(196,150,108,.42)', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, this.po);
      }
      let d = ''; for (const k of A.kat) { const s = k.sl, r = { x: s.x.x, y: s.y.x, w: s.w.x, h: s.h.x }, p = ogr(k.p.x * 1.6), f = put(r, W); if (p < 0.999) { const z = duz(f); d += glatko(Array.from({ length: 12 }, (_, i) => z((i / 11) * p).slice(0, 2))); } else d += glatko(f); }
      set(this.t1, { d: d || 'M0 -99' }); set(this.t2, { d: d || 'M0 -99' }); const s = A.plus.sl; set(this.cr, { d: glatko(put({ x: s.x.x, y: s.y.x, w: s.w.x, h: s.h.x }, W, -4).slice(-4)) });
      const v = F((1 - meko(A.o, 0.05, 0.55)) * 100) / 100; for (const e of [this.t1, this.t2, this.cr, this.po, this.humak]) set(e, { opacity: v });
    },
    otvoreno(n, W, H) { const rh = ogr((H - 92) / Math.max(n, 4), 58, 88), h = 40 + n * rh + 30; return { x: 8, y: Math.max(8, (H - h) * 0.3), w: W - 16, h, rh, prvi: 40 }; },
    novo(u, k) {
      const rub = el('path', { fill: 'none', stroke: '#1C0E09', 'stroke-width': 9 }, u), ko = el('path', { fill: 'url(#kr-d)', stroke: OB, 'stroke-width': 3.4, 'stroke-linejoin': 'round' }, u), vs = el('ellipse', { rx: 34, ry: 21, fill: 'url(#kr-v)' }, u), vr = el('path', { stroke: MR, 'stroke-width': 19.5, 'stroke-linecap': 'round', fill: 'none' }, u), kori = el('path', { fill: 'none', stroke: '#A97A52', 'stroke-width': 1.7, 'stroke-linecap': 'round' }, u), pol = el('path', { fill: '#5A3823', stroke: '#93643F', 'stroke-width': 1.4 }, u), bo = el('g', null, u);
      const sv = el('g', null, u); el('circle', { r: 62, fill: 'url(#kr-s)' }, sv); el('path', { d: 'M0 -26V-9', stroke: '#C9A06A', 'stroke-width': 1.4 }, sv); el('path', { d: 'M-5 -9H5L7 7H-7Z', fill: '#FFE2A0', stroke: '#6B4A22', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, sv); el('path', { d: 'M-6.5 -9.5H6.5M-8 7.5H8M0 -8V6', stroke: '#6B4A22', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, sv);
      const pl = plocica(u, { papir: '#A06E45', rub: '#3A2012', slova: '#FFF4E2', uze: '#C9A06A', pismo: PISMA.naslov, vel: 17 }), q = sjeme(k.sj + 2), mrv = Array.from({ length: 12 }, (_, i) => { const e = el('path', { d: glatko(mrlja(0, 0, 2 + q() * 4, 2 + q() * 3, 6, i + 3, 0.3), true), fill: boja('#7A5236', '#4A2C1B', q()), opacity: 0 }, u); e.q = [(q() - 0.5) * 170, -30 - q() * 90, q() * 500]; return e; }), kr = Array.from({ length: 5 }, () => [0.16 + q() * 0.68, 8 + q() * 13, (q() - 0.5) * 12]), m = {};
      return {
        dodano(kv) { kv.gl = el('g', null, bo); kv.sja = el('ellipse', { cy: -46, rx: 34, ry: 58, fill: 'url(#kr-s)', opacity: 0 }, kv.gl); boca(kv.gl, kv.v); },
        maknuto(kv) { kv.gl.remove(); },
        crtaj(G) {
          const o = G.o, p = G.p, r = meko(p, 0.32, 0.95), x = G.x + 6, y = G.y + 6, w = G.w - 12, h = G.h - 12, pod = y + h - mix(12, 6, o), rh = G.rh || 60;
          if (!isto(m, x, y, w, h, r, o, G.z)) { const t = obris(x, y, w, h, k.sj, o, r, pod), d = glatko(t, true); set(rub, { d }); set(ko, { d, stroke: G.z > 0.02 ? boja(OB, '#FFD08A', G.z) : OB }); set(kori, { d: kr.map(([a, l, z]) => `M${F(x + w * a)} ${F(y + 4 + h * 0.5 * (1 - o) * Math.pow(Math.abs(a - 0.5) * 2, 3))}q${F(z)} ${F(l * 0.5)} ${F(z * 0.4)} ${F(l)}`).join(''), opacity: F(r * 100) / 100 }); }
          const sl = { x: G.sx, y: G.sy, w: G.sw, h: G.sh }, v = vrata(sl, G.W); const vo = F((1 - meko(o, 0, 0.3)) * meko(p, 0.4, 0.8) * 100) / 100; set(vr, { d: v.s ? `M${F(v.x - v.s * 1)} ${F(v.y)}L${F(v.x + v.s * 9)} ${F(v.y - 1.5)}` : `M${F(v.x)} ${F(v.y + 1)}L${F(v.x)} ${F(v.y - 11)}`, opacity: vo }); set(vs, { cx: F(v.x - v.s * 8), cy: F(v.s ? v.y : v.y + 9), opacity: vo });
          mrv.forEach((e, i) => { const [dx, vy, z] = e.q, t = ogr((p - 0.2 - i * 0.02) / 0.6); set(e, p < 0.98 && k.svjezi ? { transform: `translate(${F(x + w / 2 + dx * t)} ${F(y + h * 0.6 + vy * t + 210 * t * t)}) rotate(${F(z * t)})`, opacity: F(meko(t, 0.02, 0.1) * (1 - meko(t, 0.65, 1)) * 100) / 100 } : { opacity: 0 }); });
          const n = Math.max(1, G.n), s0 = Math.min(0.56, (h - 48) / 104), kor = Math.min(30 * s0 + 5, (w - 46) / n), so = Math.min(0.62, (rh - 13) / 100); let po = '';
          k.vina.forEach((kv, i) => {
            const kx = kv.kx || (kv.kx = new Opruga((i - (n - 1) / 2) * kor, 70)); kx.na((i - (n - 1) / 2) * kor).korak(1 / 60); const ry = G.y + G.prvi + (kv.i.x + 1) * rh - 5, X = mix(x + w / 2 + kx.x, x + 34, o), Y = mix(pod + 1, ry, o), pp = ogr(kv.p.x), s = mix(s0, so, o); kv.xy = [X, Y, s];
            set(kv.gl, { transform: `translate(${F(X)} ${F(Y)}) scale(${Math.round(s * (0.6 + 0.4 * pp) * 1000) / 1000})`, opacity: F(pp * 100) / 100 }); set(kv.sja, { opacity: F(kv.z.x * 100) / 100 });
            const a = x + 13, b = mix(x + 14, x + w - 13, meko(pp)); if (pp > 0.02) po += `M${F(a)} ${F(ry)}Q${F(mix(a, b, 0.3))} ${F(ry - 1.6)} ${F(mix(a, b, 0.55))} ${F(ry + 0.6)}T${F(b)} ${F(ry - 0.6)}Q${F(mix(a, b, 0.8))} ${F(ry + 5.6)} ${F(mix(a, b, 0.5))} ${F(ry + 4.4)}T${F(a)} ${F(ry)}Z`;
          });
          set(pol, { d: po || 'M0 -99', opacity: F(meko(o, 0.55, 1) * 100) / 100 });
          set(sv, { transform: `translate(${F(x + w * mix(0.82, 0.9, o))} ${F(y + mix(40, 36, o))}) rotate(${F(Math.sin(G.t * 0.9 + k.sj) * 4)})`, opacity: F(meko(p, 0.75, 1) * 100) / 100 });
          const cx = x + w * 0.42; pl.na(G, cx, y + 29, w * 0.7, [cx - 24, y + 9], [cx + 22, y + 8], (1 - meko(o, 0.05, 0.4)) * meko(p, 0.75, 1));
        },
        red(kv, G) { const x = G.x + 74, y = kv.xy[1] - G.rh / 2 + 6; return { x, y, w: G.x + G.w - 24 - x, dodir: { x: G.x + 12, y: kv.xy[1] - G.rh + 5, w: G.w - 24, h: G.rh } }; },
        ulaz(G, v, n) {
          const w = G.w - 12, h = G.h - 12, s0 = Math.min(0.56, (h - 48) / 104), kor = Math.min(30 * s0 + 5, (w - 46) / (n + 1)); if (G.o > 0.5) return { x: G.x + 40, y: G.y + G.prvi + (n + 1) * G.rh - 5, s: Math.min(0.62, (G.rh - 13) / 100) };
          const kr = { x: G.x + G.w / 2 + (n / 2) * kor, y: G.y + G.h - 17, s: s0 }, sl = { x: G.sx, y: G.sy, w: G.sw, h: G.sh }; if (!G.p || G.p < 0.9) return kr;
          // do rupe kroz zrak, kotrlja se tunelom (na zavoju u svoju stranu) i na kraju iskoči i uspravi se
          const t = put(sl, G.W, 26), z = duz(t), D = z(1)[2], st = kr.x < t[0][0] ? -1 : 1, N = Math.max(1, Math.round((D * 2.2 + (st > 0 ? 270 : -90)) / 360)), f = (360 * N + (st > 0 ? -270 : 90)) / D;
          const sred = (x, y, k, s) => [x + Math.sin((k * Math.PI) / 180) * 50 * s, y - Math.cos((k * Math.PI) / 180) * 50 * s], iz = (c, k, s) => ({ x: c[0] - Math.sin((k * Math.PI) / 180) * 50 * s, y: c[1] + Math.cos((k * Math.PI) / 180) * 50 * s, kut: k, s });
          return { ...kr, traje: 1.7, put(q, od, r) {
            const na = (m) => [r.left + m[0], r.top + m[1]];
            if (q < 0.3) { const e = meko(q / 0.3), a = sred(od.x, od.y, od.kut, od.s), b = na(t[0]); return iz([mix(a[0], b[0], e), mix(a[1], b[1], e) - Math.sin(Math.PI * e) * 24], mix(od.kut, 180, e), mix(od.s, 0.3, e)); }
            if (q < 0.76) { const e = (q - 0.3) / 0.46, m = z(mix(e, meko(e), 0.4)); return iz(na(m), 180 + st * m[2] * f, 0.3); }
            const e = meko((q - 0.76) / 0.24), a = na(z(1)), b = na(sred(kr.x, kr.y, 0, kr.s)); return iz([mix(a[0], b[0], e), mix(a[1], b[1], e) - Math.sin(Math.PI * e) * 20], 180 + st * D * f + st * 90 * e, mix(0.3, kr.s, e));
          } };
        },
        gdje: (kv) => ({ x: kv.xy[0], y: kv.xy[1], s: kv.xy[2] }),
      };
    },
    plus(u) {
      const d = el('path', { fill: 'rgba(240,194,123,.05)', stroke: '#F0C27B', 'stroke-width': 1.7, 'stroke-dasharray': '6 6', 'stroke-linecap': 'round' }, u), g = el('g', null, u);
      // krtica: tijelo, šape, njuška, naočale, kaciga sa svjetiljkom, lopata
      el('circle', { cx: 0, cy: -47, r: 46, fill: 'url(#kr-s)' }, g); const lop = el('g', null, g); el('path', { d: 'M0 0V-44', stroke: '#B98A56', 'stroke-width': 3.4, 'stroke-linecap': 'round' }, lop); el('path', { d: 'M-6 -58Q0 -63 6 -58L5 -44H-5Z', fill: '#A9B0B8', stroke: '#4C525A', 'stroke-width': 1.2 }, lop);
      el('path', { d: 'M-22 2C-25 -18 -17 -38 0 -38C17 -38 25 -18 22 2Q0 7 -22 2Z', fill: '#54454C', stroke: '#241A1E', 'stroke-width': 1.4 }, g); el('path', { d: 'M-12 2C-13 -8 -8 -14 0 -14C8 -14 13 -8 12 2Q0 5 -12 2Z', fill: '#7C6A70' }, g);
      el('path', { d: 'M-8 -20Q0 -28 8 -20Q6 -13 0 -13Q-6 -13 -8 -20Z', fill: '#7C6A70' }, g); el('ellipse', { cx: 0, cy: -19.6, rx: 4, ry: 3, fill: '#F2A0A0' }, g); el('path', { d: 'M-3 -14.6Q0 -12.4 3 -14.6', fill: 'none', stroke: '#241A1E', 'stroke-width': 1.2, 'stroke-linecap': 'round' }, g);
      for (const s of [-1, 1]) { el('circle', { cx: 8 * s, cy: -27, r: 5.2, fill: 'rgba(255,255,255,.85)', stroke: '#241A1E', 'stroke-width': 1.5 }, g); el('circle', { cx: 7.4 * s, cy: -26.6, r: 1.7, fill: '#1A1012' }, g); el('path', { d: `M${15 * s} -7q${7 * s} -4 ${10 * s} 2q${-2 * s} 7 ${-10 * s} 5Z`, fill: '#F2A9A0', stroke: '#8A4A48', 'stroke-width': 1.1, 'stroke-linejoin': 'round' }, g); }
      el('path', { d: 'M-2.6 -27H2.6', stroke: '#241A1E', 'stroke-width': 1.5 }, g); el('path', { d: 'M-17 -32Q-16 -50 0 -50Q16 -50 17 -32Q0 -38 -17 -32Z', fill: '#E5B13C', stroke: '#6B4A12', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, g); el('circle', { cx: 0, cy: -44, r: 5, fill: '#FFF6D2', stroke: '#6B4A12', 'stroke-width': 1.4 }, g);
      const z = znakPlus(u), n = new Natpis(u, PISMA.naslov, { fill: '#F0C27B' });
      return { crtaj(G) { const x = G.x + 6, y = G.y + 6, w = G.w - 12, h = G.h - 12, cx = x + w / 2, pod = y + h - 12; set(d, { d: glatko(obris(x, y, w, h, 771, 0, 1, pod), true), 'stroke-width': F(1.7 + G.z * 1.6), 'fill-opacity': F((1 + 3 * G.z) * 10) / 10 }); set(g, { transform: `translate(${F(cx - w * 0.2)} ${F(pod - 3)}) scale(${F(Math.min(1.15, h / 118) * (1 + 0.015 * Math.sin(G.t * 2.2)) * 100) / 100})` }); set(lop, { transform: `translate(26 2) rotate(${F(12 + 3 * Math.sin(G.t * 1.3) + 16 * G.z * Math.sin(G.t * 9))})` }); z(cx + w * 0.24, y + h * 0.44, 11 + G.z * 2); n.na('Nova', cx + w * 0.24, y + h * 0.7, w * 0.4, 19, 14, 1); } };
    },
  });
}
