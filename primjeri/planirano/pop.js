// node pop.js <mapa> <scene> <radnje>: svaka sličica zaslona s vlastitim satom (16,7 ms), za traženje naglih promjena
const { chromium } = require('playwright'); const fs = require('fs');
const [, , MAPA, SC = '1', RADNJE = 'otvori,zatvori'] = process.argv; fs.mkdirSync(MAPA, { recursive: true });
const N = { otvori: 58, zatvori: 58, spremi: 112, nova: 96, makni: 50, vrati: 50, obrisi: 50, vratiK: 60, premjesti: 112, dodajO: 96 };
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), p = await ctx.newPage(), g = [];
  p.on('pageerror', (e) => g.push(e.message.slice(0, 160)));
  await p.addInitScript(() => { let red = [], t = 1000; window.requestAnimationFrame = (f) => { red.push(f); return red.length; }; window.__korak = (n = 1) => { for (let i = 0; i < n; i++) { t += 1000 / 60; const r = red; red = []; r.forEach((f) => f(t)); } }; });
  for (const sc of SC.split(',')) {
    await p.goto('about:blank'); await p.goto('http://localhost:8799/#' + sc); await p.waitForFunction(() => window.__plan); for (let i = 0; i < 14; i++) { await p.evaluate(() => window.__korak(6)); await p.waitForTimeout(30); }
    for (const r0 of RADNJE.split(',')) { const tiho = r0[0] === '-', r = r0.replace('-', ''); // „-radnja” = bez slika
      await p.evaluate((r) => { const q = window.__plan, A = q.A, M = q.M, V = (id) => VINO[id]; if (r === 'otvori') q.otvori('k3'); if (r === 'zatvori') q.zatvori(); if (r === 'spremi') q.spremi(V(M.ladica[0]), 'k2'); if (r === 'dodajO') q.spremi(V(M.ladica[0]), 'k3'); if (r === 'makni') q.makniVino(M.kat.find((k) => k.id === 'k3').vina[1]); if (r === 'vrati' || r === 'vratiK') [...document.querySelectorAll('.sloj:not(.odlazi) button')].find((b) => /Vrati/.test(b.textContent)).click(); if (r === 'obrisi') q.obrisiKat('k3'); if (r === 'nova') { q.naPlus(); const i = document.getElementById('ime'); if (i) i.value = 'Ljeto'; if (i) i.dispatchEvent(new Event('input', { bubbles: true })); q.gotovoIme(); } if (r === 'premjesti') q.spremi(V(M.kat.find((k) => k.id === 'k1').vina[0]), 'k4'); void A; }, r);
      if (tiho) { await p.evaluate((n) => window.__korak(n), N[r]); await p.waitForTimeout(30); } else for (let i = 0; i < N[r]; i++) { await p.evaluate(() => window.__korak(1)); await p.screenshot({ path: `${MAPA}/${String(sc).padStart(2, '0')}-${r}-${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 88, clip: { x: 0, y: 60, width: 390, height: 590 } }); }
      await p.evaluate(() => window.__korak(50));
    }
  }
  console.log(g.length ? [...new Set(g)] : 'greške: []'); await b.close();
})();
