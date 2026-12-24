// Puna tema: svaki element s obrubom ima neprozirnu podlogu (u nijansi teme), na svim zaslonima; nijanse ispod vrsta
// vina u postavkama; čitljivost. Testna gradnja (EXPO_PUBLIC_STRESS=1).
// Pokretanje: NODE_PATH=$(npm root -g) node scripts/provjere/puna-tema.js <port> <mapa> [vrsta] [nijansa] [samo zasloni]   (~70 s)
const { chromium, devices } = require('playwright');
const [, , port = 8781, OUT, accent = 'crno', hue, only] = process.argv;
const ONLY = only ? new RegExp(only) : null;
const B = `http://localhost:${port}/batonnage/`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const audit = () => {
  const rgba = (c) => { const m = c.match(/[\d.]+/g).map(Number); return m.length < 4 ? [...m, 1] : m; };
  const lum = (c) => { const f = c.slice(0, 3).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 8 && r.height > 8 && r.right > 0 && r.left < innerWidth && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
  const holes = [], dim = [];
  for (const e of document.querySelectorAll('#root *')) {
    if (!(e instanceof HTMLElement) || !seen(e)) continue;
    const s = getComputedStyle(e);
    const sides = ['Top', 'Left', 'Right', 'Bottom'].filter((k) => parseFloat(s['border' + k + 'Width']) > 0 && rgba(s['border' + k + 'Color'])[3] > 0.05).length;
    if (sides === 4 && rgba(s.backgroundColor)[3] < 1 && !e.querySelector(':scope > div > svg') && !e.closest('[aria-hidden=true]')) holes.push((e.getAttribute('aria-label') || e.innerText || e.className).replace(/\s+/g, ' ').slice(0, 40));
    if (e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) {
      let p = e, bg = null; while (p) { if (p.getAttribute('aria-pressed') === 'true') break; const c = rgba(getComputedStyle(p).backgroundColor); if (c[3] === 1) { bg = c; break; } if (p !== document.body && p.getBoundingClientRect().height < 80 && p.querySelector('svg')) break; p = p.parentElement; }
      if (bg) { const a = lum(rgba(s.color)), b = lum(bg); const k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (k < 4.4) dim.push(e.innerText.slice(0, 30) + ' ' + k.toFixed(1)); }
    }
  }
  return { holes: [...new Set(holes)], dim: [...new Set(dim)] };
};
(async () => {
  const b = await chromium.launch();
  const open = async (path, name, act) => {
    const p = await (await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 })).newPage();
    p.on('pageerror', (e) => { bad++; console.log('GREŠKA', name, e.message.slice(0, 200)); });
    await p.addInitScript(() => { const ok = () => Promise.resolve('granted'); window.DeviceOrientationEvent.requestPermission = ok; window.DeviceMotionEvent.requestPermission = ok; });
    await p.goto(B + path); await wait(6500);
    await p.evaluate(([a, h]) => { const s = window.__bat.useApp.getState(); s.setTraziPlain(false); s.setAccent(a); if (h) s.setAccentHue(h); }, [accent, hue]); await wait(1300);
    if (act) await act(p);
    const r = await p.evaluate(audit); const ok = !r.holes.length && !r.dim.length; if (!ok) bad++;
    console.log(ok ? 'u redu ' : 'GREŠKA ', name, r.holes.length ? 'bez podloge: ' + r.holes.join(' | ') : '', r.dim.length ? 'slabo čitljivo: ' + r.dim.join(' | ') : '');
    if (OUT) await p.screenshot({ path: `${OUT}/${name}.png` });
    await p.context().close();
  };
  const scroll = (p, y) => p.evaluate((y) => { [...document.querySelectorAll('div')].filter((d) => d.scrollHeight > d.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(d).overflowY) && d.getBoundingClientRect().left >= 0 && d.getBoundingClientRect().left < innerWidth).forEach((d) => (d.scrollTop = y)); }, y);
  const settings = async (p) => { await p.getByRole('button', { name: 'Postavke' }).first().tap(); await wait(2600); };
  const jobs = [
    ['podrum', 'postavke-1', async (p) => { await settings(p); await scroll(p, 140); await wait(500); }],
    ['podrum', 'postavke-2', async (p) => { await settings(p); await scroll(p, 760); await wait(500); }],
    ['podrum', 'podrum', async (p) => { await scroll(p, 260); await wait(400); }],
    ['trazi', 'trazi'],
    ['', 'pocetna'],
    ['', 'analiza', async (p) => { await p.getByRole('button', { name: 'Nova analiza' }).first().tap(); await wait(1500); await p.evaluate(() => { const s = window.__bat.useApp.getState(); s.setDraft?.({ type: 'crno' }); }); await wait(900); await scroll(p, 420); await wait(700); }],
    ['skola', 'skola'],
    ['kviz', 'kviz'],
    // stranica vina iz baze, otvoreni filtri, ostale kategorije analize (razina Profesionalac), odabrani i neodabrani odgovori
    ['trazi', 'vino', async (p) => { const id = await p.evaluate(() => window.__bat.useApp.getState().catalog[7].id); await p.goto(B + 'vino/' + encodeURIComponent(id)); await wait(6500); await scroll(p, 260); await wait(500); }],
    ['trazi', 'trazi-sorta', async (p) => { await p.getByRole('button', { name: /^Sorta/ }).first().tap(); await wait(1200); }],
    ['trazi', 'trazi-cijena', async (p) => { await p.getByRole('button', { name: /^Cijena/ }).first().tap(); await wait(1200); }],
    ...[1, 2, 3].map((c) => ['', 'analiza-' + c, async (p) => {
      await p.getByRole('button', { name: 'Nova analiza' }).first().tap(); await wait(1500);
      await p.evaluate(() => window.__bat.useApp.getState().setDraft({ type: 'crno', level: 3 })); await wait(700);
      await p.evaluate((n) => { const el = [...document.querySelectorAll(`[aria-label="${n}"]`)].filter((e) => e.offsetParent !== null).pop(); if (el) el.click(); }, ['Vidno', 'Mirisno', 'Okusno', 'Zaključno'][c]); await wait(1400);
      await scroll(p, 520); await wait(800);
    }]),
  ].filter((j) => !ONLY || ONLY.test(j[1]));
  for (let i = 0; i < jobs.length; i += 3) await Promise.all(jobs.slice(i, i + 3).map((j) => open(...j).catch((e) => { bad++; console.log('GREŠKA', j[1], String(e).slice(0, 200)); })));
  await b.close(); process.exit(bad ? 1 : 0);
})();
