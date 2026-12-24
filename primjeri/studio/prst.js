// Pravi dodiri: biranje naziva, povlačenje klizača, spremanje/učitavanje/brisanje izgleda, skupljanje trake, ponovno učitavanje.
const { chromium } = require('playwright');
const { B, wait } = require('./zajed.js');
const lazna = (kasni) => { // lažna baza artefakta (kasni = koliko ms do odgovora)
  const K = 'lazna-baza'; const cit = () => JSON.parse(localStorage.getItem(K) || '{}'); const sl = [];
  const javi = () => sl.forEach((f) => f({ docs: Object.entries(cit()).map(([id, x]) => ({ id, exists: true, data: () => Object.freeze(x) })) }));
  const pisi = (o) => { localStorage.setItem(K, JSON.stringify(o)); setTimeout(javi, 30); };
  window.claude = { use: () => new Promise((r) => setTimeout(() => r({ collection: () => ({ onSnapshot: (f) => { sl.push(f); setTimeout(javi, 20); }, doc: (id) => ({ set: async (x) => { const o = cit(); o[id] = JSON.parse(JSON.stringify(x)); pisi(o); }, delete: async () => { const o = cit(); delete o[id]; pisi(o); } }) }) }), kasni)) };
};
(async () => {
  const b = await chromium.launch(); let lose = 0;
  const ok = (sto, da, vise = '') => { if (!da) lose++; console.log(da ? '✓' : '✗', sto, vise); };
  const ctx = await b.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(lazna, 14000);
  const p = await ctx.newPage(); p.on('pageerror', (e) => ok('greška na stranici', false, e.message.slice(0, 200)));
  await p.goto(B); await wait(7500);
  const c = await ctx.newCDPSession(p);
  const dod = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const okv = (s) => p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, s);
  const V = () => p.evaluate(() => ({ ...window.__studio.V }));
  const vuci = async (od, doo, n = 16) => { const r = await okv('.st-kliz'); const y = r.y + r.h / 2; await dod('touchStart', r.x + r.w * od, y); for (let i = 1; i <= n; i++) { await dod('touchMove', r.x + r.w * (od + (doo - od) * i / n), y); await wait(16); } return async () => { await dod('touchEnd'); await wait(500); }; };
  const ime = async (t) => { await p.locator('.st-ime', { hasText: new RegExp('^' + t + '$') }).evaluate((e) => e.scrollIntoView({ inline: 'center' })); await p.locator('.st-ime', { hasText: new RegExp('^' + t + '$') }).tap(); await wait(420); };
  // spremanje prije nego što baza odgovori
  await ime('Moji izgledi'); await p.getByRole('button', { name: 'Spremi ovaj izgled' }).tap(); await wait(400);
  ok('spremljeno dok baza još ne odgovara', (await p.locator('.st-izg').allTextContents()).join('|').includes('Izgled 1'), (await p.locator('.st-javi').textContent()));
  for (const [naz, id, od, doo] of [['Boja', 'boja', 0.1, 0.62], ['Veličina slova', 'slova', 0.5, 0.95], ['Zaobljenost', 'zaob', 0.6, 0.15], ['Nepravilnost', 'nepr', 0.02, 0.9], ['Obrub', 'obr', 0.25, 0.7], ['Font naslova', 'fn', 0.02, 0.8], ['Font teksta', 'ft', 0.02, 0.6], ['Ispuna', 'isp', 0.02, 0.9]]) {
    await ime(naz); const prije = (await V())[id];
    const pusti = await vuci(od, doo); await wait(60);
    const usred = await p.evaluate((id) => [window.__studio.V[id], window.__studio.P[id]], id);
    await pusti(); const posl = (await V())[id];
    ok(`povlačenje: ${naz}`, prije !== posl && Math.abs(usred[0] - usred[1]) < Math.abs(usred[0] - prije) * 0.35 + 1, `${prije} → ${posl} (vidi se ${usred[1].toFixed ? usred[1].toFixed(1) : usred[1]})`);
  }
  await p.screenshot({ path: 'prst1.png' });
  const moj = await V();
  await wait(3000); // baza je odgovorila
  ok('izgled spremljen prije baze preselio se u bazu', await p.evaluate(() => !!JSON.parse(localStorage.getItem('lazna-baza') || '{}')['izgled-1'] && localStorage.getItem('studio-predlosci-1') === '[]'));
  await ime('Moji izgledi'); await p.getByRole('button', { name: 'Spremi ovaj izgled' }).tap(); await wait(700);
  const u = await p.evaluate(() => JSON.parse(localStorage.getItem('lazna-baza'))['izgled-2']);
  ok('spremljen u bazu', !!u && Object.keys(moj).every((k) => Math.abs(u.v[k] - moj[k]) < 0.01), u && u.opis.slice(0, 160));
  await p.screenshot({ path: 'prst2.png' });
  await p.locator('.st-izgledi').evaluate((e) => { e.scrollLeft = 0; }); await p.getByRole('button', { name: 'Izgled kakav je sada u aplikaciji' }).tap(); await wait(1800);
  const z = await V(); ok('„Kao sada” vraća sve', z.boja === 36 && z.slova === 10 && z.zaob === 60 && z.nepr === 0 && z.fn === 0 && z.isp === 0);
  await p.getByRole('button', { name: 'Izgled 2', exact: true }).tap(); await wait(1800);
  const m2 = await V(); ok('spremljeni izgled se vrati', Object.keys(moj).every((k) => Math.abs(m2[k] - moj[k]) < 0.01));
  await p.getByRole('button', { name: 'Obriši Izgled 2' }).tap(); await wait(250);
  ok('pita prije brisanja', (await p.locator('.st-kanta').textContent()) === 'Sigurno?');
  await p.locator('.st-kanta').tap(); await wait(600);
  ok('obrisan iz baze', await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('lazna-baza')); return !o['izgled-2'] && !!o['izgled-1']; }));
  // skupljanje: visina aplikacije se mijenja glatko
  await p.evaluate(() => { window.__h = []; const f = () => { { const a = document.getElementById('root').getBoundingClientRect().height; window.__h.push(a); window.__raz = Math.max(window.__raz || 0, Math.abs(a - document.getElementById('st').getBoundingClientRect().top)); } window.__r = requestAnimationFrame(f); }; f(); });
  await p.getByRole('button', { name: 'Sakrij klizač' }).tap(); await wait(1700);
  let hs = await p.evaluate(() => { const h = window.__h; window.__h = []; return h; });
  ok('skupljanje glatko', hs[hs.length - 1] === 628 && Math.max(...hs.slice(1).map((x, i) => Math.abs(x - hs[i]))) < 14, `${hs[0]} → ${hs[hs.length - 1]}, najveći korak ${Math.max(...hs.slice(1).map((x, i) => Math.abs(x - hs[i]))).toFixed(1)} px`);
  await p.screenshot({ path: 'prst3.png' });
  await p.getByRole('button', { name: 'Namjesti izgled' }).tap(); await wait(1700);
  hs = await p.evaluate(() => window.__h); ok('otvaranje glatko', hs[hs.length - 1] === 568 && Math.max(...hs.slice(1).map((x, i) => Math.abs(x - hs[i]))) < 14, `najveći korak ${Math.max(...hs.slice(1).map((x, i) => Math.abs(x - hs[i]))).toFixed(1)} px, sličica ${hs.length}`);
  ok('traka i aplikacija bez razmaka', await p.evaluate(() => window.__raz) < 1.1, String(await p.evaluate(() => window.__raz.toFixed(2))));
  await ime('Boja'); (await vuci(0.3, 0.5))(); await wait(700); const pr = await V();
  await p.reload(); await wait(7000); const nk = await V();
  ok('ostaje nakon ponovnog otvaranja', Object.keys(pr).every((k) => Math.abs(pr[k] - nk[k]) < 0.01));
  await b.close(); console.log(lose ? `PAD (${lose})` : 'PROLAZ');
})();
