// Skeniranje sa svih strana (oponašan iPhone): mobitelovo pitanje za pokret na prvi dodir kartice ili praznog mjesta (nikad na Skeniraj), odustajanje bez javljanja, dvostruki dodir,
// odlazak na drugu karticu, natrag usred obrade, loša datoteka, spremište koje visi, više skeniranja zaredom.
// (na kartici Analiza skenira se unutar nove analize: dodir čaša ju otvori, pa „Skeniraj” u okviru fotografije)
// Testna gradnja (EXPO_PUBLIC_STRESS=1). Pokretanje: NODE_PATH=$(npm root -g) node skeniraj-sve.js <port> <vino.jpg> <nije-vino.jpg> [ime…]
const { chromium, devices } = require('playwright'); const fs = require('fs');
const [, , port = 8781, VINO, NIJE, ...only] = process.argv;
const URL0 = `http://localhost:${port}/batonnage/`;
const SKEN = '[role=button][aria-label="Skeniraj"],[role=button][aria-label="Slikaj etiketu"]';
const stub = (mode) => {
  window.__asks = 0; window.__dry = 0; window.__open = null;
  const req = () => {
    if (window.__answer) return Promise.resolve(window.__answer);
    if (!navigator.userActivation.isActive) { window.__dry++; return Promise.reject(new DOMException('gesture', 'NotAllowedError')); }
    window.__asks++;
    return new Promise((res) => { window.__open = (a) => { window.__answer = a; window.__open = null; res(a); }; });
  };
  if (mode === 'none') window.__answer = 'granted';
  window.DeviceOrientationEvent.requestPermission = req; window.DeviceMotionEvent.requestPermission = req;
  // preglednik javi da je slika učitana, a crtanje ne nacrta ništa (viđeno u WebKitu): prva tri puta, ili nikad
  if (mode === 'kasno' || mode === 'nikad') { window.__answer = 'granted'; let n = 0; const o = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (im) { if (im instanceof HTMLImageElement && im.naturalWidth > 200 && (mode === 'nikad' || n++ < 3)) return; return o.apply(this, arguments); }; }
  if (mode === 'idb') { window.__answer = 'granted'; const o = IDBFactory.prototype.open; IDBFactory.prototype.open = function (n) { return n === 'batonnage-photos' ? {} : o.apply(this, arguments); }; }
};
// iste fotografije u inačicama koje su se znale krivo odbiti ili ispasti prazne: na bijelom i na prozirnom (snimka s interneta), polegnuta sa zapisom
// „okreni za 90°” (tako sprema iPhone); i one koje se moraju odbiti: prazna bijela, crna i mutna
const inacice = (p, file) => p.evaluate(async (b64) => {
  const foto = new Image(); foto.src = 'data:image/jpeg;base64,' + b64; await foto.decode(); const [w, h] = [900, Math.round((900 * foto.naturalHeight) / foto.naturalWidth)];
  const im = document.createElement('canvas'); im.width = w; im.height = h; im.getContext('2d').drawImage(foto, 0, 0, w, h);
  const slika = async (W, H, crtaj, vrsta = 'image/jpeg') => { const c = document.createElement('canvas'); c.width = W; c.height = H; crtaj(c.getContext('2d')); return [...new Uint8Array(await (await new Promise((ok) => c.toBlob(ok, vrsta, 0.92))).arrayBuffer())]; };
  const puna = (boja, dalje) => (g) => { g.fillStyle = boja; g.fillRect(0, 0, 9999, 9999); dalje?.(g); }; const usred = (g) => g.drawImage(im, w * 2, h * 0.25);
  const leg = await slika(h, w, (g) => { g.translate(0, w); g.rotate(-Math.PI / 2); g.drawImage(im, 0, 0); });
  const zapis = [0xff, 0xe1, 0, 34, 69, 120, 105, 102, 0, 0, 77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 1, 18, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0];
  return { 'na bijelom': await slika(w * 5, h * 1.5, puna('#fff', usred)), 'na prozirnom': await slika(w * 5, h * 1.5, usred, 'image/png'), 'polegnuta (iPhone)': [...leg.slice(0, 2), ...zapis, ...leg.slice(2)],
    bijela: await slika(900, 1200, puna('#fff')), crna: await slika(900, 1200, puna('#050505')), mutna: await slika(w, h, (g) => { g.filter = `blur(${w / 25}px)`; g.drawImage(im, 0, 0); }) };
}, fs.readFileSync(file).toString('base64'));
async function start(b, mode, name) {
  const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 });
  const p = await ctx.newPage(); p.errs = []; p.choosers = [];
  p.on('pageerror', (e) => p.errs.push(e.message.slice(0, 160)));
  p.on('filechooser', (f) => p.choosers.push(f));
  await p.addInitScript(stub, mode);
  await p.goto(URL0);
  p.st = () => p.evaluate(() => { const s = window.__bat.useApp.getState(); return { path: location.pathname.replace('/batonnage', '') || '/', open: s.reviewOpen, photo: !!s.draft.photo, wine: s.draft.wineId, scan: !!s.scanPhoto, pref: s.tiltPref, asks: window.__asks, popup: !!document.querySelector('[data-scan=card]'), ask: !!window.__bat.useScan.getState().ask }; });
  p.tab = async (n) => { await p.locator(`[aria-label="${n}"]`).first().tap(); await p.waitForTimeout(900); };
  p.sk = () => p.locator(SKEN).locator('visible=true').last();
  p.till = async (f, ms = 25000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const s = await p.st(); if (f(s)) return Date.now() - t0; await p.waitForTimeout(100); } return -1; };
  p.ok = (what, c, extra = '') => console.log(`${c ? 'ok  ' : 'PAD '} ${name}: ${what} ${extra}`);
  // kartica Analiza: prvo se dodirom čaša otvori nova analiza (ako već nije otvorena)
  p.nova = async () => { const s = await p.st(); if (s.path !== '/' || s.open) return; await p.locator('[role=button][aria-label="Nova analiza"]').locator('visible=true').first().tap(); await p.waitForTimeout(1500); p.ok('dodir čaša otvara novu analizu', (await p.st()).open); };
  p.scan = async (file) => { await p.nova(); const n = p.choosers.length; await p.sk().tap(); await p.waitForTimeout(700); p.ok('izbornik otvoren', p.choosers.length === n + 1, `(${p.choosers.length - n})`); if (file && p.choosers[n]) await p.choosers[n].setFiles(file); };
  // (kad nije jasno koje je vino, prozor pita: odabere se prvo ponuđeno; samo pitanje provjerava koje-vino.js)
  p.done = async () => { const a = await p.till((s) => s.popup, 4000); p.ok('prozor se pojavio', a >= 0); let e = await p.till((s) => !s.popup || s.ask, 40000);
    if ((await p.st()).ask) { await p.waitForTimeout(700); const r = await p.locator('[data-scan=card] [role=button]').first().boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); console.log('     pitanje: odabrano prvo'); e = await p.till((s) => !s.popup, 4000); } p.ok('prozor se ugasio', e >= 0, `${e} ms`); await p.waitForTimeout(900); };
  if (mode !== 'ask') await p.waitForTimeout(6500);
  return p;
}
// (bez ispitivanja stranice dok se čeka: Playwrightov evaluate se broji kao dodir korisnika, pa bi oponašani iPhone sam pitao)
const intro = async (p) => { await p.waitForTimeout(7200); p.ok('aplikacija ne pokazuje svoje pitanje', !(await p.locator('[aria-modal=true]').count()) && !(await p.getByText('Dopusti pokret').count())); };
const T = {
  async kartica(b) {
    const p = await start(b, 'ask', 'kartica'); await intro(p);
    await p.locator('[aria-label="TRAŽI"]').first().tap(); await p.waitForTimeout(1200); let s = await p.st();
    p.ok('dodir kartice: iPhone pita jednom, a kartica se otvorila', s.asks === 1 && s.path === '/trazi', JSON.stringify(s));
    await p.evaluate(() => window.__open('granted')); await p.waitForTimeout(500); await p.tab('ANALIZA');
    await p.scan(VINO); await p.done(); s = await p.st(); p.ok('analiza otvorena sa slikom, bez novog pitanja', s.open && s.photo && s.asks === 1, JSON.stringify(s)); return p;
  },
  async prazno(b) {
    const p = await start(b, 'ask', 'prazno'); await intro(p);
    await p.touchscreen.tap(320, 60); await p.waitForTimeout(500); let s = await p.st(); p.ok('dodir praznog mjesta: iPhone pita', s.asks === 1, JSON.stringify(s));
    await p.evaluate(() => window.__open('denied')); await p.waitForTimeout(500); p.ok('odbijeno: postavka na Ne', (await p.st()).pref === false);
    await p.scan(); await p.tab('TRAŽI'); p.ok('više ne pita', (await p.st()).asks === 1); return p;
  },
  async skenPrvi(b) {
    const p = await start(b, 'ask', 'skenPrvi'); await intro(p);
    await p.scan(VINO); p.ok('Skeniraj ne pokreće pitanje', (await p.st()).asks === 0); await p.done(); let s = await p.st(); p.ok('analiza otvorena', s.open && s.photo && s.asks === 0, JSON.stringify(s));
    await p.evaluate(() => window.__bat.useApp.getState().setReviewOpen(false)); await p.waitForTimeout(900); await p.tab('TRAŽI'); s = await p.st(); p.ok('pitanje dođe na karticu poslije', s.asks === 1, JSON.stringify(s)); return p;
  },
  async bezOdgovora(b) {
    const p = await start(b, 'ask', 'bezOdgovora'); await intro(p); await p.tab('TRAŽI'); await p.tab('ANALIZA'); p.ok('jedno pitanje i nakon više dodira', (await p.st()).asks === 1);
    await p.scan(VINO); await p.done(); p.ok('analiza', (await p.st()).open); return p;
  },
  async odustani(b) {
    const p = await start(b, 'none', 'odustani');
    for (const t of ['ANALIZA', 'TRAŽI']) { await p.tab(t);
      await p.scan(); await p.evaluate(() => document.querySelector('input[type=file]').dispatchEvent(new Event('cancel'))); await p.waitForTimeout(400);
      await p.scan(); /* bez ikakvog javljanja */ await p.waitForTimeout(900);
      p.ok('ostao jedan izbornik', (await p.evaluate(() => document.querySelectorAll('input[type=file]').length)) === 1);
      const n = p.choosers.length; const bx = await p.sk().boundingBox(); for (let i = 0; i < 4; i++) { await p.touchscreen.tap(bx.x + bx.width / 2, bx.y + 15); await p.waitForTimeout(60); } await p.waitForTimeout(600);
      p.ok(t + ' četiri brza dodira = jedan izbornik', p.choosers.length === n + 1, `(${p.choosers.length - n})`); await p.waitForTimeout(300); }
    await p.scan(VINO); await p.done(); const s = await p.st(); p.ok('nakon svega Traži radi', s.scan, JSON.stringify(s)); return p;
  },
  async odlazak(b) {
    const p = await start(b, 'none', 'odlazak');
    await p.scan(); await p.tab('TRAŽI'); await p.choosers.at(-1).setFiles(VINO); await p.waitForTimeout(1500); let s = await p.st();
    p.ok('Analiza → Traži: bez prozora, Traži ostaje', !s.popup && !s.photo && s.path === '/trazi', JSON.stringify(s));
    await p.evaluate(() => window.__bat.useApp.getState().setReviewOpen(false)); await p.waitForTimeout(700);
    await p.scan(); await p.tab('MOJ PODRUM').catch(() => p.tab('PODRUM')); await p.choosers.at(-1).setFiles(VINO); await p.waitForTimeout(1500); s = await p.st();
    p.ok('Traži → Podrum: ništa', !s.popup && s.path === '/podrum', JSON.stringify(s));
    await p.tab('ANALIZA'); await p.scan(); await p.evaluate(() => window.__bat.useApp.getState().setReviewOpen(false)); await p.waitForTimeout(700); await p.choosers.at(-1).setFiles(VINO); await p.waitForTimeout(1500); s = await p.st();
    p.ok('zatvorena analiza: ništa', !s.popup && !s.photo, JSON.stringify(s)); await p.scan(VINO); await p.done(); p.ok('i dalje radi', (await p.st()).open); return p;
  },
  async natrag(b) {
    const p = await start(b, 'none', 'natrag');
    await p.tab('TRAŽI'); await p.scan(VINO); await p.till((s) => s.popup, 4000); await p.waitForTimeout(1500); await p.goBack().catch(() => {}); await p.waitForTimeout(500); console.log('     natrag usred obrade:', JSON.stringify(await p.st()));
    await p.done(); let s = await p.st(); p.ok('ništa se nije otvorilo preko druge kartice', !/vino/.test(s.path) || s.path === '/trazi', JSON.stringify(s));
    await p.tab('ANALIZA'); await p.scan(VINO); await p.done(); p.ok('Analiza nakon toga radi', (await p.st()).open); return p;
  },
  async lose(b) {
    const p = await start(b, 'none', 'lose');
    for (const t of ['ANALIZA', 'TRAŽI']) { await p.tab(t); await p.scan({ name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('nije slika') }); await p.done(); p.ok(t + ' poruka o grešci', await p.getByText('Slika se nije mogla učitati').locator('visible=true').first().isVisible().catch(() => false)); }
    await p.tab('ANALIZA'); await p.tab('TRAŽI'); p.ok('stara greška ne čeka', (await p.evaluate(() => [...document.querySelectorAll('[dir=auto]')].filter((e) => /Slika se nije mogla učitati/.test(e.textContent) && !e.closest('[inert],[aria-hidden="true"]') && e.checkVisibility({ opacityProperty: true }) && e.getBoundingClientRect().left >= 0 && e.getBoundingClientRect().left < innerWidth).length)) === 0);
    await p.scan(NIJE); await p.done(); const s = await p.st(); p.ok('nije vino: ništa se ne otvara', !s.scan && s.path === '/trazi', JSON.stringify(s)); return p;
  },
  async ulaz(b) {
    const p = await start(b, 'none', 'ulaz'); const V = await inacice(p, VINO); const poruka = { bijela: 'presvijetla', crna: 'pretamna', mutna: 'mutna' };
    for (const [ime, bajtovi] of Object.entries(V)) { await p.scan({ name: 'x', mimeType: 'image/' + (ime === 'na prozirnom' ? 'png' : 'jpeg'), buffer: Buffer.from(bajtovi) }); await p.done(); const s = await p.st(); const q = await p.evaluate(() => JSON.stringify([window.__btQ.src, Math.round(window.__btQ.bright), Math.round(window.__btQ.lap)]));
      if (poruka[ime]) p.ok(ime + ': odbijena s razlogom', !s.photo && await p.getByText('Slika je ' + poruka[ime]).locator('visible=true').first().isVisible().catch(() => false), q); else p.ok(ime + ': prošla, analiza sa slikom', s.open && s.photo, q);
      await p.evaluate(() => window.__bat.useApp.getState().setReviewOpen(false)); await p.waitForTimeout(900); } return p;
  },
  async kasno(b) { const p = await start(b, 'kasno', 'kasno'); await p.scan(VINO); await p.done(); const s = await p.st(); p.ok('slika nacrtana tek iz četvrte: analiza sa slikom', s.open && s.photo, await p.evaluate(() => JSON.stringify(window.__btQ))); return p; },
  async nikad(b) { const p = await start(b, 'nikad', 'nikad'); await p.scan(VINO); await p.done(); p.ok('slika se ne da nacrtati: poruka o grešci', !(await p.st()).photo && await p.getByText('Slika se nije mogla učitati').locator('visible=true').first().isVisible().catch(() => false)); return p; },
  async spremiste(b) { const p = await start(b, 'idb', 'spremiste'); await p.scan(VINO); await p.done(); const s = await p.st(); p.ok('analiza i kad spremište visi', s.open && s.photo, JSON.stringify(s)); return p; },
  async uAnalizi(b) {
    const p = await start(b, 'none', 'uAnalizi');
    await p.scan(); await p.waitForTimeout(500); await p.scan(VINO); await p.done(); let s = await p.st(); p.ok('slika u analizi', s.open && s.photo, JSON.stringify(s));
    await p.scan(VINO); await p.done(); s = await p.st(); p.ok('ponovno skeniranje', s.open && s.photo); return p;
  },
  async zaredom(b) {
    const p = await start(b, 'none', 'zaredom');
    for (let i = 0; i < 2; i++) { await p.tab('TRAŽI'); await p.scan(VINO); await p.done(); const s = await p.st(); p.ok('Traži ' + i, s.scan, s.path); if (/vino/.test(s.path)) { await p.goBack(); await p.waitForTimeout(1200); }
      await p.tab('ANALIZA'); await p.scan(VINO); await p.done(); p.ok('Analiza ' + i, (await p.st()).open); await p.evaluate(() => window.__bat.useApp.getState().setReviewOpen(false)); await p.waitForTimeout(900); }
    return p;
  },
};
(async () => {
  const b = await chromium.launch(); const names = only.length ? only : Object.keys(T);
  await Promise.all(names.map(async (n) => { try { const p = await T[n](b); if (p.errs.length) console.log('PAD ', n, 'greške', p.errs); await p.context().close(); } catch (e) { console.log('PAD ', n, String(e).slice(0, 300)); } }));
  await b.close();
})();
