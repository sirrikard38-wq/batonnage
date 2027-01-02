// Grozdovi u kutovima analize pri promjeni razine (vlasnik, 1. 1. 2027.: „kao da se transformiraju jedan u drugi recimo kroz 2s od kad se
// klikne ta kategorija”): između svakih dviju razina (i vrsta vina) prati sličicu po sličicu sve bobice u sva četiri grozda:
//  - pretvorba krene odmah na dodir i traje ~2 s; nijedna bobica ne skoči ni ne promijeni veličinu naglo; bobice se ne preklapaju;
//  - na kraju je grozd točno onakav kakav je kad se analiza otvori na toj razini (broj, mjesto, oblik, koliko ih je puno, list);
//  - i kad se razina promijeni usred pretvorbe.
// Pokretanje (STRESS gradnja): NODE_PATH=$(npm root -g) node scripts/provjere/grozdovi.js <port> [š = 390] [v = 844]   (~45 s)
const { chromium, devices } = require('playwright');
const [PORT = 8783, W = 390, H = 844] = process.argv.slice(2);
let bad = 0;
const ok = (what, c, extra = '') => { if (!c) bad += 1; console.log(`${c ? 'u redu' : 'PAD   '} ${what} ${extra}`); };
const LEVELS = ['Početnik', 'Amater', 'Profesionalac'];
const inPage = () => {
  const svgs = () => [...document.querySelectorAll('[data-savjet="vrh"] svg')].filter((s) => s.querySelector('g > g > path') && !s.closest('[inert]')).slice(0, 4);
  const read = () => svgs().map((s) => {
    const g = s.firstElementChild; const k = s.clientWidth / s.viewBox.baseVal.width;
    return { leaf: +getComputedStyle(g.children[1]).opacity, stem: g.children[0].getAttribute('d'), b: [...g.children].slice(2).map((e) => {
      const d = e.getAttribute('d'); const n = d.match(/-?[\d.]+/g).map(Number); const p = []; p.push([n[0], n[1]]); for (let i = 2; i + 5 < n.length; i += 6) p.push([n[i + 4], n[i + 5]]); p.pop();
      const x = p.reduce((a, q) => a + q[0], 0) / 8; const y = p.reduce((a, q) => a + q[1], 0) / 8; const r = p.reduce((a, q) => a + Math.hypot(q[0] - x, q[1] - y), 0) / 8;
      return { e, x: x * k, y: y * k, r: r * k, full: +getComputedStyle(e).fillOpacity, o: +(e.getAttribute('opacity') ?? 1), d };
    }) };
  });
  // (mjere u desetinkama piksela: obris iste bobice može početi od druge točke, pa se sredina razlikuje za zaokruživanje)
  const key = (s) => s.map((c) => ({ n: c.b.length, leaf: c.leaf > 0.5, stem: c.stem, full: c.b.filter((q) => q.full > 0.5).length, at: c.b.map((q) => [q.x, q.y, q.r, q.full > 0.5 ? 1 : 0]) }));
  window.__groz = { read, key, async run(level, then) {
    const press = (i) => [...document.querySelectorAll('[data-savjet="razine"] [role=button]')][i - 1].click();
    let last = read(); const t0 = performance.now(); let tl = t0; const r = { where: '', jump: 0, grow: 0, over: 0, fade: 0, start: 0, end: 0, n: 0, slow: 0 }; press(level); let second = then;
    while (performance.now() - t0 < (then ? 3600 : 2900)) {
      await new Promise((g) => requestAnimationFrame(g)); const now = performance.now(); const dt = Math.max(16.7, now - tl); tl = now; r.slow = Math.max(r.slow, dt);
      if (second && now - t0 > second[1]) { press(second[0]); second = null; }
      const s = read(); let moved = 0;
      s.forEach((c, i) => c.b.forEach((q) => {
        const o = last[i]?.b.find((z) => z.e === q.e);
        if (!o) { r.fade = Math.max(r.fade, q.r * q.o); moved = 1; return; }
        const m = q.r * q.o < 0.15 ? 0 : Math.hypot(q.x - o.x, q.y - o.y); if (m > 0.02 || Math.abs(q.r - o.r) > 0.02) moved = 1;
        // (crta se svaku drugu sličicu: promjena se dijeli na najmanje 33 ms)
        const f = 33.4 / Math.max(33.4, dt); if (m * f > r.jump) { r.jump = m * f; r.where = `grozd ${i + 1}, ${(now - t0).toFixed(0)} ms, r ${o.r.toFixed(2)} → ${q.r.toFixed(2)}, (${o.x.toFixed(1)}, ${o.y.toFixed(1)}) → (${q.x.toFixed(1)}, ${q.y.toFixed(1)})`; } r.grow = Math.max(r.grow, Math.abs(q.r - o.r) * f);
      }));
      // (bobica koja je nestala morala je prije toga biti nevidljiva)
      last.forEach((c, i) => c.b.forEach((o) => { if (!s[i]?.b.find((z) => z.e === o.e)) { r.fade = Math.max(r.fade, o.r * o.o); moved = 1; } }));
      s.forEach((c) => c.b.forEach((a, i) => c.b.forEach((b, j) => { if (j > i && a.r > 0.8 && b.r > 0.8) r.over = Math.max(r.over, (a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y)) / Math.min(a.r, b.r)); })));
      if (moved) { if (!r.start) r.start = now - t0; r.end = now - t0; }
      last = s; r.n++;
    }
    return { ...r, key: key(read()) };
  } };
};
(async () => {
  const b = await chromium.launch();
  const open = async (type, level) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: +W, height: +H }, deviceScaleFactor: 1 });
    const p = await ctx.newPage(); p.on('pageerror', (e) => { bad += 1; console.log('PAD greška na stranici: ' + e.message); });
    await p.addInitScript(() => { sessionStorage.setItem('bt-skip-intro', '1'); window.__savjeti = { only: 'nema' }; });
    await p.goto(`http://localhost:${PORT}/batonnage/`); await p.waitForTimeout(3300);
    await p.evaluate(([t, l]) => { const { useApp, DEMO_REVIEWS } = window.__bat; window.__vals = DEMO_REVIEWS[0].values; useApp.getState().startNewReview(); useApp.getState().setDraft({ info: { name: 'Plavac', type: t }, type: t, level: l, values: window.__vals }); }, [type, level]);
    await p.waitForTimeout(2600); await p.evaluate(inPage);
    return p;
  };
  const still = {};
  await Promise.all([1, 2, 3].map(async (l) => { const p = await open('crno', l); still[l] = await p.evaluate(() => window.__groz.key(window.__groz.read())); await p.context().close(); }));
  const show = (r) => `krene ${r.start.toFixed(0)} ms, gotovo ${r.end.toFixed(0)} ms, najveći pomak ${r.jump.toFixed(2)} px${r.jump > 2.2 ? ` (${r.where})` : ''}, rast ${r.grow.toFixed(2)} px, preklop ${(r.over * 100).toFixed(0)} %, pojava ${r.fade.toFixed(2)}, najdulja sličica ${r.slow.toFixed(0)} ms`;
  const diff = (a, b) => (a.length !== 4 ? `grozdova ${a.length}` : a.map((c, i) => (c.n !== b[i].n ? `bobica ${c.n} umjesto ${b[i].n}` : c.leaf !== b[i].leaf ? 'list' : c.full !== b[i].full ? `pune ${c.full} umjesto ${b[i].full}` : c.stem !== b[i].stem ? `peteljka ${c.stem} umjesto ${b[i].stem}` : c.at.some((q) => !b[i].at.some((o) => q.every((v, k) => Math.abs(v - o[k]) < 0.03))) ? 'mjesto' : '')).map((x, i) => (x ? `grozd ${i + 1}: ${x}` : '')).filter(Boolean).join('; '));
  const same = (a, b) => !diff(a, b);
  const good = (r, want) => r.start < 220 && r.end > 1650 && r.end < 2450 && r.jump < 2.2 && r.grow < 0.9 && r.over < 0.2 && r.fade < 0.35 && same(r.key, want);
  const p = await open('crno', 1);
  for (const [a, z] of [[1, 2], [2, 3], [3, 1], [1, 3], [3, 2], [2, 1]]) {
    const r = await p.evaluate(([l]) => window.__groz.run(l), [z]);
    ok(`${LEVELS[a - 1]} → ${LEVELS[z - 1]}`, good(r, still[z]), show(r) + (same(r.key, still[z]) ? '' : ' – NIJE ISTI kao pri otvaranju: ' + diff(r.key, still[z])));
  }
  for (const [z, t, y] of [[3, 700, 2], [1, 400, 3], [2, 1200, 1]]) {
    const r = await p.evaluate(([l, t, y]) => window.__groz.run(l, [y, t]), [z, t, y]);
    ok(`usred pretvorbe: ${LEVELS[z - 1]}, pa nakon ${t} ms ${LEVELS[y - 1]}`, r.jump < 2.2 && r.grow < 0.9 && r.over < 0.25 && r.fade < 0.35 && r.end < t + 2450 && same(r.key, still[y]), show(r) + (same(r.key, still[y]) ? '' : ' – NIJE ISTI kao pri otvaranju: ' + diff(r.key, still[y])));
  }
  console.log(bad ? `PAD: ${bad}` : 'Grozdovi se pretvaraju glatko.');
  await b.close(); process.exit(bad ? 1 : 0);
})();
