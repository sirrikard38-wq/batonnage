// Kad nestane zadnja započeta analiza: gibaju li se čaše i natpisi glatko (svaka sličica)
const { chromium } = require('playwright');
const { wait } = require('./zajed.js');
const [, , adresa = 'http://localhost:8795/', W = 390, H = 844] = process.argv;
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: true, isMobile: true })).newPage();
  p.on('pageerror', (e) => console.log('GREŠKA', e.message.slice(0, 300)));
  await p.goto(adresa); await wait(7500);
  await p.evaluate(() => { const s = window.__bat.useApp.getState(); window.__bat.useApp.setState({ drafts: [] }); if (window.__studio) window.__studio.postavi({ plut: 0 }); });
  await wait(2500);
  const kanta = await p.evaluate(() => { const e = [...document.querySelectorAll('#root [aria-label]')].filter((x) => /^Obriši započetu/.test(x.getAttribute('aria-label')) && x.getClientRects().length)[0]; if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  if (!kanta) { console.log('nema kante'); return b.close(); }
  await wait(400); const k2 = await p.evaluate(() => { const e = [...document.querySelectorAll('#root [aria-label]')].filter((x) => /^Obriši započetu/.test(x.getAttribute('aria-label')) && x.getClientRects().length)[0]; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await p.touchscreen.tap(k2[0], k2[1]); await wait(1200); await p.screenshot({ path: 'za-' + W + '.png' }); await wait(6000);
  const l = await p.evaluate(() => new Promise((ok) => {
    const nadi = (t) => [...document.querySelectorAll('#root [dir=auto]')].filter((e) => e.textContent === t && e.getClientRects().length).pop();
    const N = nadi('Nova analiza'), S = nadi('Skeniraj') || nadi('Slikaj etiketu');
    const sc = (() => { for (let q = N; q; q = q.parentElement) if (/auto|scroll/.test(getComputedStyle(q).overflowY)) return q; })();
    const out = [], t0 = performance.now();
    const kor = () => { const n = N.getBoundingClientRect(), s = S.getBoundingClientRect(); out.push([Math.round(performance.now() - t0), +s.top.toFixed(1), +n.top.toFixed(1), Math.round(sc.scrollTop), sc.scrollHeight]); performance.now() - t0 < 4800 ? requestAnimationFrame(kor) : ok(out); }; kor();
  }));
  let mS = 0, mN = 0, kad = 0; for (let i = 1; i < l.length; i++) { const k = Math.max(1, (l[i][0] - l[i - 1][0]) / 16.7); const a = Math.abs(l[i][1] - l[i - 1][1]) / k, c = Math.abs(l[i][2] - l[i - 1][2]) / k; if (Math.max(a, c) > Math.max(mS, mN)) kad = l[i][0]; mS = Math.max(mS, a); mN = Math.max(mN, c); }
  console.log(`${W}×${H}: Skeniraj ${l[0][1]} → ${l[l.length - 1][1]} (najveći korak ${mS.toFixed(1)}), Nova analiza ${l[0][2]} → ${l[l.length - 1][2]} (najveći korak ${mN.toFixed(1)}), u ${kad} ms; skrol ${l[0][3]}/${l[0][4]} → ${l[l.length - 1][3]}/${l[l.length - 1][4]}`);
  const pr = []; for (let i = 1; i < l.length; i++) if (Math.abs(l[i][2] - l[i - 1][2]) > 0.05 || Math.abs(l[i][1] - l[i - 1][1]) > 0.05) pr.push(l[i].slice(0, 3).join(' ')); console.log('  pomak:', pr.length, 'sličica', pr.slice(0, 4).join(' | '), '…', pr.slice(-3).join(' | '));
  await b.close();
})();
