// Akademija, gornja traka s lekcijama: kapljica i red naziva idu ravno prema cilju. U svakoj sličici se bilježi gdje su,
// a provjera pada ako se vrate unatrag, skoče ili ne stignu točno na odabrani naziv.
// Zašto: 22. 12. 2026. traka se nakon svakog povlačenja na tren vratila na staru lekciju pa opet naprijed (red naziva
// 97 px u jednoj sličici), a na svaki dodir skočila naprijed pa natrag. Broj sličica je pritom bio uredan (60 u sekundi),
// pa mjerenje brzine takvu grešku ne vidi – treba gledati put.
// Slučajevi: otvaranje na zadanoj lekciji (sve je odmah na mjestu), dodir na susjednu, na daleku i natrag, povlačenje
// naprijed i natrag, dodir usred povlačenja, dva brza dodira. Na dodir se na zaslonu smiju vidjeti samo stara i
// odabrana stranica (ne i one između), a stranice ne smiju ni skočiti ni se zamijeniti usred zaslona – i u Akademiji i
// kod kategorija u novoj analizi.
// Izlaz s kodom 1 ako ijedan ne valja.
// Pokretanje (STRESS gradnja poslužena na /batonnage/):
//   NODE_PATH=$(npm root -g) node scripts/provjere/traka.js [port] [1 = Akademija | 2 = analiza | 0 = oboje] [webkit | ispis]
// (svaka ~45 s – mogu ići istodobno, svaka u svojem procesu). `webkit`: isto u WebKitu (pogon Safarija na iPhoneu, vidi
// webkit.py); tamo se klizanje i „magnetno” poravnanje ponašaju drugačije nego u Chromiumu.
const PORT = process.argv[2] || '8767';
const ONLY = +(process.argv[3] || 0);
const WEBKIT = process.argv.includes('webkit');
const FULL = process.argv.includes('ispis');
const BASE = `http://localhost:${PORT}/batonnage`;
const URL = `${BASE}/skola`;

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
  // (Ring.tsx: stranice su djeca okvira, svaka na svom mjestu)
  const ring = () => [...document.querySelectorAll('[data-ring]')].find((d) => d.offsetParent !== null && d.getBoundingClientRect().height > 200);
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
  // (red je sa svake strane za `pad` širi od svojeg mjesta, da val u obrubu ne bude odrezan)
  const pad = (row) => parseFloat(getComputedStyle(row.firstElementChild).paddingLeft) || 0;
  const rowX = (row) => { const t = tabs()[0]; return row.getBoundingClientRect().left + pad(row) - t.getBoundingClientRect().left; };
  // stranice koje se vide: [stranica, lijevi rub u širinama]
  const pagesOn = (pg) => {
    const o = pg.getBoundingClientRect();
    return [...pg.children].flatMap((c, k) => {
      const r = c.getBoundingClientRect();
      if (r.right < o.left + 3 || r.left > o.right - 3 || getComputedStyle(c).visibility === 'hidden') return [];
      return [[k, (r.left - o.left) / o.width]];
    });
  };
  // prst koji povuče stranicu (k = 1 naprijed, −1 natrag), pa je pusti
  const finger = (k) => {
    const x0 = 195 + 120 * k;
    const y0 = 420;
    const el = document.elementFromPoint(x0, y0);
    const send = (type, x) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      const t = { identifier: 1, target: el, clientX: x, clientY: y0, pageX: x, pageY: y0, screenX: x, screenY: y0, force: 1, radiusX: 8, radiusY: 8 };
      const none = type === 'touchend';
      for (const [n, v] of [['touches', none ? [] : [t]], ['targetTouches', none ? [] : [t]], ['changedTouches', [t]]]) Object.defineProperty(e, n, { value: v });
      el.dispatchEvent(e);
    };
    const t0 = performance.now();
    send('touchstart', x0);
    const st = () => {
      const q = Math.min(1, (performance.now() - t0) / 300);
      const x = x0 - k * 240 * q;
      send('touchmove', x);
      if (q < 1) requestAnimationFrame(st);
      else send('touchend', x);
    };
    requestAnimationFrame(st);
  };
  // dodiri na nazive kategorija (analiza): bilježi samo stranice
  window.__stranice = (acts, ms) => new Promise((res) => {
    const out = [];
    let on = true;
    const pg = ring();
    const loopF = (t) => { out.push([t, NaN, NaN, pagesOn(pg)]); if (on) requestAnimationFrame(loopF); };
    // (stanje prije prvog dodira mora biti u zapisu)
    loopF(performance.now());
    for (const [at, label] of acts) setTimeout(() => [...document.querySelectorAll(`[aria-label="${label}"]`)].filter((e) => e.offsetParent !== null).pop().click(), at + 60);
    setTimeout(() => { on = false; res({ rec: out }); }, ms + 60);
  });
  window.__lekcija = () => tabs().length;
  // put za ispis: samo sličice u kojima se nešto pomaknulo
  window.__put = (rec) => rec.filter((x, i) => !i || Math.abs(x[1] - rec[i - 1][1]) > 0.4 || Math.abs(x[2] - rec[i - 1][2]) > 0.8 || JSON.stringify(x[3]) !== JSON.stringify(rec[i - 1][3]))
    .slice(0, 80).map((x) => [Math.round(x[0]), x[1], x[2], x[3].map(([k, v]) => `${k + 1}@${v.toFixed(2)}`).join('+')].filter((v) => !Number.isNaN(v)).join('/')).join(' ');
  window.__traka = (acts, ms, target) => new Promise((res) => {
    const out = [];
    const t0 = performance.now();
    let on = true;
    let row = null;
    const loop = (t) => {
      if (!row && tabs().length) row = scroller(tabs()[0]);
      const pg = ring();
      if (row) out.push([t, rowX(row), drop(), pg ? pagesOn(pg) : []]);
      if (on) requestAnimationFrame(loop);
    };
    loop(t0);
    for (const [at, kind, k] of acts) setTimeout(() => {
      if (kind === 'dodir') tabs()[k].click();
      else finger(k);
    }, at + 60);
    setTimeout(() => {
      on = false;
      const t = tabs()[target];
      const want = Math.max(0, Math.min(row.scrollWidth - row.clientWidth, mid(t) - row.clientWidth / 2 + pad(row)));
      res({ rec: out.map(([a, b, c, s]) => [Math.round(a - t0), Math.round(b * 10) / 10, Math.round(c * 10) / 10, s]), want, drop: mid(t) });
    }, ms + 60);
  });
};

// slučajevi kao izraz koji se izvodi u stranici: { v: presuda, put: zapis puta }
const wrap = (call, opts) => `${call}.then((r) => ({ v: window.__sud(r, ${JSON.stringify(opts)}), put: window.__put(r.rec) }))`;
const schoolJs = ([, acts, ms, target, allowed, free]) => wrap(`window.__traka(${JSON.stringify(acts)}, ${ms}, ${target})`, { tabs: true, free, allowed, target });
const openingJs = () => wrap(`(${OPENING})()`, { tabs: true, arrival: true });
const reviewJs = ([, acts, target, allowed]) => wrap(`window.__stranice(${JSON.stringify(acts.map(([t, k]) => [t, CATS[k]]))}, ${acts.length > 1 ? 1800 : 1300})`, { allowed, target });

// Presuda o jednom slučaju (izvodi se u stranici, da WebKit vrati samo kratak odgovor).
const JUDGE = ({ rec, want, drop }, { tabs, arrival, free, allowed, target }) => {
  // granice: vraćanje unatrag (px; opruga kapljice na kraju smije malo zanjihati), brzina reda (px u 1/60 s), promašaj
  // cilja, najveći pomak stranice u 1/60 s (dio širine)
  const BACK_ROW = 1.5;
  const BACK_DROP = 5;
  const JUMP_ROW = 42;
  const MISS = 1.5;
  const JUMP_PAGE = 0.4;
  const bad = [];
  let info = '';
  // (pomak koji se vidi u ovoj sličici izračunat je iz trajanja ove ili prethodne)
  const steps = (a, i) => Math.max(1, Math.max(i ? a[i][0] - a[i - 1][0] : 0, i > 1 ? a[i - 1][0] - a[i - 2][0] : 0) / 16.7);
  if (tabs) {
    const a = rec.filter((x) => !Number.isNaN(x[2]) && x[2] !== null);
    if (a.length < 5) return { bad: ['nema kapljice'], info };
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
        jump = Math.max(jump, Math.abs(v[k] - v[k - 1]) / steps(a, k));
      }
      if (worst > back && !free) bad.push(`${label} ide unatrag ${worst.toFixed(0)} px`);
      return { worst, jump, span: Math.abs(v[v.length - 1] - v[0]) };
    };
    const r = check(1, BACK_ROW, 'red naziva');
    const d = check(2, BACK_DROP, 'kapljica');
    if (r.jump > JUMP_ROW) bad.push(`red naziva skoči ${r.jump.toFixed(0)} px u sličici`);
    if (arrival && (r.span > 1 || d.span > 3)) bad.push(`pri otvaranju klizi (red ${r.span.toFixed(0)} px, kapljica ${d.span.toFixed(0)} px), a mora odmah biti na mjestu`);
    const e = a[a.length - 1];
    if (Math.abs(e[1] - want) > MISS) bad.push(`red naziva stane ${Math.abs(e[1] - want).toFixed(1)} px od cilja`);
    if (Math.abs(e[2] - drop) > MISS + 1) bad.push(`kapljica stane ${Math.abs(e[2] - drop).toFixed(1)} px od sredine naziva`);
    info = `red ${a[0][1]}→${e[1]} px (unatrag ${r.worst.toFixed(1)}, najbrže ${r.jump.toFixed(0)} px/sličica), kapljica ${a[0][2]}→${e[2]} px (unatrag ${d.worst.toFixed(1)})`;
  }
  if (allowed) {
    // stranice: vide se samo dopuštene, svaka klizi bez skoka, dolazi i odlazi preko ruba, a na kraju stoji točno ciljna
    const extra = new Set();
    const flip = new Set();
    let jump = 0;
    for (let i = 0; i < rec.length; i++) {
      const now = rec[i][3];
      const was = i ? rec[i - 1][3] : now;
      const edge = Math.max(0.3, 0.95 - JUMP_PAGE * steps(rec, i));
      for (const [k, x] of now) {
        if (!allowed.includes(k)) extra.add(k);
        const old = was.find((q) => q[0] === k);
        if (old) jump = Math.max(jump, Math.abs(x - old[1]) / steps(rec, i));
        else if (Math.abs(x) < edge) flip.add(`${k + 1}. se pojavi`);
      }
      for (const [k, x] of was) if (Math.abs(x) < edge && !now.some((q) => q[0] === k)) flip.add(`${k + 1}. nestane`);
    }
    if (flip.size) bad.push(`stranica iskoči usred zaslona (${[...flip].join(', ')})`);
    if (extra.size) bad.push(`na tren se vidi stranica koja nije ni stara ni odabrana (${[...extra].map((k) => k + 1).join(', ')}.)`);
    if (jump > JUMP_PAGE) bad.push(`stranica skoči ${(jump * 100).toFixed(0)} % širine u sličici`);
    const end = rec[rec.length - 1][3];
    if (end.length !== 1 || end[0][0] !== target || Math.abs(end[0][1]) > 0.004) bad.push(`na kraju ne stoji odabrana stranica (${JSON.stringify(end)})`);
    info += `${info ? ', ' : ''}stranica najviše ${(jump * 100).toFixed(0)} % širine/sličica`;
  }
  return { bad, info };
};

// Akademija: [naziv, radnje (ms, vrsta, naziv ili smjer), trajanje, gdje mora stati, stranice koje se smiju vidjeti,
// slobodan put (dva dodira u suprotnim smjerovima: kapljica se smije vratiti)]
const SCHOOL = [
  ['dodir na susjednu', [[0, 'dodir', 1]], 1300, 1, [0, 1]],
  ['dodir na iduću', [[0, 'dodir', 2]], 1300, 2, [1, 2]],
  ['dodir na daleku', [[0, 'dodir', 6]], 1500, 6, [2, 6]],
  ['dodir natrag na daleku', [[0, 'dodir', 3]], 1500, 3, [6, 3]],
  ['povlačenje naprijed', [[0, 'prst', 1]], 1400, 4, [3, 4]],
  ['povlačenje natrag', [[0, 'prst', -1]], 1400, 3, [4, 3]],
  ['dodir dok se povlačenje dovršava', [[0, 'prst', 1], [470, 'dodir', 6]], 1800, 6, [3, 4, 6]],
  ['dodir čim prst pusti (natrag)', [[0, 'prst', -1], [330, 'dodir', 1]], 2000, 1, [6, 5, 1]],
  ['dodir pa odmah drugi natrag', [[0, 'dodir', 4], [150, 'dodir', 0]], 1900, 0, [1, 4, 0], true],
  ['dva dodira prije nego što krene', [[0, 'dodir', 5], [25, 'dodir', 2]], 1600, 2, [0, 5, 2], true],
  ['dodir pa natrag na istu', [[0, 'dodir', 5], [30, 'dodir', 2]], 1500, 2, [2, 5], true],
  ['dva brza dodira, suprotni smjer', [[0, 'dodir', 5], [130, 'dodir', 0]], 1900, 0, [2, 5, 0], true],
  ['dva brza dodira, drugi između', [[0, 'dodir', 7], [150, 'dodir', 4]], 2300, 4, [0, 7, 4], true],
];
// analiza: [naziv, dodiri (ms, kategorija), kategorija na kraju, kategorije koje se smiju vidjeti]
const CATS = ['Vidno', 'Mirisno', 'Okusno', 'Zaključno'];
const REVIEW = [
  ['analiza: susjedna', [[0, 1]], 1, [0, 1]],
  ['analiza: suprotna', [[0, 3]], 3, [1, 3]],
  ['analiza: preko kraja kruga', [[0, 0]], 0, [3, 0]],
  ['analiza: suprotna (2)', [[0, 2]], 2, [0, 2]],
  ['analiza: suprotna preko kraja', [[0, 0]], 0, [2, 0]],
  ['analiza: dva brza dodira', [[0, 2], [130, 1]], 1, [0, 2, 1]],
  ['analiza: dva brza, isti smjer', [[0, 2], [130, 3]], 3, [1, 2, 3]],
  ['analiza: dva prije nego što krene', [[0, 1], [25, 0]], 0, [3, 1, 0]],
  ['analiza: dva brza, drugi kasnije', [[0, 2], [260, 3]], 3, [0, 2, 3]],
  ['analiza: pa natrag na istu', [[0, 1], [40, 3]], 3, [3, 1]],
  ['analiza: natrag na istu usred puta', [[0, 1], [170, 3]], 3, [3, 1]],
];
// otvaranje na zadanoj lekciji: red i kapljica su odmah na svom mjestu (ništa ne klizi iz početka)
const OPENING = async () => {
  const t0 = performance.now();
  while (!window.__drop && performance.now() - t0 < 8000) await new Promise((r) => requestAnimationFrame(r));
  return window.__traka([], 1400, window.__lekcija() - 1);
};

const bad = [];
const report = (name, v) => {
  console.log(`${v.bad.length ? 'GREŠKA ' : 'u redu '} ${name.padEnd(34)} ${v.info}`);
  bad.push(...v.bad.map((m) => `${name}: ${m}`));
};
const finish = () => {
  if (bad.length) {
    console.log('\nNE VALJA:\n- ' + bad.join('\n- '));
    process.exit(1);
  }
  console.log('\nSve ide glatko, uvijek ravno prema cilju.');
};

async function inChromium() {
  const { chromium, devices } = require('playwright');
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => bad.push('greška na stranici: ' + e.message));
  await p.addInitScript(IN_PAGE);
  await p.addInitScript(`window.__sud = ${JUDGE};`);
  const cdp = await ctx.newCDPSession(p);
  const slow = (rate) => cdp.send('Emulation.setCPUThrottlingRate', { rate });
  const run = async (name, js) => {
    const { v, put } = await p.evaluate(js);
    report(name, v);
    if (FULL) console.log('    ' + put);
    await p.waitForTimeout(250);
  };
  if (ONLY !== 2) {
    await p.goto(URL);
    await p.waitForTimeout(6500);
    await slow(3);
    for (const c of SCHOOL) await run(c[0], schoolJs(c));
    await slow(1);
    await p.goto('about:blank');
    await p.goto(URL + '?t=sorte');
    await run('otvaranje na zadnjoj', openingJs());
  }
  if (ONLY !== 1) {
    await p.goto(BASE + '/');
    await p.waitForTimeout(7000);
    await p.locator('[aria-label="Nova analiza"]').first().click();
    await p.waitForTimeout(6000);
    await slow(2);
    for (const c of REVIEW) await run(c[0], reviewJs(c));
  }
  await b.close();
}

// Isti slučajevi u WebKitGTK-u (webkit.py): svaki korak pokrene slučaj, a sljedeći pročita presudu.
async function inWebKit() {
  const { spawnSync } = require('child_process');
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'traka-'));
  const prep = `(${IN_PAGE})(); window.__sud = ${JUDGE}; 1`;
  const names = [];
  const steps = [];
  const add = (name, js, ms) => {
    names.push(name);
    steps.push({ wait: 0.25, js: `window.__v = 'nije stiglo'; (${js}).then((r) => { window.__v = JSON.stringify(r); }, (e) => { window.__v = 'GREŠKA ' + e; }); 1`, after: ms / 1000 + 0.25 });
    steps.push({ wait: 0.05, js: `'PRESUDA ' + window.__v`, max: 20000 });
  };
  if (ONLY !== 2) {
    steps.push({ url: URL, wait: 8, js: prep });
    for (const c of SCHOOL) add(c[0], schoolJs(c), c[2]);
    steps.push({ url: URL + '?t=sorte', wait: 0.6, js: prep });
    add('otvaranje na zadnjoj', openingJs(), 9500);
  }
  if (ONLY !== 1) {
    steps.push({ url: BASE + '/', wait: 8, js: prep + `; document.querySelector('[aria-label="Nova analiza"]').click(); 1`, after: 6 });
    for (const c of REVIEW) add(c[0], reviewJs(c), c[1].length > 1 ? 1800 : 1300);
  }
  fs.writeFileSync(path.join(dir, 'koraci.json'), JSON.stringify(steps));
  const r = spawnSync('xvfb-run', ['-a', '-s', '-screen 0 1024x1000x24', '/usr/bin/python3.12', path.join(__dirname, 'webkit.py'), path.join(dir, 'koraci.json'), dir], {
    env: { ...process.env, WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', WEBKIT_DISABLE_COMPOSITING_MODE: '1' },
    encoding: 'utf8',
    timeout: 110000,
    maxBuffer: 1 << 26,
  });
  const got = (r.stdout || '').split('\n').filter((l) => l.includes('js -> PRESUDA ')).map((l) => l.split('PRESUDA ')[1]);
  names.forEach((name, i) => {
    let a;
    try {
      a = JSON.parse(got[i]);
    } catch {
      a = { v: { bad: [`nema odgovora (${got[i] || (r.stderr || '').slice(0, 200)})`], info: '' }, put: '' };
    }
    report(name, a.v);
    if (FULL) console.log('    ' + a.put);
  });
  fs.rmSync(dir, { recursive: true });
}

(WEBKIT ? inWebKit : inChromium)().then(finish);
