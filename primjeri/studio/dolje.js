// Niži dijelovi stranica: node dolje.js <mapa> <š> <v> '<json>' zaslon:pomak …
const { chromium } = require('playwright');
const fs = require('fs');
const { B, wait, Z } = require('./zajed.js');
const [, , mapa = 'd', W = 390, H = 664, vr = '{}', ...kojih] = process.argv;
(async () => {
  fs.mkdirSync(mapa, { recursive: true });
  const b = await chromium.launch();
  const po = {}; for (const k of kojih) { const [i, y] = k.split(':'); (po[i] = po[i] || []).push(+y); }
  const red = Object.keys(po); let i = 0;
  const radnik = async () => { while (i < red.length) {
    const ime = red[i++];
    const p = await (await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true })).newPage();
    p.on('pageerror', (e) => console.log(ime, 'GREŠKA', e.message.slice(0, 200)));
    await p.goto(B + Z[ime][0]); await wait(7500);
    if (Z[ime][1]) await Z[ime][1](p);
    await p.evaluate((v) => window.__studio.postavi(v), JSON.parse(vr)); await wait(1500);
    for (const y of po[ime]) {
      await p.evaluate((y) => { const s = [...document.querySelectorAll('#root div')].filter((e) => { if (e.scrollHeight < e.clientHeight + 100 || !/auto|scroll/.test(getComputedStyle(e).overflowY)) return false; const r = e.getBoundingClientRect(); return r.width > 250 && Math.abs(r.left) < 30 && r.height > 200 && document.elementsFromPoint(195, 300).some((x) => e.contains(x)); }).sort((a, b) => b.scrollHeight - a.scrollHeight)[0]; if (s) s.scrollTop = y; return s && s.scrollHeight; }, y);
      await wait(1900);
      await p.screenshot({ path: `${mapa}/${ime}-${y}.png` });
    }
    await p.context().close();
  } };
  await Promise.all([radnik(), radnik(), radnik()]); await b.close(); console.log('slike u', mapa);
})();
