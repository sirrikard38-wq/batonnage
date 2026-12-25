// Vidi li se svaka stvar na svakom zaslonu? Razlika slike između najmanje i najveće vrijednosti (bez pozadine koja se sama miče).
const { chromium } = require('playwright');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const [, , PUT = '', IZ = 'okvir/u'] = process.argv;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 711 }, hasTouch: true, isMobile: true });
  const p = await ctx.newPage(); await p.goto('http://localhost:8795/' + PUT); await wait(8500);
  await p.evaluate(() => { const s = window.__studio; s.postavi({ plut: 0 }); });
  await p.addStyleTag({ content: 'canvas{visibility:hidden!important}' });
  const slika = async () => (await p.screenshot({ type: 'png' })).toString('base64');
  await p.evaluate(() => { window.__raz = async (a, b) => { const uc = async (x) => { const i = new Image(); i.src = 'data:image/png;base64,' + x; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height - 128).data; }; const A = await uc(a), B = await uc(b); let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60) n++; return (400 * n / A.length).toFixed(2); }; });
  const STO = { boja: [36, 205], jac: [0, 100], svj: [35, 92], bslova: [0, 100], bpoz: [0, 60], poz: [30, 160], fn: [0, 13], ft: [0, 6], slova: [-15, 35], deb: [-200, 300], vel: [85, 120], zaob: [0, 100], nepr: [0, 100], obr: [0, 4], isp: [0, 100], sjaj: [0, 300], raz: [40, 200] };
  const z0 = await slika(); await wait(700); const z1 = await slika();
  const red = ['(samo od sebe) ' + (await p.evaluate(([a, b]) => window.__raz(a, b), [z0, z1]))];
  for (const [k, [a, c]] of Object.entries(STO)) {
    const zad = await p.evaluate((k) => window.__studio.V[k], k);
    await p.evaluate(([k, a]) => window.__studio.postavi({ [k]: a }), [k, a]); await wait(600); const s1 = await slika();
    await p.evaluate(([k, a]) => window.__studio.postavi({ [k]: a }), [k, c]); await wait(600); const s2 = await slika();
    red.push(k + ' ' + (await p.evaluate(([a, b]) => window.__raz(a, b), [s1, s2])));
    await p.evaluate(([k, a]) => window.__studio.postavi({ [k]: a }), [k, zad]); await wait(350);
  }
  console.log(('/' + PUT).padEnd(8), red.join(' | '));
  await b.close();
})();
