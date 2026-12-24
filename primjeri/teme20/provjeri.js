// node provjeri.js <sirina> <visina> [tema…]: u svakom stanju svake teme traži preklopljen, odrezan ili nedostupan natpis
const { chromium } = require('playwright');
(async () => {
  const [, , W, H, ...ids] = process.argv;
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +W, height: +H } });
  const gr = new Set(); p.on('pageerror', (e) => gr.add(String(e).slice(0, 200)));
  await p.goto('file://' + __dirname + '/izlaz/index.html');
  await p.waitForFunction(() => document.querySelector('.scena.on'), null, { timeout: 15000 });
  const sve = ids.length ? ids : await p.evaluate(() => TEME.map((d) => d.id));
  let lose = 0;
  for (const id of sve) {
    await p.evaluate((id) => window.__teme.pokazi(TEME.findIndex((d) => d.id === id)), id);
    await p.waitForFunction((id) => window.__teme.scena?.def.id === id, id);
    await p.waitForTimeout(700);
    const nal = await p.evaluate(async () => {
      const T = window.__teme.scena, out = [], cek = (ms) => new Promise((r) => setTimeout(r, ms));
      const rect = (n) => { const r = document.createRange(), o = []; const w = document.createTreeWalker(n, 4); for (let x = w.nextNode(); x; x = w.nextNode()) { if (!x.nodeValue.trim() || getComputedStyle(x.parentElement).opacity < 0.5) continue; r.selectNodeContents(x); for (const q of r.getClientRects()) o.push({ l: q.left, r: q.right, t: q.top, b: q.bottom }); } return o; };
      const okv = T.el.getBoundingClientRect();
      for (let v = 0; v < 3; v++) {
        if (ST.view !== v) { T.idi(v); T.e.x = 0; T.korak(performance.now() / 1000, 0.016, 0); T.skoci(); }
        for (let g = -1; g < 6; g++) {
          if (g >= 0) { if (ST.open[v] !== g) T.otvori(g); } else if (ST.open[v] >= 0) T.otvori(ST.open[v]);
          T.def.skok?.(T); T.skoci(); T.skoci(); await cek(12); T.prati = null; T.sk.scrollTop = 0; T.skoci();
          const gdje = `${T.d.tab}/${g < 0 ? 'zatvoreno' : T.d.g[g].n}`;
          const svi = [...T.lab.querySelectorAll('.n')].filter((n) => parseFloat(n.style.opacity || 1) > 0.5 && getComputedStyle(n).visibility !== 'hidden' && n.textContent.trim()).map((n) => ({ n, q: rect(n), t: n.textContent.slice(0, 18), z: n.tagName }));
          for (const a of svi) for (const q of a.q) if (q.l < okv.left + 1.5 || q.r > okv.right - 1.5) { out.push(`${gdje}: „${a.t}” izlazi preko ruba (${Math.round(q.l - okv.left)}–${Math.round(q.r - okv.left)})`); break; }
          for (let i = 0; i < svi.length; i++) for (let j = i + 1; j < svi.length; j++) for (const a of svi[i].q) for (const c of svi[j].q) { const x = Math.min(a.r, c.r) - Math.max(a.l, c.l), y = Math.min(a.b, c.b) - Math.max(a.t, c.t) - 5; if (x > 1 && y > 1) out.push(`${gdje}: „${svi[i].t}” preko „${svi[j].t}” (${Math.round(x)}×${Math.round(y)})`); }
          // je li svaki gumb stvarno na dodir
          for (const a of svi) { if (a.z !== 'BUTTON' || !a.q.length) continue; const t = Math.min(...a.q.map((q) => q.t)), bb = Math.max(...a.q.map((q) => q.b)); T.sk.scrollTop = (t + bb) / 2 - (okv.top + (T.h - T.barH) / 2); const q = rect(a.n)[0]; if (!q) continue; const e = document.elementFromPoint((q.l + q.r) / 2, (q.t + q.b) / 2); if (!a.n.contains(e)) out.push(`${gdje}: „${a.t}” se ne može dodirnuti (ispod je ${e ? e.className + ' ' + e.textContent.slice(0, 14) : 'ništa'})`); }
          T.sk.scrollTop = 0;
          const naj = Math.max(...svi.flatMap((a) => a.q.map((q) => q.b))) - okv.top + T.sk.scrollTop; if (naj > T.H + 1) out.push(`${gdje}: sadržaj ispod dna (${Math.round(naj)} > ${T.H})`);
        }
        if (ST.open[v] >= 0) T.otvori(ST.open[v]);
      }
      T.idi(0); T.e.x = 0; T.korak(performance.now() / 1000, 0.016, 0); T.skoci();
      return [...new Set(out)];
    });
    lose += nal.length;
    console.log(`${id} ${W}×${H}: ${nal.length ? nal.length + ' ✗\n   ' + nal.slice(0, 14).join('\n   ') : 'u redu'}`);
  }
  if (gr.size) console.log('GREŠKE', [...gr].join(' | '));
  console.log(lose || gr.size ? 'PAD' : 'PROLAZ');
  await b.close();
})();
