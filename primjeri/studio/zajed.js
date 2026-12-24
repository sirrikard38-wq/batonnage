// Zajedničko za provjere: zasloni, izgledi, pregled preklapanja i rezanja (vidi rubovi.js, pluta.js)
const B = 'http://localhost:8795/';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tap = (p, ime) => p.getByRole('button', { name: ime }).first().tap();
const Z = {
  analiza: ['', null], trazi: ['trazi', null], podrum: ['podrum', null],
  postavke: ['podrum', async (p) => { await tap(p, 'Postavke'); await wait(2600); }],
  nova2: ['', async (p) => { await p.evaluate(() => window.__bat.useApp.getState().setDraft({ level: 3 })); await tap(p, /^Nastavi analizu/); await wait(2200); }],
  akademija: ['skola', null], kviz: ['kviz', null], vino: ['vino/demo-plavac', null]
};
const zad = { boja: 36, jac: 80, svj: 71, bslova: 0, bpoz: 0, poz: 100, fn: 0, ft: 0, slova: 10, deb: 0, vel: 100, zaob: 60, nepr: 0, obr: 1, isp: 0, sjaj: 100, raz: 100, plut: 5, brz: 100 };
const LICA = [{}, { slova: 35 }, { slova: -15 }, { vel: 120 }, { vel: 85 }, { vel: 120, slova: 35 }, { vel: 85, slova: 35 }, { raz: 40 }, { raz: 200 }, { nepr: 100 }, { nepr: 100, vel: 120, slova: 35, raz: 40 }, { zaob: 0, obr: 4 }, { zaob: 100, obr: 4 }, { isp: 100, sjaj: 300 }, { deb: 300 }, { deb: -200 }, { deb: 300, slova: 35 }];
for (let i = 1; i < 17; i++) LICA.push({ fn: i, ft: i % 11 });
for (let i = 1; i < 17; i++) LICA.push({ fn: i, ft: i % 11, slova: 35, vel: 110, nepr: 100, deb: 200 });
const pregled = () => {
  const out = [];
  const K = document.getElementById('root').getBoundingClientRect(), W = K.width, D = K.bottom;
  const dom = document.createRange();
  const op = new Map();
  const vid = (e) => { // vidljivost s roditeljima
    if (!e || e === document.body) return 1;
    if (op.has(e)) return op.get(e);
    const c = getComputedStyle(e);
    const v = c.display === 'none' || c.visibility === 'hidden' ? 0 : +c.opacity * vid(e.parentElement);
    op.set(e, v); return v;
  };
  const sk = new Map();
  const skroler = (e) => { let y = null, x = null, h = []; for (let p = e; p && p !== document.body; p = p.parentElement) { let c = sk.get(p); if (!c) { c = getComputedStyle(p); sk.set(p, c); } if (!y && (c.overflowY === 'auto' || c.overflowY === 'scroll') && p.scrollHeight > p.clientHeight + 4) y = p; if (!x && (c.overflowX === 'auto' || c.overflowX === 'scroll') && p.scrollWidth > p.clientWidth + 4) x = p; if (c.overflowX === 'hidden' || c.overflowX === 'clip') h.push(p); if (c.position === 'absolute' || c.position === 'fixed' || c.position === 'sticky') { h.sloj = h.sloj || p; } } return { y, x, h }; };
  const T = [];
  const w = document.createTreeWalker(document.getElementById('root'), 4);
  for (let t = w.nextNode(); t; t = w.nextNode()) {
    const s = t.nodeValue.trim(); if (!s) continue;
    const e = t.parentElement; if (vid(e) < 0.25) continue;
    dom.selectNodeContents(t);
    const q = [...dom.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
    if (!q.length) continue;
    const sam = getComputedStyle(e), svoj = e.getBoundingClientRect(), reze = sam.overflowX !== 'visible' && svoj.width > 1; // (skraćen natpis se vidi samo do ruba svojeg retka)
    const l = Math.max(reze ? svoj.left : -1e9, Math.min(...q.map((r) => r.left))), r = Math.min(reze ? svoj.right : 1e9, Math.max(...q.map((r) => r.right)));
    if (r < K.left + 2 || l > K.right - 2) continue; // susjedna kartica
    const o = skroler(e); const c = getComputedStyle(e);
    T.push({ s: s.slice(0, 22), e, q, l, r, o, z: parseFloat(c.fontSize) * (e.currentCSSZoom || 1), c });
  }
  for (const a of T) {
    const t = Math.min(...a.q.map((r) => r.top)), b = Math.max(...a.q.map((r) => r.bottom));
    if (!a.o.x && (a.l < K.left + 1 || a.r > K.right - 1)) out.push(`„${a.s}” izlazi sa zaslona (${Math.round(a.l)}–${Math.round(a.r)} od ${Math.round(W)})`);
    // skraćen ili odrezan natpis
    if (a.c.textOverflow === 'ellipsis' && a.e.scrollWidth > a.e.clientWidth + 1) out.push(`„${a.s}” skraćen (…)`);
    for (const h of a.o.h) { if (h === a.e) continue; const r = h.getBoundingClientRect(); if (r.width < 4 || a.o.x && !a.o.x.contains(h)) continue; if (a.l < r.left - 2.5 || a.r > r.right + 2.5) { out.push(`„${a.s}” odrezan sa strane (${Math.round(Math.max(r.left - a.l, a.r - r.right))})`); break; } }
    // okvir u kojem stoji
    const f = a.e.closest('[data-f]');
    if (f) {
      const r = f.getBoundingClientRect(), vis = a.z * 0.36; // pola visine malih slova
      const L = a.l - r.left, R = r.right - a.r, G = t + (a.q[0].height) / 2 - vis - r.top, D2 = r.bottom - (b - a.q[a.q.length - 1].height / 2 + vis);
      if (L < 1.5 || R < 1.5 || G < 0.5 || D2 < 0.5) out.push(`„${a.s}” prelazi okvir (L${Math.round(L)} D${Math.round(R)} G${Math.round(G)} O${Math.round(D2)})`);
      else if (f.getAttribute('data-f') !== '0') {
        // zaobljen i nepravilan rub: uglovi slova moraju biti unutar oblika
        const cs = getComputedStyle(f), z = f.currentCSSZoom || 1;
        const dijeli = (x) => { const o = ['']; let d = 0; for (const c of x) { if (c === '(') d++; if (c === ')') d--; if (c === ' ' && !d) o.push(''); else o[o.length - 1] += c; } return o; };
        const broj = (x, d) => { try { return new Function('return ' + x.replace(/calc\(/g, '(').replace(/\b(min|max)\(/g, 'Math.$1(').replace(/(-?[\d.]+(?:e-?\d+)?)%/g, (_, n) => `(${n}*${d}/100)`).replace(/(-?[\d.]+(?:e-?\d+)?)px/g, (_, n) => `(${n}*${z})`))(); } catch (_) { out.push('ne znam pročitati oblik ' + x.slice(0, 80)); return null; } };
        const rad = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((k) => { const p = dijeli(cs['border' + k + 'Radius']); return [broj(p[0], r.width), broj(p[1] || p[0], r.height)]; });
        if (!rad.flat().includes(null)) {
          const sc = Math.min(1, r.width / (rad[0][0] + rad[1][0] || 1), r.width / (rad[3][0] + rad[2][0] || 1), r.height / (rad[0][1] + rad[3][1] || 1), r.height / (rad[1][1] + rad[2][1] || 1));
          const gore = t + a.q[0].height / 2 - vis, dolje = b - a.q[a.q.length - 1].height / 2 + vis;
          const izvan = (x, y, i, sx, sy) => { const [rx, ry] = rad[i].map((v) => v * sc); const dx = rx - (sx ? r.right - x : x - r.left), dy = ry - (sy ? r.bottom - y : y - r.top); return dx > 0 && dy > 0 && (dx / rx) ** 2 + (dy / ry) ** 2 > 1; };
          if (izvan(a.l, gore, 0, 0, 0) || izvan(a.r, gore, 1, 1, 0) || izvan(a.r, dolje, 2, 1, 1) || izvan(a.l, dolje, 3, 0, 1)) out.push(`„${a.s}” prelazi zaobljen rub`);
        }
      }
    }
  }
  // tekst preko teksta (isti popis, isti sloj)
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
    const a = T[i], c = T[j];
    if (a.o.y !== c.o.y || a.o.x !== c.o.x) continue;
    if (a.e.contains(c.e) || c.e.contains(a.e)) continue;
    for (const p of a.q) { let gotovo = false; for (const q of c.q) { const x = Math.min(p.right, q.right) - Math.max(p.left, q.left); const y = Math.min(p.top + p.height / 2 + a.z * 0.4, q.top + q.height / 2 + c.z * 0.4) - Math.max(p.top + p.height / 2 - a.z * 0.4, q.top + q.height / 2 - c.z * 0.4); if (x > 1.5 && y > 1.5) { out.push(`„${a.s}” preko „${c.s}” (${Math.round(x)}×${Math.round(y)})`); gotovo = true; break; } } if (gotovo) break; }
  }
  // okvir preko okvira
  const F = [...document.querySelectorAll('#root [data-f]')].filter((e) => vid(e) > 0.25).map((e) => ({ e, r: e.getBoundingClientRect(), o: skroler(e.parentElement), t: (e.getAttribute('aria-label') || e.textContent || e.tagName).slice(0, 20) })).filter((f) => f.r.width > 6 && f.r.right > K.left + 2 && f.r.left < K.right - 2);
  for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
    const a = F[i], c = F[j];
    if (a.e.contains(c.e) || c.e.contains(a.e) || a.o.y !== c.o.y || a.o.x !== c.o.x) continue;
    const x = Math.min(a.r.right, c.r.right) - Math.max(a.r.left, c.r.left), y = Math.min(a.r.bottom, c.r.bottom) - Math.max(a.r.top, c.r.top);
    if (x > 1 && y > 1) out.push(`okvir „${a.t}” preko „${c.t}” (${Math.round(x)}×${Math.round(y)})`);
  }
  for (const f of F) if (!f.o.x && (f.r.left < K.left - 0.5 || f.r.right > K.right + 0.5)) out.push(`okvir „${f.t}” izlazi sa zaslona (${Math.round(f.r.left)}–${Math.round(f.r.right)})`);
  // tekst preko tuđeg okvira
  for (const a of T) for (const f of F) { if (f.e.contains(a.e) || a.e.contains(f.e) || a.o.y !== f.o.y || a.o.x !== f.o.x) continue; for (const p of a.q) { const x = Math.min(p.right, f.r.right) - Math.max(p.left, f.r.left), y = Math.min(p.top + p.height / 2 + a.z * 0.36, f.r.bottom) - Math.max(p.top + p.height / 2 - a.z * 0.36, f.r.top); if (x > 2 && y > 1.5) { out.push(`„${a.s}” ispod okvira „${f.t}” (${Math.round(x)}×${Math.round(y)})`); break; } } }
  return [...new Set(out)];
};
module.exports = { B, wait, tap, Z, zad, LICA, pregled };
