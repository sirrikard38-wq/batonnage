'use strict';
// Dijelovi koje dijeli više scena: police, pločica s nazivom, znak plus.
/** Raspored po policama: dva stupca na mobitelu, više na širem zaslonu; zadnji red može biti nepotpun. */
function polica(n, W, H, { min, max, dno = 10, vrh = 6, rub = 14 }) {
  const st = W < 560 ? 2 : W < 800 ? 3 : 4, rd = Math.ceil(n / st), rh = ogr((H - vrh) / rd, min, max), m = [], w = (W - 2 * rub) / st, y0 = Math.max(vrh, (H - rd * rh) / 2);
  for (let i = 0; i < n; i++) { const r = Math.floor(i / st), c = i % st, u = Math.min(st, n - r * st), q = sjeme(i * 71 + 5), sir = w * (0.84 + q() * 0.1), vis = (rh - dno - 12) * (0.9 + q() * 0.1); m.push({ x: rub + (W - 2 * rub - u * w) / 2 + c * w + (w - sir) / 2, y: y0 + (r + 1) * rh - dno - vis, w: sir, h: vis }); }
  return { m, h: y0 + rd * rh + 6, rd: Array.from({ length: rd }, (_, r) => y0 + (r + 1) * rh - dno) };
}
/** Nepravilne police ispod redova; pomiču se zajedno s redovima. */
function police(A, ispuna) {
  const s = A.sc, n = M.kat.length + 1; if (s.zadn !== n + '|' + A.W + '|' + A.H) { s.zadn = n + '|' + A.W + '|' + A.H; s.redovi = s.mjesta(n, A.W, A.H).rd; }
  s.redovi.forEach((y, i) => {
    let p = s.police[i]; if (!p) { p = s.police[i] = { y: new Opruga(y, 70), o: new Opruga(s.krenulo ? 0 : 1, 40), g: el('g', null, s.uPolice), a: null }; p.a = el('path', { fill: ispuna }, p.g); p.b = el('path', { fill: 'none', stroke: 'rgba(255,214,160,.5)', 'stroke-width': 1.2 }, p.g); p.c = el('path', { fill: 'none', stroke: 'rgba(20,8,6,.55)', 'stroke-width': 1 }, p.g); }
    p.y.na(y); p.o.na(1);
  });
  s.krenulo = true;
  s.police.forEach((p, i) => {
    if (i >= s.redovi.length) p.o.na(0); p.y.korak(1 / 60); p.o.korak(1 / 60);
    const y = p.y.x, q = sjeme(i * 13 + 3), t = [], b = [], W = A.W; for (let j = 0; j <= 7; j++) { t.push([(j / 7) * (W - 12) + 6, y + (q() - 0.5) * 1.6]); b.push([(j / 7) * (W - 20) + 10, y + 9.5 + (q() - 0.5) * 5]); }
    set(p.a, { d: glatko(t) + glatko(b.reverse(), false, true) + 'Z' }); set(p.b, { d: glatko(t) }); set(p.c, { d: glatko(b.map((z) => [z[0] + 14, z[1] - 4.5]).filter((z) => z[0] < W * 0.8)) });
    set(p.g, { opacity: F(p.o.x * (1 - meko(A.o, 0.1, 0.6)) * 100) / 100 });
  });
}
/** Mala papirnata pločica s nazivom, obješena o dvije niti; lagano se njiše. */
function plocica(u, { papir = '#F1E5CF', rub = '#8A6A45', slova = '#3A1710', uze = '#D9BE92', pismo = PISMA.ruka, vel = 21 } = {}) {
  const g = el('g', null, u), nit = el('path', { fill: 'none', stroke: uze, 'stroke-width': 1.1 }, g), l = el('g', null, g), p = el('path', { fill: papir, stroke: rub, 'stroke-width': 0.8 }, l), n = new Natpis(l, pismo, { fill: slova });
  return {
    na(G, x, y, w, a, b, op) {
      set(g, { opacity: F(ogr(op) * 100) / 100, style: op < 0.02 ? 'visibility:hidden' : '' }); if (op < 0.02) return;
      n.na(G.ime || (G.pise ? '…' : 'Nova'), 0, 0, w - 18, vel, 14); const W = Math.max(40, n.w + 20) / 2, H = Math.max(26, n.h + 9) / 2, q = sjeme(G.sj), j = () => (q() - 0.5) * 2.4, kut = Math.sin(G.t * 0.7 + G.sj) * 1.3 + (q() - 0.5) * 5;
      set(p, { d: `M${F(-W + j())} ${F(-H + 3 + j())}L${F(-W + 5)} ${F(-H + j() * 0.5)}L${F(W - 5)} ${F(-H + j() * 0.5)}L${F(W + j())} ${F(-H + 3)}L${F(W + j())} ${F(H - 2)}L${F(W * 0.3)} ${F(H + j())}L${F(-W * 0.4)} ${F(H + j() * 0.6)}L${F(-W + j())} ${F(H - 1)}Z` });
      set(l, { transform: `translate(${F(x)} ${F(y)}) rotate(${F(kut)})` });
      const r = (kut * Math.PI) / 180, px = (dx, dy) => `${F(x + dx * Math.cos(r) - dy * Math.sin(r))} ${F(y + dx * Math.sin(r) + dy * Math.cos(r))}`;
      set(nit, { d: `M${F(a[0])} ${F(a[1])}L${px(-W * 0.55, -H + 2)}M${F(b[0])} ${F(b[1])}L${px(W * 0.55, -H + 2)}M${F(a[0])} ${F(a[1])}Q${F((a[0] + b[0]) / 2)} ${F(a[1] + 4)} ${F(b[0])} ${F(b[1])}` });
    },
  };
}
/** Plus kao povučen perom. */
function znakPlus(u, b = '#F0C27B') { const p = el('path', { fill: 'none', stroke: b, 'stroke-width': 2.6, 'stroke-linecap': 'round' }, u); return (x, y, r) => set(p, { d: `M${F(x - r)} ${F(y + 1)}Q${F(x)} ${F(y - 1.5)} ${F(x + r)} ${F(y)}M${F(x + 1)} ${F(y - r)}Q${F(x - 1)} ${F(y)} ${F(x)} ${F(y + r)}` }); }
/** Kuglasti preliv za boju (bobica, dno boce, zvijezda); napravi se jednom. */
const KUGLE = {};
function kugla(b) {
  if (!KUGLE[b]) { KUGLE[b] = 'ku' + b.slice(1); const g = el('radialGradient', { id: KUGLE[b], cx: 0.36, cy: 0.3, r: 0.78 }, $('stalno')); [[0, svjetlije(b, 0.62)], [0.22, svjetlije(b, 0.2)], [0.62, b], [1, tamnije(b, 0.5)]].forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, g)); }
  return `url(#${KUGLE[b]})`;
}
/** Meki sjaj u boji (zvijezda); napravi se jednom. */
const SJAJI = {};
function halo(b) {
  if (!SJAJI[b]) { SJAJI[b] = 'ha' + b.slice(1); const g = el('radialGradient', { id: SJAJI[b] }, $('stalno')); [[0, 0.95], [0.16, 0.5], [0.45, 0.16], [1, 0]].forEach(([o, a]) => el('stop', { offset: o, 'stop-color': b, 'stop-opacity': a }, g)); }
  return `url(#${SJAJI[b]})`;
}
/** Koliko je lik širok na visini y: [lijevo, desno]. */
function sirinaNa(t, y) { let a = Infinity, b = -Infinity; for (let i = 0; i < t.length; i++) { const p = t[i], q = t[(i + 1) % t.length]; if ((p[1] - y) * (q[1] - y) > 0) continue; const k = q[1] === p[1] ? 0 : (y - p[1]) / (q[1] - p[1]), x = p[0] + (q[0] - p[0]) * k; if (x < a) a = x; if (x > b) b = x; } return a < b ? [a, b] : null; }
/** Najuži raspon lika između dvije visine. */
function raspon(t, y0, y1) { let a = -Infinity, b = Infinity; for (let i = 0; i <= 4; i++) { const r = sirinaNa(t, mix(y0, y1, i / 4)); if (!r) return null; a = Math.max(a, r[0]); b = Math.min(b, r[1]); } return b > a ? [a, b] : null; }
/** Zaobljen, malo nepravilan četverokut oko (0,0). */
function plocaOblik(w, h, sj, grub = 2) { const q = sjeme(sj), j = () => (q() - 0.5) * 2 * grub, W = w / 2, H = h / 2; return `M${F(-W + j())} ${F(-H + 4 + j())}Q${F(-W + 1)} ${F(-H)} ${F(-W + 6)} ${F(-H + j())}L${F(j() * 3)} ${F(-H + j())}L${F(W - 6)} ${F(-H + j())}Q${F(W)} ${F(-H)} ${F(W + j())} ${F(-H + 5)}L${F(W + j())} ${F(H - 5)}Q${F(W)} ${F(H)} ${F(W - 6)} ${F(H + j())}L${F(j() * 4)} ${F(H + j())}L${F(-W + 6)} ${F(H + j())}Q${F(-W)} ${F(H)} ${F(-W + j())} ${F(H - 4)}Z`; }
/** Ne crta ponovno što se nije pomaknulo. */
const isto = (m, ...v) => { const k = v.map((x) => (typeof x === 'number' ? Math.round(x * (Math.abs(x) < 2 ? 500 : 20)) : x)).join('|'); if (m.kljuc === k) return true; m.kljuc = k; return false; };
