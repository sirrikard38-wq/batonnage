// „Obrisano · Vrati”: 3 s stoji, zatim se polako gasi (~0,85 s); „Vrati” radi i usred gašenja;
// kad nestane redak ili cijeli blok, sadržaj ispod se glatko podigne (bez skoka)
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; setInterval(() => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: 70, gamma: 0 })), 100); });
  await p.goto(`http://localhost:${process.argv[2] || 8781}/batonnage/`); await p.waitForTimeout(2200); await p.touchscreen.tap(195, 400); await p.waitForTimeout(1800);
  const seed = (ids) => p.evaluate((ids) => { const s = window.__bat.useApp.getState(); for (const id of ids) { s.startReview(id); window.__bat.useApp.getState().setDraft({ notes: 'x' }); } window.__bat.useApp.setState({ reviewOpen: false }); }, ids);
  // praćenje u samoj stranici (svaku sličicu): prozirnost kućice, visina bloka, položaj gumba „+ Nova analiza”
  await p.evaluate(() => {
    window.__log = []; window.__watch = null;
    const tick = () => {
      requestAnimationFrame(tick);
      if (!window.__watch) return;
      // (popis se nađe po gumbima u kućicama: natpis je crtano slovo + tekst)
      const btn0 = [...document.querySelectorAll('[role=button]')].find((e) => /^(Nastavi analizu|Vrati analizu): /.test(e.getAttribute('aria-label') || '') && e.getClientRects().length && !e.closest('[inert]'));
      const grid = btn0 ? btn0.parentElement.parentElement.parentElement : null; const box = grid ? grid.parentElement : null;
      const cell = grid ? [...grid.children].find((c) => (c.querySelector('[role=button]') || { getAttribute: () => '' }).getAttribute('aria-label') === 'Nastavi analizu: ' + window.__watch) : null;
      const btn = [...document.querySelectorAll('[role=button]')].find((x) => (x.innerText || '').trim() === '+ Nova analiza' && !x.closest('[inert]'));
      window.__log.push({ t: performance.now(), op: cell ? Number(getComputedStyle(cell).opacity) : -1, lab: box ? Number(getComputedStyle(box.children[0]).opacity) : -1, h: box ? box.getBoundingClientRect().height : 0, y: btn ? btn.getBoundingClientRect().top : -1, x: cell ? cell.getBoundingClientRect().left : -1 });
    };
    requestAnimationFrame(tick);
  });
  const tapBtn = async (re) => { const pt = await p.evaluate((src) => { const r = new RegExp(src); const e = [...document.querySelectorAll('[role=button]')].find((x) => r.test(x.getAttribute('aria-label') || '') && x.checkVisibility({ visibilityProperty: true }) && !x.closest('[inert]') && !x.closest('[aria-hidden="true"]')); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, re.source); if (!pt) { console.log('   (nema gumba ' + re.source + ')'); return false; } await p.touchscreen.tap(pt[0], pt[1]); return true; };
  const f2 = (x) => (Math.round(x * 100) / 100).toFixed(2);
  const summarize = (log, t0, what) => {
    const rel = log.map((q) => ({ ...q, s: (q.t - t0) / 1000 }));
    const firstDim = rel.find((q) => q.op >= 0 && q.op < 0.98 && q.s > 1); const dark = rel.find((q) => q.op >= 0 && q.op <= 0.02 && q.s > 1); const gone = rel.find((q) => q.op < 0 && q.s > 1);
    const during = rel.filter((q) => firstDim && dark && q.s >= firstDim.s && q.s <= dark.s).map((q) => q.op); let maxStep = 0; for (let i = 1; i < during.length; i++) maxStep = Math.max(maxStep, Math.abs(during[i] - during[i - 1]));
    console.log(`${what}: gašenje počinje ${firstDim ? f2(firstDim.s) : '—'} s, ugašeno ${dark ? f2(dark.s) : '—'} s (traje ${firstDim && dark ? f2(dark.s - firstDim.s) : '—'} s, ${during.length} sličica, najveći skok prozirnosti ${f2(maxStep)}), kućica maknuta ${gone ? f2(gone.s) : '—'} s`);
    return rel;
  };
  const jumps = (rel, from, key, label) => { const seg = rel.filter((q) => q.s >= from && q[key] >= 0); let maxStep = 0; for (let i = 1; i < seg.length; i++) maxStep = Math.max(maxStep, Math.abs(seg[i][key] - seg[i - 1][key])); const moved = seg.length ? Math.abs(seg[seg.length - 1][key] - seg[0][key]) : 0; const steps = seg.filter((q, i) => i && Math.abs(q[key] - seg[i - 1][key]) > 0.3).length; console.log(`   ${label}: ukupno ${Math.round(moved)} px u ${steps} sličica, najveći pomak u jednoj sličici ${f2(maxStep)} px`); };

  // A) tri započete, obriši srednju (Pošip): ostale dvije dijele redak → nakon gašenja treća klizne na mjesto, blok se stanji
  await seed(['demo-malvazija', 'demo-posip', 'demo-grasevina']); await p.waitForTimeout(1200);
  await p.evaluate(() => { window.__log = []; window.__watch = 'Pošip'; });
  let t0 = await p.evaluate(() => performance.now()); await tapBtn(/^Obriši započetu analizu: Pošip$/);
  await p.waitForTimeout(5000);
  let rel = summarize(await p.evaluate(() => window.__log), t0, 'A) tri analize, obrisana druga');
  jumps(rel, 3.7, 'h', 'visina bloka nakon gašenja'); jumps(rel, 3.7, 'y', 'gumb „+ Nova analiza” ispod');
  // B) „Vrati” usred gašenja: analiza se vrati na isto mjesto
  await p.evaluate(() => { window.__log = []; window.__watch = 'Graševina'; });
  t0 = await p.evaluate(() => performance.now()); await tapBtn(/^Obriši započetu analizu: Graševina$/);
  await p.waitForTimeout(3400);
  const mid = await p.evaluate(() => { const l = window.__log; return l[l.length - 1].op; });
  const ok = await tapBtn(/^Vrati analizu: Graševina$/); await p.waitForTimeout(900);
  console.log('B) „Vrati” usred gašenja (prozirnost u trenutku dodira ' + f2(mid) + '): dodir uspio', ok, '| prozirnost nakon 0,9 s', f2(await p.evaluate(() => { const l = window.__log; return l[l.length - 1].op; })), '| redoslijed u aplikaciji:', await p.evaluate(() => { const s = window.__bat.useApp.getState(); return [s.draft.wineId, ...s.drafts.map((d) => d.wineId)].join(' > ').replace(/demo-/g, ''); }));
  // C) ostala jedna: obriši je → gasi se zajedno s natpisom, blok se sklopi, gumb ispod se glatko podigne
  await tapBtn(/^Obriši započetu analizu: Malvazija$/); await p.waitForTimeout(5000);
  await p.evaluate(() => { window.__log = []; window.__watch = 'Graševina'; });
  t0 = await p.evaluate(() => performance.now()); await tapBtn(/^Obriši započetu analizu: Graševina$/);
  await p.waitForTimeout(5200);
  rel = summarize(await p.evaluate(() => window.__log), t0, 'C) zadnja analiza');
  const labDim = rel.filter((q) => q.lab >= 0 && q.s > 3 && q.s < 3.9).map((q) => q.lab); console.log('   natpis „Nastavi analizu” tijekom gašenja:', labDim.filter((_, i) => i % 12 === 0).map(f2).join(' → '));
  jumps(rel, 3.7, 'h', 'visina bloka pri sklapanju'); jumps(rel, 3.7, 'y', 'gumb „+ Nova analiza” ispod');
  console.log('   na kraju: blok postoji?', await p.evaluate(() => !![...document.querySelectorAll('[role=button]')].find((e) => /^(Nastavi analizu|Vrati analizu): /.test(e.getAttribute('aria-label') || '') && e.getClientRects().length && !e.closest('[inert]'))), '| započetih u aplikaciji:', await p.evaluate(() => { const s = window.__bat.useApp.getState(); return [s.draft, ...s.drafts].filter((d) => d.wineId && d.notes).length; }));
  console.log('errors', errs); await b.close();
})();
