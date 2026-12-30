'use strict';
// 6 Staklenke čepova: potkategorija je staklenka, svako vino čep. Čepovi stvarno padnu unutra i slože se.
{
  // čep u staklenci je 4R × 2R (dva kruga koji se dodiruju); u punijoj staklenci čepovi su sitniji
  const polumjer = (n, w, h) => ogr(Math.sqrt((0.5 * w * (h - 34)) / (8 * Math.max(1, n))), 6.5, 11.5);
  const tegla = (x, y, w, h, v, q, k) => {
    const a = q[0] * k, b = q[1] * k, c = q[2] * k, d = q[3] * k, u = 9 + 4 * k, r = Math.min(30, h * 0.2);
    return `M${F(x + u)} ${F(y + 3)}Q${F(x + u - 5)} ${F(y + v * 0.5)} ${F(x + u)} ${F(y + v)}C${F(x + u - 1)} ${F(y + v + 11)} ${F(x + a)} ${F(y + v + 9)} ${F(x + a)} ${F(y + v + r)}C${F(x + a)} ${F(y + h * 0.5)} ${F(x + b)} ${F(y + h * 0.7)} ${F(x + b)} ${F(y + h - 20)}Q${F(x + b)} ${F(y + h)} ${F(x + 24)} ${F(y + h)}H${F(x + w - 24)}Q${F(x + w - c)} ${F(y + h)} ${F(x + w - c)} ${F(y + h - 20)}C${F(x + w - c)} ${F(y + h * 0.7)} ${F(x + w - d)} ${F(y + h * 0.5)} ${F(x + w - d)} ${F(y + v + r)}C${F(x + w - d)} ${F(y + v + 9)} ${F(x + w - u + 1)} ${F(y + v + 11)} ${F(x + w - u)} ${F(y + v)}Q${F(x + w - u + 5)} ${F(y + v * 0.5)} ${F(x + w - u)} ${F(y + 3)}`;
  };
  /** Jedan korak: padanje, duljina čepa, sudari i stijenke. Ishodište je sredina dna, uvis je minus. */
  function pomak(L, w, h, dt, R) {
    let e = 0; const g = 1500 * dt * dt, P = []; for (const c of L) P.push(c.c1, c.c2);
    for (const p of P) { const vx = (p[0] - p[2]) * 0.986, vy = (p[1] - p[3]) * 0.986; p[2] = p[0]; p[3] = p[1]; p[0] += vx; p[1] += vy + g; }
    for (let k = 0; k < 7; k++) {
      for (const c of L) { const dx = c.c2[0] - c.c1[0], dy = c.c2[1] - c.c1[1], l = Math.hypot(dx, dy) || 0.01, z = ((l - 2 * R) / l) * 0.5; c.c1[0] += dx * z; c.c1[1] += dy * z; c.c2[0] -= dx * z; c.c2[1] -= dy * z; }
      for (let i = 0; i < P.length; i++) for (let j = i + 1 + ((i & 1) ^ 1); j < P.length; j++) { const a = P[i], b = P[j], dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy; if (q < 4 * R * R && q > 0.0001) { const l = Math.sqrt(q), z = ((2 * R - l) / l) * 0.5; a[0] -= dx * z; a[1] -= dy * z; b[0] += dx * z; b[1] += dy * z; const vx = (b[0] - b[2] - a[0] + a[2]) * 0.09, vy = (b[1] - b[3] - a[1] + a[3]) * 0.09; a[2] -= vx; a[3] -= vy; b[2] += vx; b[3] += vy; } }
      for (const p of P) { const m = w / 2 - R, K = 18; if (p[1] > -h) { if (p[0] < -m) p[0] = -m; if (p[0] > m) p[0] = m; } if (p[1] > -R) { p[1] = -R; p[2] = mix(p[2], p[0], 0.5); } const kx = Math.abs(p[0]) - (w / 2 - K), ky = p[1] + K; if (kx > 0 && ky > 0) { const l = Math.hypot(kx, ky), o = K - R; if (l > o) { p[0] = Math.sign(p[0]) * (w / 2 - K + (kx / l) * o); p[1] = -K + (ky / l) * o; } } }
    }
    for (const p of P) e = Math.max(e, Math.abs(p[0] - p[2]) + Math.abs(p[1] - p[3])); return e;
  }
  SCENE.push({
    id: 6, ime: 'Staklenke čepova', opis: 'Potkategorija je staklenka, svako vino čep koji padne unutra.',
    svijet(c, W, H, q) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#13241D'); g.addColorStop(0.6, '#1B3328'); g.addColorStop(1, '#0D1713'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const s = 46; c.lineWidth = 1; for (let y = -10, r = 0; y < H + 20; y += s * 0.52, r++) for (let x = r % 2 ? -s / 2 : 0; x < W + s; x += s) { c.fillStyle = q() < 0.5 ? 'rgba(255,255,255,.012)' : 'rgba(0,0,0,.09)'; c.beginPath(); c.moveTo(x, y - s * 0.26); c.lineTo(x + s / 2, y); c.lineTo(x, y + s * 0.26); c.lineTo(x - s / 2, y); c.fill(); c.strokeStyle = 'rgba(214,190,140,.055)'; c.stroke(); }
      const v = c.createRadialGradient(W * 0.5, H * 0.3, 40, W * 0.5, H * 0.42, Math.max(W, H) * 0.7); v.addColorStop(0, 'rgba(255,206,130,.13)'); v.addColorStop(1, 'rgba(4,9,7,.78)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
    },
    def(d) { d.innerHTML = '<linearGradient id="ce-t" x2="0" y2="1"><stop offset="0" stop-color="#F0D3A4"/><stop offset=".3" stop-color="#E2BC85"/><stop offset=".72" stop-color="#C4935A"/><stop offset="1" stop-color="#8F6338"/></linearGradient><linearGradient id="ce-s"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".14" stop-color="#fff" stop-opacity=".05"/><stop offset=".8" stop-color="#06120d" stop-opacity=".04"/><stop offset="1" stop-color="#06120d" stop-opacity=".45"/></linearGradient><linearGradient id="ce-p" x2="0" y2="1"><stop offset="0" stop-color="#8A5C37"/><stop offset=".35" stop-color="#5E3B23"/><stop offset="1" stop-color="#2C1A10"/></linearGradient>'; },
    mjesta: (n, W, H) => polica(n, W, H, { min: 148, max: 244, dno: 16, vrh: 10, rub: 16 }),
    iza(iza) { A.sc.police = []; A.sc.uPolice = iza; A.sc.krenulo = false; A.sc.zadn = null; },
    prije(t, dt, A) { police(A, 'url(#ce-p)'); },
    otvoreno(n, W, H) { const st = W < 340 ? 1 : W < 700 ? 2 : 3, w = W - 20, cw = Math.min(210, (w - 34 - (st - 1) * 12) / st), ch = ogr(cw * 0.4, 52, 70), rd = Math.ceil(n / st), h = Math.max(64 + rd * (ch + 13) + 20, Math.min(H - 26, 64 + 5 * (ch + 13))); return { x: 10, y: 10, w, h, st, cw, ch, rh: ch + 13, prvi: h - 18 - rd * (ch + 13) }; },
    novo(u, k) {
      const q = sjeme(k.sj), z = Array.from({ length: 4 }, () => q() * 6), sj = el('ellipse', { fill: 'rgba(0,0,0,.42)' }, u), st = el('path', { fill: 'rgba(214,240,226,.07)' }, u), ce = el('g', null, u), pr = el('path', { fill: 'url(#ce-s)' }, u), ob = el('path', { fill: 'none', stroke: '#DDEBD9', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }, u), us = el('ellipse', { fill: 'none', stroke: '#DDEBD9', 'stroke-width': 1.7 }, u), od = el('path', { fill: 'none', stroke: 'rgba(255,255,255,.55)', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, u);
      const uze = el('path', { fill: 'none', stroke: '#C9A06A', 'stroke-width': 2.4 }, u), et = el('g', null, u), ep = el('path', { fill: '#F4E8D0', stroke: '#A98352', 'stroke-width': 0.9 }, et), er = el('path', { fill: 'none', stroke: '#A3182B', 'stroke-width': 1, 'stroke-dasharray': '3 2.6' }, et), im = new Natpis(et, PISMA.ruka, { fill: '#33160F' });
      let e = 9, mir = 0, prvi = true, bw = 0, R = 11, ost = 0;
      const stavi = (kv, x, y, vx, vy, a) => { const c = Math.cos(a) * R, s = Math.sin(a) * R; kv.c1 = [x - c, y - s, x - c - vx, y - s - vy]; kv.c2 = [x + c, y + s, x + c - vx * 1.2, y + s - vy]; mir = 0; };
      return {
        lije: 0.42,
        dodano(kv, odmah) {
          const g = el('g', null, ce), w = sjeme(izSlova(kv.v.id)), b = kv.v.boja; kv.gl = g; kv.sja = el('rect', { x: -54, y: -29, width: 108, height: 58, rx: 14, fill: '#FFE9B4', opacity: 0 }, g); el('path', { d: 'M-46 -25H46Q50 -25 50 -20V20Q50 25 46 25H-46Q-50 25 -50 20V-20Q-50 -25 -46 -25Z', fill: 'url(#ce-t)', stroke: '#5E3B20', 'stroke-width': 1.6 }, g);
          let d = ''; for (let i = 0; i < 12; i++) d += `M${F(-45 + w() * 74)} ${F((i % 2 ? -1 : 1) * (16.5 + w() * 5))}q${F(1 + w() * 4)} ${F((w() - 0.5) * 2)} ${F(2 + w() * 6)} 0`; el('path', { d, stroke: 'rgba(92,54,26,.5)', 'stroke-width': 1.7, 'stroke-linecap': 'round', fill: 'none' }, g);
          el('path', { d: `M${F(35 + w() * 3)} -25Q${F(31 + w() * 4)} -12 ${F(36 + w() * 3)} -2Q${F(31 + w() * 4)} 12 ${F(36 + w() * 2)} 25H46Q50 25 50 20V-20Q50 -25 46 -25Z`, fill: b, 'fill-opacity': 0.94 }, g); el('path', { d: 'M-45 -19H34', stroke: 'rgba(255,255,255,.35)', 'stroke-width': 2, 'stroke-linecap': 'round' }, g);
          const i = k.vina.length - 1; stavi(kv, ((i * 37) % 60) - 30, -24 - i * 26, (w() - 0.5) * 0.6, 0, (w() - 0.5) * 2.2); kv.odmah = odmah; kv.nag = (w() - 0.5) * 7;
        },
        stigao(kv) { if (k.G.o > 0.5) return; stavi(kv, -20, -(k.G.sh + 40), 1.1, -3.2, 1.2); kv.p.odmah(1); }, // u otvorenoj staklenci čep naraste na svom mjestu
        maknuto(kv) { kv.gl.remove(); mir = 0; },
        crtaj(G) {
          const o = G.o, p = G.p, ul = (1 - meko(p, 0, 1)) * 90 * (G.sx + G.sw / 2 < G.W / 2 ? -1 : 1), x = G.x + ul, y = G.y, w = G.w, h = G.h, v = mix(18, 24, o), op = F(meko(p, 0, 0.5) * 100) / 100, d = tegla(x, y, w, h, v, z, 1 - o * 0.6);
          set(sj, { cx: F(x + w / 2), cy: F(y + h + 1), rx: F(w * 0.48), ry: F(5 + 2 * o), opacity: F(op * (1 - o) * 100) / 100 }); set(st, { d: d + 'Z', opacity: op }); set(pr, { d: d + 'Z', opacity: op }); set(ob, { d, opacity: op, 'stroke-width': F(1.8 + G.z * 1.6), stroke: G.z > 0.02 ? boja('#DDEBD9', '#FFE9B8', G.z) : '#DDEBD9' }); const uu = 9 + 4 * (1 - o * 0.6); set(us, { cx: F(x + w / 2), cy: F(y + 3), rx: F(w / 2 - uu), ry: F(mix(5, 9, o)), opacity: op }); set(od, { d: `M${F(x + 13)} ${F(y + h * 0.36)}Q${F(x + 9)} ${F(y + h * 0.56)} ${F(x + 13)} ${F(y + h * 0.8)}`, opacity: F(op * 0.8 * 100) / 100 });
          // čepovi: u pregledu slobodno leže, u otvorenoj staklenci se posložе
          const iw = G.sw - 12, L = k.vina.filter((c) => c.c1), rc = polumjer(G.n, iw, G.sh); if (Math.abs(bw - iw) > 0.4) { bw = iw; mir = 0; } if (prvi) R = rc; else if (Math.abs(rc - R) > 0.02) { R += (rc - R) * Math.min(1, KORAK * 5); mir = 0; }
          if (prvi) { prvi = false; for (let i = 0; i < 520; i++) pomak(L, iw, G.sh, 1 / 120, R); mir = 99; } else if (mir < 1 && L.length) { ost = Math.min(ost + KORAK, MIRNO ? 3 : 0.05); while (ost >= 1 / 120) { ost -= 1 / 120; e = pomak(L, iw, G.sh, 1 / 120, R); mir = e < 0.05 ? mir + 1 / 120 : 0; } }
          const Q = G.ot, sir = Q.st || 1;
          k.vina.forEach((kv) => {
            const cx = (kv.c1[0] + kv.c2[0]) / 2, cy = (kv.c1[1] + kv.c2[1]) / 2; let a = (Math.atan2(kv.c2[1] - kv.c1[1], kv.c2[0] - kv.c1[0]) * 180) / Math.PI; if (a > 180) a -= 360; const i = kv.i.x, rr = Math.floor(i + 0.0001), f = i - rr, mj = (j) => [G.x + G.w / 2 + ((j % sir) - (sir - 1) / 2) * ((Q.cw || 100) + 12), G.y + (G.prvi || 0) + (Math.floor(j / sir) + 0.5) * (G.rh || 60)], m0 = mj(rr), m1 = f > 0.002 ? mj(rr + 1) : m0;
            const X = mix(x + w / 2 + cx, mix(m0[0], m1[0], f), o), Y = mix(y + h - 3 + cy, mix(m0[1], m1[1], f), o), pp = ogr(kv.p.x), s = mix((4 * R) / 100, (Q.cw || 100) / 100, o), sy = mix((2 * R) / 50, (Q.ch || 50) / 50, o), ku = mix(a, kv.nag, o); kv.xy = [X, Y, ku];
            set(kv.gl, { transform: `translate(${F(X)} ${F(Y)}) rotate(${F(ku)}) scale(${Math.round(s * (0.5 + 0.5 * pp) * 1000) / 1000} ${Math.round(sy * (0.5 + 0.5 * pp) * 1000) / 1000})`, opacity: F(op * pp * 100) / 100 }); set(kv.sja, { opacity: F(kv.z.x * 90) / 100 });
          });
          const ip = (1 - meko(o, 0.05, 0.4)) * meko(p, 0.6, 1), ex = x + w / 2, ey = y + v + (h - v) * 0.35; im.na(G.ime || (G.pise ? '…' : 'Nova'), 0, 0, w - 48, 22, 14); const W = Math.max(46, im.w + 22), H = Math.max(29, im.h + 11);
          set(ep, { d: plocaOblik(W, H, k.sj + 5, 1.4) }); set(er, { d: plocaOblik(W - 7, H - 7, k.sj + 9, 0.6) }); set(et, { transform: `translate(${F(ex)} ${F(ey)}) rotate(${F(((k.sj % 5) - 2) * 0.9)})`, opacity: F(ip * 100) / 100, style: ip < 0.02 ? 'visibility:hidden' : '' });
          set(uze, { d: `M${F(x + uu - 2)} ${F(y + v - 4)}Q${F(ex)} ${F(y + v + 3)} ${F(x + w - uu + 2)} ${F(y + v - 4)}M${F(x + uu - 2)} ${F(y + v - 1)}Q${F(ex)} ${F(y + v + 6)} ${F(x + w - uu + 2)} ${F(y + v - 1)}`, opacity: F(op * 0.9 * 100) / 100 });
        },
        red(kv, G) { const w = G.ot.cw; return { x: kv.xy[0] - w * 0.075, y: kv.xy[1], w: w * 0.74, sidro: 'middle', vel: 16, kut: kv.xy[2], boja: '#331A0E', boja2: '#5A3820', dodir: { x: kv.xy[0] - w / 2, y: kv.xy[1] - G.rh / 2, w, h: G.rh } }; },
        ulaz(G, v, n) { if (G.o > 0.5) { const Q = G.ot, st = Q.st; return { x: G.x + G.w / 2 + ((n % st) - (st - 1) / 2) * (Q.cw + 12), y: G.y + G.prvi + (Math.floor(n / st) + 0.8) * G.rh, s: 0.4 }; } return { x: G.x + G.w / 2 - 24, y: G.y + 1, kut: -6, s: 0.46 }; },
        gdje: (kv) => ({ x: kv.xy[0], y: kv.xy[1] + 16, s: 0.34 }),
      };
    },
    plus(u) {
      const d = el('path', { fill: 'rgba(240,194,123,.05)', stroke: '#F0C27B', 'stroke-width': 1.7, 'stroke-dasharray': '6 6', 'stroke-linecap': 'round' }, u), us = el('ellipse', { fill: 'none', stroke: '#F0C27B', 'stroke-width': 1.6, 'stroke-dasharray': '5 5' }, u), z = znakPlus(u), n = new Natpis(u, PISMA.ruka, { fill: '#F0C27B' });
      return { crtaj(G) { set(d, { d: tegla(G.x, G.y, G.w, G.h, 18, [2, 4, 1, 3], 1), 'stroke-width': F(1.7 + G.z * 1.6), 'fill-opacity': F((1 + 3 * G.z) * 10) / 10 }); set(us, { cx: F(G.x + G.w / 2), cy: F(G.y + 3), rx: F(G.w / 2 - 13), ry: 5 }); z(G.x + G.w / 2, G.y + G.h * 0.52, 12 + G.z * 2); n.na('Nova', G.x + G.w / 2, G.y + G.h * 0.76, G.w - 30, 23, 16, 1); } };
    },
  });
}
