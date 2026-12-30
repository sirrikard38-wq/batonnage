// node radnje.js <scene> [š] [v]: pravi dodiri – povlačenje, spremanje, nova, premještanje, micanje, vraćanje, brisanje, preimenovanje
const { chromium } = require('playwright');
const [, , SC = '1,2,3', W = 390, H = 844] = process.argv;
(async () => {
  const b = await chromium.launch(); let pad = 0;
  const jedna = async (sc) => {
    const ctx = await b.newContext({ viewport: { width: +W, height: +H }, hasTouch: true, isMobile: true, locale: 'hr-HR' }), p = await ctx.newPage(), g = [], out = [];
    p.on('pageerror', (e) => g.push(e.message.slice(0, 200)));
    await p.goto('http://localhost:8799/#' + sc); await p.waitForFunction(() => window.__plan); await p.waitForTimeout(700);
    const c = await ctx.newCDPSession(p), t = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    const dodir = async (x, y) => { await t('touchStart', x, y); await p.waitForTimeout(40); await t('touchEnd'); await p.waitForTimeout(60); };
    const mj = (id) => p.evaluate((id) => { const A = window.__plan.A, z = document.getElementById('crtez').getBoundingClientRect(), k = id === '+' ? A.plus : A.kat.find((k) => k.id === id && !k.brise), m = k.G; return [z.left + m.x + m.w / 2, z.top + m.y + m.h / 2]; }, id);
    const u = (id) => p.evaluate((id) => window.__plan.M.kat.find((k) => k.id === id)?.vina.join(), id), lad = () => p.evaluate(() => window.__plan.M.ladica.join());
    const gumb = async (t) => { const l = p.locator(`#ladica .sloj:not(.odlazi) button:has-text("${t}"), #glava .sloj:not(.odlazi) button:has-text("${t}")`).first(); const q = await l.boundingBox({ timeout: 2500 }); await dodir(q.x + q.width / 2, q.y + q.height / 2); };
    const znak = async (s) => { const q = await p.locator(`.sloj:not(.odlazi) button[aria-label="${s}"]`).first().boundingBox({ timeout: 2500 }); await dodir(q.x + q.width / 2, q.y + q.height / 2); };
    const ok = (ime, u) => { out.push((u ? 'ok ' : 'PAD ') + ime); if (!u) pad++; };
    const povuci = async (id) => { const [x, y] = await mj(id), q = await p.locator('#ladica .sloj:not(.odlazi)').boundingBox(), X = 44, Y = q.y + 40; await t('touchStart', X, Y); for (let i = 1; i <= 12; i++) { await t('touchMove', X + ((x - X) * i) / 12, Y + ((y + 44 - Y) * i) / 12); await p.waitForTimeout(16); } await t('touchEnd'); };
    try {
      await povuci('k1'); await p.waitForTimeout(2400); ok('povlačenje u Bijelo', (await u('k1')).endsWith('grk'));
      await gumb('Spremi'); await p.waitForTimeout(350); const [x2, y2] = await mj('k2'); await dodir(x2, y2); await p.waitForTimeout(2400); ok('Spremi pa dodir', (await u('k2')).endsWith('rose'));
      await povuci('+'); await p.waitForTimeout(700); const ima = await p.evaluate(() => document.activeElement && document.activeElement.id); ok('povlačenje na Novu traži naziv', ima === 'ime'); await p.keyboard.type('Ljeto na moru'); await gumb('Gotovo'); await p.waitForTimeout(3000); ok('novo ime i vino u njoj', (await p.evaluate(() => { const k = window.__plan.M.kat.at(-1); return k.ime + ':' + k.vina.join(); })) === 'Ljeto na moru:muskat');
      const [x3, y3] = await mj('k3'); await dodir(x3, y3); await p.waitForTimeout(1300); ok('otvaranje', (await p.evaluate(() => window.__plan.A.otv)) === 'k3');
      const r = await p.locator('.kat[aria-label^="Za zimu"] .red').nth(1).boundingBox(); await dodir(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(400); ok('odabir vina', (await p.evaluate(() => window.__plan.A.vino)) === 'frankovka');
      await gumb('Premjesti'); await p.waitForTimeout(1300); const [x4, y4] = await mj('k4'); await dodir(x4, y4); await p.waitForTimeout(2400); ok('premještanje', (await u('k4')) === 'pjenusac,frankovka' && (await u('k3')) === 'babic,merlot,prosek');
      const [x5, y5] = await mj('k3'); await dodir(x5, y5); await p.waitForTimeout(1300); const r2 = await p.locator('.kat[aria-label^="Za zimu"] .red').nth(1).boundingBox(); await dodir(r2.x + r2.width / 2, r2.y + r2.height / 2); await p.waitForTimeout(400); await znak('Makni vino'); await p.waitForTimeout(900); ok('micanje', (await u('k3')) === 'babic,prosek' && (await lad()).startsWith('merlot')); await gumb('Vrati'); await p.waitForTimeout(900); ok('Vrati vino', (await u('k3')) === 'babic,merlot,prosek');
      await znak('Preimenuj'); await p.waitForTimeout(400); await p.keyboard.type('Zima'); await gumb('Gotovo'); await p.waitForTimeout(500); ok('preimenovanje', (await p.evaluate(() => window.__plan.M.kat[2].ime)) === 'Zima');
      await znak('Obriši potkategoriju'); await p.waitForTimeout(1200); ok('brisanje', !(await u('k3')) && (await p.evaluate(() => window.__plan.M.kat.length)) === 4); await gumb('Vrati'); await p.waitForTimeout(1200); ok('Vrati potkategoriju', (await p.evaluate(() => window.__plan.M.kat[2].ime + window.__plan.M.kat[2].vina.length)) === 'Zima3');
      const kraj = await p.evaluate(() => ({ zrak: document.getElementById('zrak').childElementCount, n: document.querySelectorAll('.kat:not(.plus)').length, slojeva: document.querySelectorAll('.sloj').length })); ok('ništa nije ostalo u zraku', kraj.zrak === 0 && kraj.n === 5 && kraj.slojeva === 2);
    } catch (e) { pad++; out.push('STALO ' + e.message.split('\n')[0].slice(0, 160)); }
    if (g.length) pad++; const lose = out.filter((x) => !x.startsWith('ok')); console.log(sc, lose.length ? lose.join(' | ') : `sve ${out.length} ok`, g.length ? [...new Set(g)] : ''); await ctx.close();
  };
  await Promise.all(SC.split(',').map(jedna)); console.log(pad ? 'PADOVA: ' + pad : 'SVE U REDU'); await b.close();
})();
