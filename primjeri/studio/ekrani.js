// Slike zaslona s zadanim vrijednostima: node ekrani.js <mapa> <š> <v> '<json>' [zaslon…]
const { chromium } = require('playwright');
const fs = require('fs');
const [, , mapa = 'e', W = 390, H = 664, vr = '{}', ...kojih] = process.argv;
const B = 'http://localhost:8795/';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tap = (p, ime) => p.getByRole('button', { name: ime }).first().tap();
const Z = {
  analiza: ['', null], trazi: ['trazi', null], podrum: ['podrum', null],
  postavke: ['podrum', async (p) => { await tap(p, 'Postavke'); await wait(2600); }],
  nova: ['', async (p) => { await tap(p, 'Nova analiza'); await wait(1500); await p.evaluate(() => window.__bat.useApp.getState().setDraft({ type: 'crno', level: 3 })); await wait(1200); }],
  nova2: ['', async (p) => { await p.evaluate(() => window.__bat.useApp.getState().setDraft({ level: 3 })); await tap(p, /^Nastavi analizu/); await wait(1800); await p.evaluate(() => { const s = [...document.querySelectorAll('div')].filter((e) => e.scrollHeight > e.clientHeight + 200 && getComputedStyle(e).overflowY !== 'visible' && e.getClientRects().length && e.getBoundingClientRect().left >= 0 && e.getBoundingClientRect().left < 200).pop(); if (s) s.scrollTop = 520; }); await wait(900); }],
  akademija: ['skola', null], kviz: ['kviz', null],
  vino: ['vino/demo-plavac', null]
};
(async () => {
  fs.mkdirSync(mapa, { recursive: true });
  const b = await chromium.launch();
  const red = kojih.length ? kojih : Object.keys(Z);
  let i = 0;
  const radnik = async () => {
    while (i < red.length) {
      const ime = red[i++];
      const p = await (await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true })).newPage();
      p.on('pageerror', (e) => console.log(ime, 'GREŠKA', e.message.slice(0, 200)));
      await p.goto(B + Z[ime][0]); await wait(7800);
      if (Z[ime][1]) await Z[ime][1](p);
      await p.evaluate((v) => window.__studio.postavi(v), JSON.parse(vr)); await wait(2200);
      await p.screenshot({ path: `${mapa}/${ime}.png` });
      await p.context().close();
    }
  };
  await Promise.all([radnik(), radnik(), radnik()]);
  await b.close();
  console.log('slike u', mapa);
})();
