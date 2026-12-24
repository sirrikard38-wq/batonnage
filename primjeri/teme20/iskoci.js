// node iskoci.js <w> <h> [tema…]: gleda pravu sliku svakih 32 ms; iskakanje = u jednoj sličici se promijeni puno više nego u susjednima
const { chromium } = require('playwright'), zlib = require('zlib');
const png = (b) => { let p = 8, w, h, ct, d = []; while (p < b.length) { const n = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8); if (t === 'IHDR') { w = b.readUInt32BE(p + 8); h = b.readUInt32BE(p + 12); ct = b[p + 17]; } if (t === 'IDAT') d.push(b.subarray(p + 8, p + 8 + n)); p += 12 + n; }
  const k = ct === 6 ? 4 : 3, r = zlib.inflateSync(Buffer.concat(d)), s = w * k, o = Buffer.alloc(s * h); for (let y = 0; y < h; y++) { const f = r[y * (s + 1)], q = y * (s + 1) + 1, a = y * s; for (let x = 0; x < s; x++) { const L = x >= k ? o[a + x - k] : 0, U = y ? o[a + x - s] : 0, C = y && x >= k ? o[a + x - s - k] : 0; let v = r[q + x]; if (f === 1) v += L; else if (f === 2) v += U; else if (f === 3) v += (L + U) >> 1; else if (f === 4) { const P = L + U - C, pa = Math.abs(P - L), pb = Math.abs(P - U), pc = Math.abs(P - C); v += pa <= pb && pa <= pc ? L : pb <= pc ? U : C; } o[a + x] = v; } } return { w, h, k, o }; };
const raz = (a, b) => { let n = 0, x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0; for (let y = 0; y < a.h; y += 2) for (let x = 0; x < a.w; x += 2) { const i = (y * a.w + x) * a.k, v = Math.max(Math.abs(a.o[i] - b.o[i]), Math.abs(a.o[i + 1] - b.o[i + 1]), Math.abs(a.o[i + 2] - b.o[i + 2])); if (v > 8) { n += v / 90; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } return { n: (n * 400) / (a.w * a.h), g: n ? `${x0}–${x1} × ${y0}–${y1}` : '' }; };
(async () => {
  const [, , W, H, ...ids] = process.argv, b = await chromium.launch(), p = await b.newPage({ viewport: { width: +W, height: +H } });
  await p.goto('file://' + __dirname + '/izlaz/index.html'); await p.waitForFunction(() => document.querySelector('.scena.on'), null, { timeout: 15000 });
  const sve = ids.length ? ids : await p.evaluate(() => TEME.map((d) => d.id)); let lose = 0;
  for (const id of sve) {
    await p.evaluate((id) => window.__teme.pokazi(TEME.findIndex((d) => d.id === id)), id); await p.waitForFunction((id) => window.__teme.scena?.def.id === id, id); await p.waitForTimeout(400);
    await p.evaluate(() => { const T = window.__teme.scena; T._k = T.korak.bind(T); T.korak = () => {}; window._n = 0; window._s = 900; for (let i = 0; i < 60; i++) T._k((window._s += 0.016), 0.016, window._n++); });
    const nal = [];
    for (const [ime, rad, br] of [['otvori', 'T.otvori(T.def.id === "etiketa" ? 1 : 0)', 22], ['na drugu', 'T.otvori(3)', 24], ['odaberi', 'T.biraj(3, 1); T.razina(0)', 12], ['zatvori', 'T.otvori(3)', 22], ['kartica', 'T.idi(1)', 26]]) {
      const D = []; let pr = null;
      for (let i = -2; i < br; i++) { if (i === 0) await p.evaluate((r) => { const T = window.__teme.scena; (0, eval)('((T) => {' + r + '})')(T); }, rad); await p.evaluate(() => { const T = window.__teme.scena; for (let i = 0; i < 2; i++) T._k((window._s += 0.016), 0.016, window._n++); }); const s = png(await p.screenshot()); if (pr) D.push(raz(pr, s)); pr = s; }
      D.forEach((q, i) => { if (!i) return; const a = D[i - 1]?.n ?? 0, c = D[i + 1]?.n ?? 0, a2 = D[i - 2]?.n ?? 0, c2 = D[i + 2]?.n ?? 0; if (q.n > 0.25 + 2 * Math.max(a, c, a2 * 0.8, c2 * 0.8)) nal.push(`${ime} sl. ${i - 1}: ${q.n.toFixed(2)} % (prije ${a.toFixed(2)}, poslije ${c.toFixed(2)}) na ${q.g}`); });
    }
    lose += nal.length; console.log(`${id}: ${nal.length ? nal.length + ' ✗\n   ' + nal.join('\n   ') : 'glatko'}`);
    await p.evaluate(() => { const T = window.__teme.scena; T.idi(0); for (let i = 0; i < 80; i++) T._k((window._s += 0.016), 0.016, window._n++); T.biraj(3, 1); T.razina(3); if (T.def.id === 'etiketa') T.otvori(0); });
  }
  console.log(lose ? 'PAD' : 'PROLAZ'); await b.close();
})();
