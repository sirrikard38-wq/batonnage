// Akademija, gornja traka s lekcijama: kapljica i red naziva idu ravno prema cilju. U svakoj sličici se bilježi gdje su,
// a provjera pada ako se vrate unatrag, skoče ili ne stignu točno na odabrani naziv.
// Zašto: 22. 12. 2026. traka se nakon svakog povlačenja na tren vratila na staru lekciju pa opet naprijed (red naziva
// 97 px u jednoj sličici), a na svaki dodir skočila naprijed pa natrag. Broj sličica je pritom bio uredan (60 u sekundi),
// pa mjerenje brzine takvu grešku ne vidi – treba gledati put.
// Slučajevi: otvaranje na zadanoj lekciji (sve je odmah na mjestu), dodir na susjednu, na daleku i natrag, povlačenje
// naprijed i natrag, dodir usred povlačenja. Izlaz s kodom 1 ako ijedan ne valja (~35 s).
// Pokretanje (STRESS gradnja poslužena na /batonnage/): NODE_PATH=$(npm root -g) node scripts/provjere/traka.js [port] [ispis]
const { chromium, devices } = require('playwright');
const PORT = process.argv[2] || '8767';
const FULL = process.argv[3] === 'ispis';
const URL = `http://localhost:${PORT}/batonnage/skola`;
// granice: vraćanje unatrag (px; opruga kapljice na kraju smije malo zanjihati), brzina reda (px u 1/60 s), promašaj cilja
const BACK_ROW = 1.5;
const BACK_DROP = 5;
const JUMP_ROW = 42;
const MISS = 1.5;

const IN_PAGE = () => {
  const ok = () => Promise.resolve('granted');
  if (window.DeviceOrientationEvent) window.DeviceOrientationEvent.requestPermission = ok;
  if (window.DeviceMotionEvent) window.DeviceMotionEvent.requestPermission = ok;
  // kapljica se crta na platnu: njezin zadnji obris zapamti se kad se stvori (Path2D)
  const P = window.Path2D;
  window.Path2D = class extends P {
    constructor(d) {
      super(d);
      if (typeof d !== 'string' || d.length < 200) return;
      const m = /^M(-?[\d.]+) ([\d.]+)/.exec(d);
      if (m && +m[2] > 9 && +m[2] < 18) window.__drop = d;
    }
  };
  const tabs = () => [...document.querySelectorAll('[role="button"]')].filter((e) => { const r = e.getBoundingClientRect(); return r.top > 40 && r.top < 200 && r.height > 25 && r.height < 70 && e.textContent.length > 2; });
  const scroller = (e) => { let n = e; while (n && !(n.scrollWidth > n.clientWidth + 50 && /auto|scroll/.test(getComputedStyle(n).overflowX))) n = n.parentElement; return n; };
  const pager = () => [...document.querySelectorAll('div')].find((d) => { const s = getComputedStyle(d); return /auto|scroll/.test(s.overflowX) && d.scrollWidth > d.clientWidth * 2.5 && d.clientWidth > 200 && d.getBoundingClientRect().height > 200; });
  const drop = () => {
    const el = document.querySelector('svg path[d^="M"][fill]');
    const d = window.__drop || (el && el.closest('div[style*="left"]') ? el.getAttribute('d') : null);
    if (!d) return NaN;
    const n = d.match(/-?\d+(\.\d+)?/g).map(Number);
    let l = Infinity;
    let r = -Infinity;
    for (let i = 0; i < n.length; i += 2) { l = Math.min(l, n[i]); r = Math.max(r, n[i]); }
    return (l + r) / 2;
  };
  // položaj naziva u traci (sredina), neovisno o tome koliko je red odlistan
  const mid = (t) => { const o = t.parentElement.getBoundingClientRect(); const r = t.getBoundingClientRect(); return r.left - o.left + r.width / 2; };
  // red naziva: listanje + ostatak piksela u pomaku sadržaja
  const rowX = (row) => { const t = tabs()[0]; return row.getBoundingClientRect().left - t.getBoundingClientRect().left; };
  window.__traka = (acts, ms, target) => new Promise((res) => {
    const out = [];
    const t0 = performance.now();
    let on = true;
    let row = null;
    const loop = (t) => {
      if (!row && tabs().length) row = scroller(tabs()[0]);
      if (row) out.push([t, rowX(row), drop()]);
      if (on) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    for (const [at, kind, k] of acts) setTimeout(() => {
      if (kind === 'dodir') { tabs()[k].click(); return; }
      const pg = pager();
      const W = pg.clientWidth;
      const x0 = pg.scrollLeft;
      const a0 = performance.now();
      pg.style.scrollSnapType = 'none';
      const st = () => {
        if (window.__stop) { window.__stop = false; pg.style.scrollSnapType = ''; return; }
        const q = Math.min(1, (performance.now() - a0) / 420);
        pg.scrollLeft = x0 + k * W * q * q * (3 - 2 * q);
        if (q < 1) requestAnimationFrame(st);
        else pg.style.scrollSnapType = '';
      };
      requestAnimationFrame(st);
    }, at);
    setTimeout(() => {
      on = false;
      const t = tabs()[target];
      const want = Math.max(0, Math.min(row.scrollWidth - row.clientWidth, mid(t) - row.clientWidth / 2));
      res({ out: out.map(([a, b, c]) => [Math.round(a - t0), Math.round(b * 10) / 10, Math.round(c * 10) / 10]), want, drop: mid(t) });
    }, ms);
  });
};

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const bad = [];
  p.on('pageerror', (e) => bad.push('greška na stranici: ' + e.message));
  await p.addInitScript(IN_PAGE);
  const judge = (name, { out, want, drop }, arrival) => {
    const mine = [];
    const a = out.filter((x) => !Number.isNaN(x[2]));
    const check = (i, back, label) => {
      const v = a.map((x) => x[i]);
      const dir = Math.sign(v[v.length - 1] - v[0]) || 1;
      // vraćanje: koliko je najviše ispod najdalje dosad dosegnute točke
      let far = v[0];
      let worst = 0;
      let jump = 0;
      for (let k = 1; k < v.length; k++) {
        far = dir > 0 ? Math.max(far, v[k]) : Math.min(far, v[k]);
        // (kapljica na kraju smije zanjihati oko cilja: gleda se samo dok je daleko od njega)
        if (i === 1 || Math.abs(v[k] - v[v.length - 1]) > 12) worst = Math.max(worst, (far - v[k]) * dir);
        // (pomak koji se vidi u ovoj sličici izračunat je iz trajanja ove ili prethodne)
        const dt = Math.max(a[k][0] - a[k - 1][0], k > 1 ? a[k - 1][0] - a[k - 2][0] : 0);
        jump = Math.max(jump, Math.abs(v[k] - v[k - 1]) / Math.max(1, dt / 16.7));
      }
      if (worst > back) mine.push(`${label} ide unatrag ${worst.toFixed(0)} px`);
      return { worst, jump, span: Math.abs(v[v.length - 1] - v[0]) };
    };
    if (a.length < 5) mine.push('nema kapljice');
    else {
      const r = check(1, BACK_ROW, 'red naziva');
      const d = check(2, BACK_DROP, 'kapljica');
      if (r.jump > JUMP_ROW) mine.push(`red naziva skoči ${r.jump.toFixed(0)} px u sličici`);
      if (arrival && (r.span > 1 || d.span > 1.5)) mine.push(`pri otvaranju klizi (red ${r.span.toFixed(0)} px, kapljica ${d.span.toFixed(0)} px), a mora odmah biti na mjestu`);
      const e = a[a.length - 1];
      if (Math.abs(e[1] - want) > MISS) mine.push(`red naziva stane ${Math.abs(e[1] - want).toFixed(1)} px od cilja`);
      if (Math.abs(e[2] - drop) > MISS + 1) mine.push(`kapljica stane ${Math.abs(e[2] - drop).toFixed(1)} px od sredine naziva`);
      console.log(`${mine.length ? 'GREŠKA ' : 'u redu '} ${name.padEnd(34)} red ${a[0][1]}→${e[1]} px (unatrag ${r.worst.toFixed(1)}, najbrže ${r.jump.toFixed(0)} px/sličica), kapljica ${a[0][2]}→${e[2]} px (unatrag ${d.worst.toFixed(1)})`);
    }
    if (FULL) console.log('    ' + a.filter((x, i) => !i || Math.abs(x[1] - a[i - 1][1]) > 0.4 || Math.abs(x[2] - a[i - 1][2]) > 0.8).slice(0, 70).map((x) => x.join('/')).join(' '));
    bad.push(...mine.map((m) => `${name}: ${m}`));
  };
  const cdp = await ctx.newCDPSession(p);
  await p.goto(URL);
  await p.waitForTimeout(6500);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 3 });
  // [naziv, radnje (ms, vrsta, naziv ili smjer), trajanje, gdje mora stati]
  const cases = [
    ['dodir na susjednu', [[0, 'dodir', 1]], 1500, 1],
    ['dodir na iduću', [[0, 'dodir', 2]], 1500, 2],
    ['dodir na daleku', [[0, 'dodir', 6]], 1600, 6],
    ['dodir natrag', [[0, 'dodir', 3]], 1600, 3],
    ['povlačenje naprijed', [[0, 'prst', 1]], 1500, 4],
    ['povlačenje natrag', [[0, 'prst', -1]], 1500, 3],
    ['dodir odmah nakon povlačenja', [[0, 'prst', 1], [470, 'dodir', 5]], 1900, 5],
    ['dodir pa odmah drugi dodir', [[0, 'dodir', 4], [180, 'dodir', 2]], 1900, 2],
  ];
  for (const [name, acts, ms, target] of cases) {
    judge(name, await p.evaluate(([a, m, t]) => window.__traka(a, m, t), [acts, ms, target]));
    await p.waitForTimeout(300);
  }
  // otvaranje na zadanoj lekciji: red i kapljica su odmah na svom mjestu (ništa ne klizi iz početka)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await p.goto('about:blank');
  await p.goto(URL + '?t=sorte');
  const open = await p.evaluate(async () => {
    const t0 = performance.now();
    while (!window.__drop && performance.now() - t0 < 8000) await new Promise((r) => requestAnimationFrame(r));
    const n = [...document.querySelectorAll('[role="button"]')].filter((e) => { const r = e.getBoundingClientRect(); return r.top > 40 && r.top < 200 && r.height > 25 && r.height < 70 && e.textContent.length > 2; }).length;
    return window.__traka([], 1500, n - 1);
  });
  judge('otvaranje na zadnjoj', open, true);
  await b.close();
  if (bad.length) { console.log('\nNE VALJA:\n- ' + bad.join('\n- ')); process.exit(1); }
  console.log('\nTraka s lekcijama ide glatko, uvijek ravno prema cilju.');
})();
