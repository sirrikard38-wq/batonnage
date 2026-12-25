// Mjesta na kojima se u kodu nešto prebaci (npr. ispuna preko pola): vidi li se skok dok se klizač pomakne za mrvicu?
// JS sat stoji, pa se pozadine ne miču. node prag.js [zaslon…]
// Veličina i razmak pomiču cijeli zaslon za djelić piksela, pa se korak od zadane vrijednosti uspoređuje s jednakim korakom usred raspona.
const { chromium } = require('playwright');
const { B, wait, Z, zad } = require('./zajed.js');
const { png, raz } = require('./slika.js');
const PAR = [['ispuna 50', { isp: 49.8 }, { isp: 50.2 }], ['ispuna 0', { isp: 0 }, { isp: 0.5 }], ['zaobljenost dolje', { zaob: 60 }, { zaob: 59.4 }], ['zaobljenost gore', { zaob: 60 }, { zaob: 60.6 }], ['nepravilnost', { nepr: 0 }, { nepr: 0.6 }], ['obrub', { obr: 1 }, { obr: 1.04 }], ['veličina', { vel: 100 }, { vel: 100.4 }, { vel: 104 }, { vel: 104.4 }], ['pozadina tamnije', { poz: 100 }, { poz: 99.4 }], ['pozadina svjetlije', { poz: 100 }, { poz: 100.6 }], ['boja pozadine', { bpoz: 0 }, { bpoz: 0.3 }], ['boja', { boja: 36 }, { boja: 36.3 }], ['sjaj', { sjaj: 100 }, { sjaj: 101 }], ['razmak', { raz: 100 }, { raz: 101 }, { raz: 110 }, { raz: 111 }], ['debljina', { deb: 0 }, { deb: 2 }]];
(async () => {
  const b = await chromium.launch(); let lose = 0, i = 0;
  const red = process.argv.length > 2 ? process.argv.slice(2) : ['analiza', 'trazi', 'postavke', 'nova2', 'vino', 'kviz'];
  const radnik = async () => { while (i < red.length) {
    const ime = red[i++], isp = [];
    const p = await (await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' })).newPage();
    await p.clock.install(); await p.goto(B + Z[ime][0]); await wait(6500); if (Z[ime][1]) await Z[ime][1](p); await wait(500);
    await p.clock.pauseAt(Date.now() + 3600000).catch(() => {});
    const post = async (v, ms) => { await p.evaluate((v) => window.__studio.postavi(v), { ...zad, ...v }); for (let t = 0; t < ms; t += 50) await p.clock.runFor(50); };
    for (const [n, A, C, A2, C2] of PAR) {
      if (ime === 'postavke' && n === 'ispuna 50') continue; // preko pola se u postavkama oznaka prebaci s „Prozirna” na „Puna”, kao kad se dodirne
      let mjera = 0;
      if (A2) { await post(A2, 400); await wait(60); const m1 = png(await p.screenshot()); await p.evaluate((v) => window.__studio.postavi(v), C2); await p.clock.runFor(34); await wait(40); const m2 = png(await p.screenshot()); await p.clock.runFor(200); await wait(40); mjera = 1.6 * Math.max(raz(m1, m2).n, raz(m2, png(await p.screenshot())).n); }
      await post(A, 400); await wait(60); const s0 = png(await p.screenshot()); await p.clock.runFor(34); const s1 = png(await p.screenshot());
      await p.evaluate((v) => window.__studio.postavi(v), C); await p.clock.runFor(34); await wait(40); const s2 = png(await p.screenshot());
      await p.clock.runFor(200); await wait(40); const s3 = png(await p.screenshot());
      const sum = raz(s0, s1), k = raz(s1, s2), k2 = raz(s2, s3);
      if (Math.max(k.n, k2.n) > Math.max(sum.n * 2, mjera) + 0.25) { lose++; isp.push(`${n}: ${k.n.toFixed(2)} % / ${k2.n.toFixed(2)} % (šum ${sum.n.toFixed(2)}) na ${k.n > k2.n ? k.g : k2.g}`); if (process.env.SLIKE) for (const [j, s] of [[1, s1], [2, s2]]) require('fs').writeFileSync(`prag-${ime}-${n.replace(/ /g, '-')}-${j}.raw`, s.o); }
    }
    console.log(`${ime}: ${isp.length ? '\n   ' + isp.join('\n   ') : 'bez skoka'}`);
    await p.context().close();
  } };
  await Promise.all([radnik(), radnik()]); await b.close(); console.log(lose ? `PAD (${lose})` : 'PROLAZ');
})();
