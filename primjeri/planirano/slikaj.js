// node slikaj.js <mapa> <š> <v> <scene zarezom> <stanja zarezom: pregled,otv:k3,let:k1:350,nova:600,biraj,vino:k1:posip>
const { chromium } = require('playwright'); const fs = require('fs');
const [, , OUT = 's', W = 390, H = 844, SC = '3', ST = 'pregled,otv:k3', DPR = 2] = process.argv;
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await chromium.launch(), g = [];
  const ctx = await b.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: +DPR, hasTouch: true, isMobile: true, locale: 'hr-HR' });
  const radi = async (sc) => {
    const p = await ctx.newPage(); p.on('pageerror', (e) => g.push(sc + ': ' + e.message.slice(0, 260))); p.on('console', (m) => { if (m.type() === 'error') g.push(sc + ': ' + m.text().slice(0, 200)); });
    await p.goto('http://localhost:8799/#' + sc); await p.waitForFunction(() => window.__plan, null, { timeout: 15000 }); await p.waitForTimeout(900);
    for (const s of ST.split(',')) {
      const [v, a, c] = s.split(':');
      await p.evaluate(([v, a, c]) => { const q = window.__plan; if (v === 'otv') q.otvori(a); if (v === 'let') { q.zatvori(); q.spremi(q.M.ladica[0] && VINO[q.M.ladica[0]], a); } if (v === 'nova') { q.zatvori(); q.naPlus(); } if (v === 'biraj') { q.zatvori(); q.pocniBirati(VINO[q.M.ladica[0]]); } if (v === 'vino') { if (q.A.otv !== a) q.otvori(a); setTimeout(() => { q.A.vino = c; q.prikazi(); }, 500); } if (v === 'ime') { const u = document.getElementById('ime'); u.value = a; u.dispatchEvent(new Event('input')); } if (v === 'gotovo') q.gotovoIme(); if (v === 'zatvori') q.zatvori(); if (v === 'puno') { const I = ['Bijelo za ljetne večeri', 'Za roštilj s ekipom iz škole', 'Zima', 'Poklon za Anu i Ivana', 'Pjenušci', 'WWWWWWWWWWWWWWWWWWWWWWWW', 'Đurđevac i Žumberak', 'Uz ribu', 'Kad dođe zet', 'Čuvati do 2035.', 'Istra']; const L = VINA.map((x) => x.id); q.M.kat.length = 0; I.forEach((ime, i) => q.M.kat.push({ id: 'n' + (i + 1), ime: ime.slice(0, 24), vina: i === 2 ? L.splice(0, 12) : L.splice(0, i % 3 === 0 ? 1 : 0) })); q.M.ladica.length = 0; q.M.ladica.push(...L); q.uskladi(true); q.prikazi(); } if (v === 'sva') { const L = VINA.map((x) => x.id); q.M.kat.forEach((k, i) => { k.vina = i ? [] : L.slice(); }); q.M.ladica.length = 0; q.uskladi(true); q.prikazi(); } if (v === 'dno') document.getElementById('lista').scrollTop = 1e5; }, [v, a, c]);
      const ms = v === 'let' ? +c || 400 : v === 'nova' ? +a || 1300 : v === 'puno' ? 2600 : 1300; await p.waitForTimeout(ms); await p.screenshot({ path: `${OUT}/${String(sc).padStart(2, '0')}-${s.replace(/[:]/g, '_')}.png` });
    }
    await p.close();
  };
  const L = SC.split(','); for (let i = 0; i < L.length; i += 3) await Promise.all(L.slice(i, i + 3).map((x) => radi(x).catch((e) => g.push(x + ' STALO ' + e.message.slice(0, 160)))));
  console.log('greške:', JSON.stringify([...new Set(g)])); await b.close();
})();
