// Pitanje „Koje je ovo vino?” nakon skeniranja (components/ScanPopup, store/scan). Testna gradnja (EXPO_PUBLIC_STRESS=1).
// NODE_PATH=$(npm root -g) node koje-vino.js <port> <mapa> <dio> …
//  1 [širina visina]    svi zasloni × slova 0/10/35 % × jezik, najdulji nazivi iz baze: ništa ne prelazi karticu ni zaslon, tekst nije odrezan
//  2                    glatkoća: predstava → pitanje → gašenje, kadar po kadar (kartica bez skoka, sadržaj se zamijeni samo dok se ne vidi)
//  3 <foto> [tijek…]    stvarno skeniranje etikete s koje nije jasno koje je vino: analiza, analizaNe, trazi, traziNe, uAnalizi, odlazak
const { chromium, devices } = require('playwright');
const [, , port = 8783, dir = '.', part = '1', ...rest] = process.argv;
const URL0 = `http://localhost:${port}/batonnage/`;
let bad = 0;
const ok = (what, c, extra = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'PAD '} ${what} ${extra}`); };
async function open(b, w = 390, h = 844, dpr = 1) {
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  const p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', (e) => p.errs.push(e.message.slice(0, 160)));
  p.on('filechooser', (f) => (p.chooser = f));
  await p.addInitScript(() => { sessionStorage.setItem('bt-skip-intro', '1'); window.DeviceOrientationEvent.requestPermission = undefined; });
  await p.goto(URL0); await p.waitForTimeout(3500);
  await p.waitForFunction(() => window.__bat.useApp.getState().catalog.length > 0, null, { timeout: 10000 });
  await p.evaluate(() => window.__bat.useApp.setState({ hints: false }));
  return p;
}
const three = () => {
  const c = window.__bat.useApp.getState().catalog; const by = (f) => c.slice().sort((a, b) => f(b) - f(a))[0];
  // najdulji naziv, najdulja vinarija i najdulja riječ
  return [by((w) => w.name.length), by((w) => (w.producer || '').length), by((w) => Math.max(...w.name.split(' ').map((x) => x.length)))];
};

async function izgled(b) {
  const sizes = rest.length ? [[+rest[0], +rest[1]]] : [[320, 568], [390, 844], [430, 932]];
  await Promise.all(sizes.map(async ([w, h]) => {
    const p = await open(b, w, h);
    for (const lang of ['hr', 'en']) for (const s of [0, 10, 35]) for (const n of [1, 3]) {
      await p.evaluate(([l, k]) => { window.__bat.useApp.setState({ lang: l, textScale: k }); window.__bat.useScan.setState({ on: true, photo: null, step: 'read', ask: null }); }, [lang, s]);
      await p.waitForTimeout(500);
      await p.evaluate(`window.__bat.useScan.setState({ ask: (${three})().slice(0, ${n}) })`);
      await p.waitForTimeout(1100);
      const r = await p.evaluate(() => {
        const card = document.querySelector('[data-scan=card]'); const c = card.getBoundingClientRect(); const out = [];
        const list = [...card.querySelectorAll('*')].find((e) => /auto|scroll/.test(getComputedStyle(e).overflowY)); const l = list.getBoundingClientRect();
        for (const e of card.querySelectorAll('*')) {
          if (e.closest('svg')) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
          if (r.left < c.left - 1 || r.right > c.right + 1) out.push('preko ruba: ' + (e.textContent || e.tagName).slice(0, 30));
          if (e.childElementCount === 0 && e.textContent && (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible')) out.push('odrezano: ' + e.textContent.slice(0, 40));
        }
        const btn = [...card.querySelectorAll('[role=button]')].at(-1).getBoundingClientRect(); const head = card.querySelector('[role=heading]').getBoundingClientRect();
        return { c: [c.left, c.top, c.right, c.bottom].map(Math.round), btn: [btn.top, btn.bottom].map(Math.round), head: [head.top, head.bottom].map(Math.round), list: [l.top, l.bottom].map(Math.round), roll: list.scrollHeight - list.clientHeight, out: [...new Set(out)].slice(0, 4), vh: innerHeight, vw: innerWidth };
      });
      const fine = r.c[0] >= 0 && r.c[2] <= r.vw && r.c[1] >= 0 && r.c[3] <= r.vh && r.btn[1] <= r.c[3] && r.btn[0] >= r.list[1] && r.head[1] <= r.list[0] && r.head[0] >= r.c[1] && !r.out.length;
      ok(`${w}×${h} ${lang} ${s} % ${n} vina`, fine, fine ? (r.roll > 1 ? `(lista se ${r.roll} px)` : '') : JSON.stringify(r));
      if (n === 3 || s === 35) await p.screenshot({ path: `${dir}/kv-${w}-${lang}-${s}-${n}.png` });
      await p.evaluate(() => window.__bat.useScan.setState({ on: false })); await p.waitForTimeout(450);
    }
    if (p.errs.length) ok('greške', false, p.errs.join(' | ')); await p.context().close();
  }));
}

async function glatko(b) {
  const p = await open(b);
  const rec = (what, ms) => p.evaluate(([w, t]) => new Promise((done) => {
    const out = []; const t0 = performance.now();
    if (w === 'pitaj') window.__bat.useScan.setState({ ask: window.__three }); else window.__bat.useScan.setState({ on: false });
    const go = () => {
      const card = document.querySelector('[data-scan=card]'); const now = performance.now() - t0;
      if (card) { const r = card.getBoundingClientRect(); const box = card.firstElementChild.firstElementChild; let o = 1; for (let e = card; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; out.push({ t: Math.round(now), y: +r.top.toFixed(1), h: +r.height.toFixed(1), in: +(+getComputedStyle(box).opacity).toFixed(2), all: +o.toFixed(2), q: !!card.querySelector('[role=heading]') }); }
      else out.push({ t: Math.round(now), gone: true });
      if (now < t) requestAnimationFrame(go); else done(out);
    };
    requestAnimationFrame(go);
  }), [what, ms]);
  await p.evaluate(`window.__three = (${three})().slice(0, 2)`);
  await p.evaluate(() => window.__bat.useScan.setState({ on: true, photo: null, step: 'read', ask: null })); await p.waitForTimeout(1500);
  const a = await rec('pitaj', 1300);
  const jump = Math.max(...a.slice(1).map((x, i) => Math.abs(x.h - a[i].h) / Math.max(1, (x.t - a[i].t) / 16.7)));
  const swap = a.findIndex((x) => x.q);
  ok('kartica se rasteže bez skoka', jump < 40, `najviše ${jump.toFixed(1)} px po kadru, visina ${a[0].h} → ${a.at(-1).h}`);
  ok('sadržaj se zamijeni dok se ne vidi', swap > 0 && a[swap].in <= 0.06 && a[swap - 1].in <= 0.12, `vidljivost ${a[swap - 1]?.in} → ${a[swap]?.in} nakon ${a[swap]?.t} ms`);
  ok('prozor pritom ne trepne', a.every((x) => x.all > 0.98));
  ok('na kraju se pitanje potpuno vidi', a.at(-1).in === 1);
  const z = await rec('gasi', 700); const last = z.filter((x) => !x.gone);
  ok('pitanje stoji dok se prozor gasi', last.every((x) => x.q && Math.abs(x.h - a.at(-1).h) < 1));
  ok('prozor se gasi postupno', last.slice(1).every((x, i) => last[i].all - x.all < 0.35), `${last.length} kadrova`);
  if (p.errs.length) ok('greške', false, p.errs.join(' | '));
  await p.context().close();
}

async function tijek(b, foto, name) {
  const p = await open(b); const t = (s, c, e) => ok(`${name}: ${s}`, c, e);
  const st = () => p.evaluate(() => { const s = window.__bat.useApp.getState(); return { path: location.pathname.replace('/batonnage', '') || '/', open: s.reviewOpen, wine: s.draft.wineId, info: s.draft.info, year: s.draft.year, photo: !!s.draft.photo, scan: !!s.scanPhoto, scanFor: s.scanFor, q: s.search.f?.name, popup: !!document.querySelector('[data-scan=card]'), ask: window.__bat.useScan.getState().ask?.map((w) => w.id) }; });
  const tab = async (n) => { await p.locator(`[aria-label="${n}"]`).first().tap(); await p.waitForTimeout(1300); };
  if (/trazi/.test(name) || name === 'odlazak') await tab('TRAŽI');
  if (name === 'uAnalizi') { await p.getByRole('button', { name: 'Nova analiza' }).first().tap(); await p.waitForTimeout(1800); }
  await p.locator('[role=button][aria-label="Skeniraj"],[role=button][aria-label="Slikaj etiketu"]').locator('visible=true').last().tap(); await p.waitForTimeout(500);
  const t0 = Date.now(); await p.chooser.setFiles(foto);
  await p.waitForFunction(() => window.__bat.useScan.getState().ask, null, { timeout: 30000 }).catch(() => {});
  const s0 = await st(); t('pitanje se pojavilo', !!s0.ask, `nakon ${((Date.now() - t0) / 1000).toFixed(1)} s, ponuđeno ${s0.ask?.length}`); if (!s0.ask) return p.context().close();
  await p.waitForTimeout(1000); const rows = p.locator('[data-scan=card] [role=button]'); const n = await rows.count(); t('gumbi: vina i „Nijedno od ovih”', n === s0.ask.length + 1, `(${n})`);
  if (name === 'odlazak') { await p.goBack().catch(() => {}); await p.waitForTimeout(700); }
  const none = /Ne$/.test(name); const r = await rows.nth(none ? n - 1 : 0).boundingBox();
  await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(40); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); // i drugi dodir, dok se gasi
  await p.waitForTimeout(2600); const s = await st(); await p.screenshot({ path: `${dir}/kv-${name}.png` });
  t('prozor se ugasio', !s.popup);
  if (name === 'analiza') t('analiza odabranog vina sa slikom i berbom s etikete', s.open && s.photo && s.wine === s0.ask[0], `${s.wine} berba ${s.year}`);
  if (name === 'analizaNe') t('nova analiza s nazivom s etikete, bez vina iz baze', s.open && s.photo && s.wine === 'new' ? true : s.open && s.photo && !/^off-/.test(s.wine), JSON.stringify([s.wine, s.info, s.year]));
  if (name === 'trazi') t('otvorena stranica odabranog vina', s.path === '/vino/' + s0.ask[0] && s.scan && s.scanFor === s0.ask[0], s.path);
  if (name === 'traziNe') t('traži se po nazivu s etikete', s.path === '/trazi' && s.scan && !s.scanFor && !!s.q, s.q);
  if (name === 'uAnalizi') t('ista analiza povezana s odabranim vinom', s.open && s.photo && s.wine === s0.ask[0], `${s.wine} berba ${s.year}`);
  if (name === 'odlazak') t('nakon odlaska se ništa ne otvori', !s.popup && !/vino/.test(s.path) && !s.scan, JSON.stringify([s.path, s.scan]));
  if (p.errs.length) t('greške', false, p.errs.join(' | '));
  await p.context().close();
}

(async () => {
  const b = await chromium.launch();
  if (part === '1') await izgled(b);
  if (part === '2') await glatko(b);
  if (part === '3') { const [foto, ...names] = rest; await Promise.all((names.length ? names : ['analiza', 'analizaNe', 'trazi', 'traziNe', 'uAnalizi', 'odlazak']).map((n) => tijek(b, foto, n).catch((e) => ok(n, false, String(e).slice(0, 300))))); }
  await b.close(); console.log(bad ? `NEUSPJELO ${bad}` : 'SVE U REDU');
})();
