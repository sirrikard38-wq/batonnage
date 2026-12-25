// Kategorije u krugu (Ring: nova analiza i stranica vina), pravim dodirima: svako povlačenje mora prijeći točno jednu
// kategoriju, u oba smjera i preko kraja kruga (Zaključno ↔ Vidno), po odgovorima, po vrhu s čašom i po zaglavlju
// analize – i kad sljedeće krene prije nego što se prethodno smiri.
// Zašto: 22. 12. 2026. je na kraju kruga listanje zapelo, pa uspjelo tek iz 2. ili 3. pokušaja. Provjere koje su stranice
// pomicale programski (scrollLeft) to nisu vidjele – treba pravi prst s kratkim razmacima.
// U svakoj sličici se bilježi gdje su stranice: ne smiju skočiti, ići unatrag, ostaviti rupu ni stati između, a visina
// okvira mora biti razmjerna položaju. Izlaz s kodom 1 ako ijedan slučaj ne valja.
// Dijelovi 4 i 5: isti prst u Akademiji, gdje lekcije idu u nizu – s prve se prstom udesno ide natrag, iza zadnje nema ničega.
// Zašto: 22. 12. 2026. na iPhoneu se lekcije uopće nisu dale listati prstom (listanje je tamo vodio sam iOS).
// Pokretanje (STRESS gradnja poslužena na /batonnage/):
//   NODE_PATH=$(npm root -g) node scripts/provjere/krug.js [port] [1 = nizovi u analizi | 2 = posebni slučajevi | 3 = stranica vina | 4 = nizovi u Akademiji | 5 = krajevi i ostalo u Akademiji] [sporo] [webkit] [ispis] [android] [samo=dio naziva]
// (svaki dio ~45 s – mogu ići istodobno, svaki u svojem procesu). `sporo`: procesor 4× sporiji. `webkit`: svi osim 3 u
// WebKitu (pogon Safarija na iPhoneu, vidi webkit.py) – tamo prst šalje događaje iz same stranice. `ispis`: put oko mjesta
// gdje je korak najveći (ms:položaj). `android`: predstavi se kao Android (Pixel) umjesto kao iPhone.
const PORT = process.argv[2] || '8767';
const PART = +(process.argv[3] || 1);
const WEBKIT = process.argv.includes('webkit');
const FULL = process.argv.includes('ispis');
const DEVICE = process.argv.includes('android') ? 'Pixel 7' : 'iPhone 13';
// (samo slučajevi čiji naziv sadrži taj tekst)
const SOME = (process.argv.find((a) => a.startsWith('samo=')) || '').slice(5);
const SLOW = process.argv.includes('sporo') ? 4 : 1;
const BASE = `http://localhost:${PORT}/batonnage`;
const CATS = ['Vidno', 'Mirisno', 'Okusno', 'Zaključno'];

const IN_PAGE = () => {
  const ok = () => Promise.resolve('granted');
  if (window.DeviceOrientationEvent) window.DeviceOrientationEvent.requestPermission = ok;
  if (window.DeviceMotionEvent) window.DeviceMotionEvent.requestPermission = ok;
  const ring = () => [...document.querySelectorAll('[data-ring]')].find((d) => d.offsetParent !== null && d.getBoundingClientRect().width > 200 && getComputedStyle(d).visibility !== 'hidden');
  const scroller = (el) => { let s = el.parentElement; while (s && !/auto|scroll/.test(getComputedStyle(s).overflowY)) s = s.parentElement; return s; };
  const seen = (el) => {
    const o = el.getBoundingClientRect();
    return [...el.children].flatMap((c, k) => { const r = c.getBoundingClientRect(); return r.right < o.left + 0.05 || r.left > o.right - 0.05 ? [] : [[k, (r.left - o.left) / o.width, c.offsetHeight]]; });
  };
  // (bilježi se zadnje u sličici, odmah prije crtanja: sljedeći se rAF prijavi tek nakon crtanja, iza svih ostalih)
  let rec = null;
  const later = new MessageChannel();
  later.port1.onmessage = () => requestAnimationFrame(frame);
  const frame = (t) => {
    if (!rec) return;
    rec.f.push([t, seen(rec.el), rec.el.getBoundingClientRect().height]);
    later.port2.postMessage(0);
  };
  window.__k = {
    ima: () => !!ring(),
    // gdje prst dira: po odgovorima (stranica odlistana da se vide), po vrhu s čašom, po zaglavlju
    mjesto: (gdje) => {
      const el = ring();
      const s = scroller(el);
      s.scrollTop = 0;
      const top = el.getBoundingClientRect().top;
      if (gdje === 'odgovori') s.scrollTop = Math.max(0, top - 330);
      const y = el.getBoundingClientRect().top;
      return Math.round(gdje === 'odgovori' ? y + 90 : gdje === 'nisko' ? 740 : gdje === 'vrh' ? y - 140 : gdje === 'zaglavlje' ? 250 : gdje);
    },
    // (prvi zapis odmah, prije ikakvog dodira: na zauzetom računalu prva sličica zna doći kad stranica već ide)
    snimaj: () => { const el = ring(); rec = { el, f: [[performance.now(), seen(el), el.getBoundingClientRect().height]] }; requestAnimationFrame(frame); },
    stoji: () => { const s = seen(ring()); return s.length === 1 && Math.abs(s[0][1]) < 0.004 ? s[0][0] : -1; },
    // (pričekaj da se stranice smire: na zauzetom računalu klizanje počne kasnije, pa bi presuda pala prije kraja)
    mir: async () => {
      const t0 = performance.now();
      for (let n = 0; n < 4 && performance.now() - t0 < 1500; n = window.__k.stoji() < 0 ? 0 : n + 1) await new Promise((r) => requestAnimationFrame(r));
    },
    odlistano: () => Math.round(scroller(ring()).scrollTop),
    // Akademija: nazivi lekcija u gornjoj traci (Podrum leži ispod nje, pa se traži ono što se stvarno vidi)
    lekcija: (k) => {
      // (na jednoj točki može biti i razmak između dvaju naziva)
      const name = [120, 150, 180, 210, 90].map((x) => document.elementFromPoint(x, window.__k.traka()).closest('[role="button"]')).find(Boolean);
      const all = [...name.parentElement.children].filter((c) => c instanceof HTMLElement);
      if (k === undefined) return all.length;
      all[k].click();
      return all.length;
    },
    traka: () => {
      const s = scroller(ring());
      const r = ring().getBoundingClientRect();
      return Math.round(Math.max(s.getBoundingClientRect().top + 56, r.top) - 27);
    },
    red: () => { let e = document.elementFromPoint(120, window.__k.traka()); while (e && !/auto|scroll/.test(getComputedStyle(e).overflowX)) e = e.parentElement; return Math.round(e.scrollLeft); },
    dodir: (ime) => { const el = [...document.querySelectorAll(`[aria-label="${ime}"]`)].filter((e) => e.offsetParent !== null).pop(); el.click(); },
    // prst iz stranice (WebKit): put je [ms, dx, dy] od mjesta dodira; između točaka ide jednoliko
    prst: (x0, y0, path) => new Promise((res) => {
      const el = document.elementFromPoint(x0, y0);
      const send = (type, x, y) => {
        const e = new Event(type, { bubbles: true, cancelable: true });
        const t = { identifier: 1, target: el, clientX: x, clientY: y, pageX: x, pageY: y, screenX: x, screenY: y, force: 1, radiusX: 8, radiusY: 8 };
        const none = type === 'touchend';
        for (const [k, v] of [['touches', none ? [] : [t]], ['targetTouches', none ? [] : [t]], ['changedTouches', [t]]]) Object.defineProperty(e, k, { value: v });
        el.dispatchEvent(e);
      };
      const t0 = performance.now();
      const end = path[path.length - 1];
      const at = (ms) => { let a = [0, 0, 0]; for (const b of path) { if (ms <= b[0]) { const u = (ms - a[0]) / Math.max(1, b[0] - a[0]); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; } a = b; } return [end[1], end[2]]; };
      send('touchstart', x0, y0);
      const step = () => {
        const ms = performance.now() - t0;
        const [dx, dy] = at(ms);
        send('touchmove', x0 + dx, y0 + dy);
        if (ms < end[0]) requestAnimationFrame(step);
        else { send('touchend', x0 + dx, y0 + dy); res(); }
      };
      requestAnimationFrame(step);
    }),
    // Presuda: put stranica odmotan iz kruga mora završiti točno `delta` kategorija dalje.
    // (`wk`: WebKit vrijeme putanje javlja na cijelu milisekundu, pa visina u brzom klizanju odstupi do ~0,5 % puta; i sličice
    // su mu u ovom okruženju nejednake)
    sud: ({ delta, free, hold, wk, line }) => {
      const f = rec.f;
      rec = null;
      const bad = [];
      const q = [];
      let last = null;
      let hole = 0;
      let off = 0;
      let offAt = '';
      const want = ([, on]) => (on.length < 2 ? on[0][2] : on[0][2] + (on[1][2] - on[0][2]) * (Math.min(1, Math.abs(on[0][1]) / Math.max(0.0001, Math.abs(on[1][1] - on[0][1])))));
      for (let i = 0; i < f.length; i++) {
        const [t, on, h] = f[i];
        if (!on.length || on.length > 2) { bad.push(`vidi se ${on.length} stranica odjednom`); return { bad, info: '' }; }
        if (on.length === 1) hole = Math.max(hole, Math.abs(on[0][1]));
        else hole = Math.max(hole, Math.abs(Math.abs(on[1][1] - on[0][1]) - 1));
        const [k, x] = on.reduce((a, b) => (Math.abs(b[1]) < Math.abs(a[1]) ? b : a));
        let v = k - x;
        if (last !== null && !line) v += Math.round((last - v) / 4) * 4;
        last = v;
        q.push([t, v]);
        // (WebKit pod opterećenjem mjeri putanju sličicu ispred visine, pa se priznaje i visina prethodne)
        const d = Math.min(Math.abs(h - want(f[i])), wk && i ? Math.abs(h - want(f[i - 1])) : 1e9);
        if (d > off) [off, offAt] = [d, `${Math.round(t - f[0][0])}: ${h.toFixed(0)} umjesto ${want(f[i]).toFixed(0)}`];
      }
      // (više mogućih ishoda: prst koji uhvati stranicu u letu vraća je od mjesta na kojem se vidi, pa ovisi o brzini računala)
      const goals = [].concat(delta);
      delta = goals[0];
      const dir = Math.sign(delta) || 1;
      let far = q[0][1];
      let back = 0;
      let jump = 0;
      let at = 0;
      for (let i = 1; i < q.length; i++) {
        far = dir > 0 ? Math.max(far, q[i][1]) : Math.min(far, q[i][1]);
        back = Math.max(back, (far - q[i][1]) * dir);
        const n = Math.max(1, (q[i][0] - q[i - 1][0]) / 16.7, i > 1 ? (q[i - 1][0] - q[i - 2][0]) / 16.7 : 1);
        const s = Math.abs(q[i][1] - q[i - 1][1]) / n;
        if (s > jump) [jump, at] = [s, i];
      }
      const went = q[q.length - 1][1] - q[0][1];
      if (!goals.some((g) => Math.abs(went - g) <= 0.004)) bad.push(`prijeđeno ${went.toFixed(2)} kategorija umjesto ${goals.join(' ili ')}`);
      if (!free && delta && back > 0.01) bad.push(`stranice idu unatrag (${(back * 100).toFixed(0)} % širine)`);
      if (!delta && !free && far - q[0][1] > 0.01) bad.push('stranice se pomaknu, a ne smiju');
      if (jump > (wk ? 0.3 : 0.2)) bad.push(`stranica skoči ${(jump * 100).toFixed(0)} % širine u sličici`);
      // klizanje se mora i zaključiti: živa je samo stranica koja se vidi (22. 12.: u Safariju je znalo ostati otvoreno, jer
      // on vrijeme putanje javlja na cijelu milisekundu – sljedeći potez tada krene s krivog mjesta)
      const live = [...ring().children].flatMap((c, k) => (c.hasAttribute('inert') ? [] : [k]));
      const now = f[f.length - 1][1];
      if (live.length !== 1 || !now.some(([k]) => k === live[0])) bad.push(`klizanje se nije zaključilo (žive stranice: ${live.map((k) => k + 1).join(', ')})`);
      if (hole > 0.006) bad.push(`između stranica je rupa (${(hole * 100).toFixed(1)} % širine)`);
      if (off > (wk ? 20 : 4)) bad.push(`visina okvira odstupi ${off.toFixed(0)} px od položaja`);
      // (hold: od–do ms od početka snimanja prst miruje – stranice se tada ne smiju same pomaknuti)
      if (hold) {
        const s = q.filter(([t]) => t - q[0][0] > hold[0] && t - q[0][0] < hold[1]).map((x) => x[1]);
        const d = Math.max(...s) - Math.min(...s);
        if (d > 0.006) bad.push(`dok prst stoji, stranica se sama pomakne ${(d * 100).toFixed(1)} % širine`);
      }
      const put = q.slice(Math.max(0, at - 7), at + 6).map(([t, v]) => `${Math.round(t - q[0][0])}:${v.toFixed(3)}`).join(' ');
      const end = q.slice(-4).map(([t, v]) => `${Math.round(t - q[0][0])}:${v.toFixed(3)}`).join(' ');
      return { bad, put: `${put} … ${end} | visina ${offAt}`, info: `prijeđeno ${went.toFixed(2)}, najviše ${(jump * 100).toFixed(0)} % širine u sličici, sličica ${q.length}` };
    },
  };
};

// ——— slučajevi: [naziv, mjesto, radnje, koliko kategorija dalje, ostalo] ———
// radnja: { t: ms od početka, x0, path: [[ms, dx, dy] …] } = prst, { t, tap: naziv } = dodir na kategoriju
const flick = (t, dir, ms = 130, dist = 200) => ({ t, x0: dir > 0 ? 300 : 90, path: [[ms, -dir * dist, 6]] });
const row = (dir, n, gap, ms = 130) => Array.from({ length: n }, (_, k) => flick(k * (ms + gap), dir, ms));
const SERIES = [];
for (const place of ['odgovori', 'vrh', 'zaglavlje'])
  for (const gap of [60, 180, 420])
    for (const dir of [1, -1]) SERIES.push([`${place}: 6 povlačenja ${dir > 0 ? 'naprijed' : 'natrag'}, razmak ${gap} ms`, place, row(dir, 6, gap), 6 * dir, {}]);
const SPECIAL = [
  ['polako 25 % pa pusti: vrati se', 'odgovori', [{ t: 0, x0: 300, path: [[500, -106, 0], [700, -106, 0]] }], 0, { free: true }],
  ['polako 45 % pa pusti: ide dalje', 'odgovori', [{ t: 0, x0: 330, path: [[600, -184, 0], [800, -184, 0]] }], 1, {}],
  ['polako 45 % natrag: ide natrag', 'odgovori', [{ t: 0, x0: 60, path: [[600, 184, 0], [800, 184, 0]] }], -1, {}],
  ['zastoj prsta usred puta', 'odgovori', [{ t: 0, x0: 330, path: [[400, -200, 0], [1000, -200, 0], [1100, -240, 0]] }], 1, { hold: [470, 940] }],
  ['naprijed pa se predomisli', 'odgovori', [{ t: 0, x0: 330, path: [[300, -200, 0], [420, -90, 0]] }], 0, { free: true }],
  ['kratak brz potez (45 px)', 'odgovori', [{ t: 0, x0: 250, path: [[70, -45, 2]] }], 1, {}],
  ['kratak brz potez natrag', 'vrh', [{ t: 0, x0: 150, path: [[70, 45, 2]] }], -1, {}],
  ['naprijed, natrag, naprijed, natrag bez čekanja', 'odgovori', [flick(0, 1), flick(200, -1), flick(400, 1), flick(600, -1)], [0, -1], { free: true }],
  ['dva poteza pa natrag jedan', 'vrh', [flick(0, 1), flick(200, 1), flick(420, -1)], [1, 0], { free: true }],
  ['ukoso, više gore-dolje: kategorija ostaje', 'odgovori', [{ t: 0, x0: 250, path: [[200, -60, -120]] }], 0, {}],
  ['odmah nakon zamaha gore-dolje', 'odgovori', [{ t: 0, x0: 200, path: [[110, 0, -110]] }, flick(210, 1)], 1, {}],
  ['dodir na naziv dok stranica još klizi', 'vrh', [flick(0, 1), { t: 230, tap: 2 }], 2, {}],
  ['dodir na staru kategoriju dok je prst šalje dalje', 'vrh', [flick(0, 1), { t: 230, tap: 0 }], 0, { free: true }],
  ['dodir na sljedeću pa povlačenje dalje', 'odgovori', [{ t: 0, tap: 1 }, flick(150, 1)], 2, {}],
  ['prst na ploči i dodir na naziv usred puta', 'odgovori', [{ t: 0, x0: 330, path: [[300, -60, 0], [700, -60, 0]] }, { t: 450, tap: 1 }], 1, { free: true }],
];

// Akademija (niz od 9 lekcija – prva je „Vodič” – `lekcija`: s koje se kreće)
const LEKCIJA = 9;
const L = { line: true };
const SCHOOL = [];
for (const place of ['odgovori', 'nisko'])
  for (const gap of [60, 180, 420])
    for (const dir of [1, -1]) SCHOOL.push([`Akademija, ${place}: 6 povlačenja ${dir > 0 ? 'naprijed' : 'natrag'}, razmak ${gap} ms`, place, row(dir, 6, gap), 6 * dir, { ...L, lekcija: dir > 0 ? 0 : 7 }]);
const LINE = [
  ...SPECIAL.filter((c) => !/vrh|zaglavlje/.test(c[1]) && !/naziv/.test(c[0])).map(([name, place, acts, delta, more], i) => [name, place, acts, delta, { ...more, ...L, ...(i && !/^dodir/.test(name) ? {} : { lekcija: 3 }) }]),
  ['kratak brz potez natrag', 'odgovori', [{ t: 0, x0: 150, path: [[70, 45, 2]] }], -1, L],
  ['po zaglavlju', 60, [flick(0, 1)], 1, { ...L, lekcija: 2 }],
  ['dodir na naziv dok stranica još klizi', 'odgovori', [flick(0, 1), { t: 230, tap: 2 }], 2, L],
  ['dodir na staru lekciju dok je prst šalje dalje', 'odgovori', [flick(0, 1), { t: 230, tap: 0 }], 0, { ...L, free: true }],
  ['zadnja lekcija: ulijevo nema dalje', 'odgovori', [flick(0, 1)], 0, { ...L, lekcija: LEKCIJA - 1 }],
  ['zadnja lekcija: brzo tri puta ulijevo', 'odgovori', row(1, 3, 60), 0, L],
  ['predzadnja: tri poteza stanu na zadnjoj', 'odgovori', row(1, 3, 60), 1, { ...L, lekcija: LEKCIJA - 2 }],
  ['druga: potez usred klizanja stane na prvoj', 'odgovori', [flick(0, -1), { t: 190, x0: 90, path: [[60, 50, 2], [500, 60, 2]] }], -1, { ...L, lekcija: 1 }],
  ['prva lekcija: kratko udesno ostaje', 'odgovori', [{ t: 0, x0: 150, path: [[80, 50, 2]] }], 0, { ...L, lekcija: 0 }],
];

const bad = [];
const report = (name, v) => {
  console.log(`${v.bad.length ? 'GREŠKA ' : 'u redu '} ${name.padEnd(52)} ${v.info}`);
  if (FULL && v.put) console.log('        ' + v.put);
  bad.push(...v.bad.map((m) => `${name}: ${m}`));
};
const finish = () => {
  if (bad.length) {
    console.log('\nNE VALJA:\n- ' + bad.join('\n- '));
    process.exit(1);
  }
  console.log('\nKrug radi: svako povlačenje je točno jedna kategorija.');
};
const lasts = (acts) => Math.max(...acts.map((a) => a.t + (a.path ? a.path[a.path.length - 1][0] : 0)));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function inChromium() {
  const { chromium, devices } = require('playwright');
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices[DEVICE], viewport: { width: 390, height: 844 }, screen: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => bad.push('greška na stranici: ' + e.message));
  await p.addInitScript(IN_PAGE);
  const cdp = await ctx.newCDPSession(p);
  // pravi dodiri, poslani po rasporedu (bez čekanja na odgovor – inače bi prst na sporom stroju usporio)
  const finger = async ({ x0, path }, y0) => {
    const end = path[path.length - 1];
    const at = (ms) => { let a = [0, 0, 0]; for (const q of path) { if (ms <= q[0]) { const u = (ms - a[0]) / Math.max(1, q[0] - a[0]); return [a[1] + (q[1] - a[1]) * u, a[2] + (q[2] - a[2]) * u]; } a = q; } return [end[1], end[2]]; };
    const t0 = Date.now();
    const all = [];
    const send = (type, ms) => {
      const [dx, dy] = at(ms);
      all.push(cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x0 + dx, y: y0 + dy }], timestamp: (t0 + ms) / 1000 }).catch(() => {}));
    };
    send('touchStart', 0);
    const N = Math.max(3, Math.round(end[0] / 12));
    for (let i = 1; i <= N; i++) {
      const due = (end[0] * i) / N;
      const w = t0 + due - Date.now();
      if (w > 0) await wait(w);
      send('touchMove', due);
    }
    send('touchEnd', end[0]);
    await Promise.all(all);
  };
  const play = async ([name, place, acts, delta, more]) => {
    if (more.lekcija !== undefined) await p.evaluate((k) => window.__k.lekcija(k), more.lekcija);
    if (more.lekcija !== undefined) await wait(1000);
    const y = await p.evaluate((g) => window.__k.mjesto(g), place);
    await wait(120);
    const from = await p.evaluate(() => window.__k.stoji());
    if (from < 0) return report(name, { bad: ['prije početka stranica ne stoji'], info: '' });
    await p.evaluate(() => window.__k.snimaj());
    const t0 = Date.now();
    const jobs = acts.map(async (a) => {
      const w = t0 + a.t - Date.now();
      if (w > 0) await wait(w);
      if (a.path) return finger(a, y);
      return p.evaluate(([l, k]) => (k === null ? window.__k.dodir(l) : window.__k.lekcija(k)), [CATS[(from + a.tap) % 4], more.line ? from + a.tap : null]);
    });
    await Promise.all(jobs);
    await wait(900 + (SLOW > 1 ? 500 : 0));
    await p.evaluate(() => window.__k.mir());
    report(name, await p.evaluate((o) => window.__k.sud(o), { delta, ...more }));
  };
  await p.goto(BASE + '/');
  await p.waitForTimeout(7000);
  if (PART === 3) return winePage(p, play, b);
  if (PART >= 4) return school(p, play, finger, b, cdp);
  await p.locator('[aria-label="Nova analiza"]').first().click();
  await p.waitForTimeout(1200);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
  for (const c of (PART === 1 ? SERIES : SPECIAL).filter((x) => x[0].includes(SOME))) await play(c);
  if (PART === 2) await rest(p, finger);
  await b.close();
}

// ono što krug NE smije: potez po odgovoru ne odabire odgovor; listanje gore-dolje radi; lijevi rub je i dalje „natrag”
async function rest(p, finger) {
  const values = () => p.evaluate(() => JSON.stringify(window.__bat.useApp.getState().draft.values));
  let y = await p.evaluate(() => window.__k.mjesto('odgovori'));
  const v0 = await values();
  for (const dy of [0, 60, 120, 180]) { await finger({ x0: 300, path: [[130, -200, 4]] }, y + dy); await wait(700); }
  report('potez preko odgovora ne odabire odgovor', { bad: (await values()) === v0 ? [] : ['odgovor se odabrao'], info: '' });
  await p.evaluate(() => window.__k.mjesto('odgovori'));
  await wait(150);
  const s0 = await p.evaluate(() => window.__k.odlistano());
  await finger({ x0: 200, path: [[250, 3, -160]] }, 700);
  await wait(500);
  const s1 = await p.evaluate(() => window.__k.odlistano());
  report('listanje gore-dolje', { bad: s1 - s0 > 90 ? [] : [`stranica se odlistala samo ${s1 - s0} px`], info: `${s1 - s0} px` });
  // desni rub (na iPhoneu ga vodi aplikacija): jedna kategorija dalje, ne dvije
  y = await p.evaluate(() => window.__k.mjesto('odgovori'));
  const a = await p.evaluate(() => window.__k.stoji());
  await finger({ x0: 384, path: [[150, -210, 4]] }, y);
  await wait(900);
  const c = await p.evaluate(() => window.__k.stoji());
  report('povlačenje s desnog ruba', { bad: c === (a + 1) % 4 ? [] : [`s ${a + 1}. na ${c + 1}.`], info: '' });
  await finger({ x0: 6, path: [[180, 260, 4]] }, y);
  await wait(1200);
  report('povlačenje s lijevog ruba zatvara analizu', { bad: (await p.evaluate(() => window.__k.ima())) ? ['analiza je ostala otvorena'] : [], info: '' });
}

// Akademija: niz lekcija, krajevi niza, traka s nazivima, rubovi zaslona i listanje gore-dolje
async function school(p, play, finger, b, cdp) {
  await p.goto(BASE + '/podrum');
  await p.waitForTimeout(3500);
  await p.locator('[aria-label="Vinska akademija"]').first().click();
  await p.waitForTimeout(2600);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
  const K = (f, a) => p.evaluate(([n, x]) => window.__k[n](x), [f, a]);
  const n = await K('lekcija');
  if (n !== LEKCIJA) report('broj lekcija', { bad: [`nađeno ${n} naziva umjesto ${LEKCIJA}`], info: '' });
  for (const c of (PART === 4 ? SCHOOL : LINE).filter((x) => x[0].includes(SOME))) await play(c);
  if (PART === 4) return b.close();
  // desni rub: jedna lekcija dalje
  await K('lekcija', 2);
  await wait(1100);
  await finger({ x0: 384, path: [[150, -210, 4]] }, 420);
  await wait(900);
  let k = await K('stoji');
  report('povlačenje s desnog ruba', { bad: k === 3 ? [] : [`s 3. na ${k + 1}.`], info: '' });
  // traka s nazivima: vuče je prst, stranice pritom stoje
  const y = await K('traka');
  const r0 = await K('red');
  await finger({ x0: 300, path: [[260, -190, 2]] }, y);
  await wait(900);
  const r1 = await K('red');
  k = await K('stoji');
  report('traka s nazivima ide za prstom', { bad: [...(r1 - r0 > 90 ? [] : [`pomaknula se ${r1 - r0} px`]), ...(k === 3 ? [] : [`stranica otišla na ${k + 1}.`])], info: `${r1 - r0} px` });
  // gore-dolje, pa odmah lijevo-desno usred duge lekcije
  await finger({ x0: 200, path: [[260, 3, -330]] }, 700);
  await wait(700);
  const s1 = await K('odlistano');
  report('listanje gore-dolje', { bad: s1 > 200 ? [] : [`stranica se odlistala samo ${s1} px`], info: `${s1} px` });
  await finger(flick(0, 1), 420);
  await wait(900);
  k = await K('stoji');
  report('potez usred duge lekcije', { bad: k === 4 ? [] : [`s 4. na ${k + 1}.`], info: '' });
  // s prve lekcije prstom udesno: natrag u Podrum (s ostalih ne)
  await K('lekcija', 0);
  await wait(1200);
  await finger(flick(0, -1), 420);
  await wait(1500);
  const path = await p.evaluate(() => location.pathname);
  report('prva lekcija, udesno: natrag u Podrum', { bad: /podrum/.test(path) ? [] : [`ostalo na ${path}`], info: path });
  await b.close();
}

// stranica vina: po vrhu i po stavkama lista se u krug, a po ostatku zaglavlja prst udesno vodi natrag
async function winePage(p, play, b) {
  const id = await p.evaluate(() => window.__bat.DEMO_WINES[0].id);
  await p.goto(BASE + '/vino/' + id);
  await p.waitForTimeout(6500);
  for (const place of ['odgovori', 'vrh'])
    for (const gap of [60, 300])
      for (const dir of [1, -1]) await play([`vino, ${place}: 6 povlačenja ${dir > 0 ? 'naprijed' : 'natrag'}, razmak ${gap} ms`, place, row(dir, 6, gap), 6 * dir, {}]);
  for (const c of SPECIAL.slice(0, 5)) await play(['vino: ' + c[0], ...c.slice(1)]);
  await play(['vino: prst udesno po nazivu ne lista kategorije', 200, [{ t: 0, x0: 90, path: [[130, 40, 2]] }], 0, {}]);
  await b.close();
}

// Isti slučajevi u WebKitGTK-u: prst šalje događaje iz stranice, a svaki sljedeći korak pročita presudu prethodnog.
async function inWebKit() {
  const { spawnSync } = require('child_process');
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'krug-'));
  const school = PART >= 4;
  const cases = (PART === 1 ? SERIES : PART === 4 ? SCHOOL : PART === 5 ? LINE : SPECIAL).filter((c) => !/razmak 420|zamaha/.test(c[0]) && c[0].includes(SOME));
  const steps = [school ? { url: BASE + '/skola', wait: 8, js: `(${IN_PAGE})(); 1` } : { url: BASE + '/', wait: 8, js: `(${IN_PAGE})(); document.querySelector('[aria-label="Nova analiza"]').click(); 1`, after: 4 }];
  for (const [, place, acts, delta, more] of cases) {
    const js = `(async () => {
      const K = window.__k;
      if (${JSON.stringify(more.lekcija ?? null)} !== null) { K.lekcija(${more.lekcija ?? 0}); await new Promise((r) => setTimeout(r, 1000)); }
      const y = K.mjesto(${JSON.stringify(place)});
      await new Promise((r) => setTimeout(r, 120));
      const from = K.stoji(); const cats = ${JSON.stringify(CATS)};
      if (from < 0) return { bad: ['prije početka stranica ne stoji'], info: '' };
      K.snimaj();
      await Promise.all(${JSON.stringify(acts)}.map(async (a) => { await new Promise((r) => setTimeout(r, a.t)); if (a.path) await K.prst(a.x0, y, a.path); else if (${!!more.line}) K.lekcija(from + a.tap); else K.dodir(cats[(from + a.tap) % 4]); }));
      await new Promise((r) => setTimeout(r, 1100));
      await K.mir();
      return K.sud(${JSON.stringify({ delta, ...more, wk: true })});
    })()`;
    steps.push({ wait: 0.05, js: `window.__v = 'nije stiglo'; ${js}.then((r) => { window.__v = JSON.stringify(r); }, (e) => { window.__v = 'GREŠKA ' + e + ' ' + (e && e.stack); }); 1`, after: (lasts(acts) + 2000 + (more.lekcija === undefined ? 0 : 1000)) / 1000 });
    steps.push({ wait: 0.05, js: `'PRESUDA ' + window.__v`, max: 20000 });
  }
  fs.writeFileSync(path.join(dir, 'koraci.json'), JSON.stringify(steps));
  const r = spawnSync('xvfb-run', ['-a', '-s', '-screen 0 1024x1000x24', '/usr/bin/python3.12', path.join(__dirname, 'webkit.py'), path.join(dir, 'koraci.json'), dir], {
    env: { ...process.env, WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', WEBKIT_DISABLE_COMPOSITING_MODE: '1' },
    encoding: 'utf8',
    timeout: 170000,
    maxBuffer: 1 << 26,
  });
  const got = (r.stdout || '').split('\n').filter((l) => l.includes('js -> PRESUDA ')).map((l) => l.split('PRESUDA ')[1]);
  cases.forEach(([name], i) => {
    let v;
    try {
      v = JSON.parse(got[i]);
    } catch {
      v = { bad: [`nema odgovora (${got[i] || (r.stderr || '').slice(0, 300)})`], info: '' };
    }
    report(name, v);
  });
  fs.rmSync(dir, { recursive: true });
}

(WEBKIT ? inWebKit : inChromium)().then(finish);
