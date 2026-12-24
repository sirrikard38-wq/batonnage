// ima li svaki font svih tema naša slova (inače se vidi tuđe slovo usred riječi)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); const dod = process.argv.slice(2);
  await p.goto('file://' + __dirname + '/izlaz/index.html'); await p.waitForTimeout(1500);
  if (dod.length) await p.addStyleTag({ url: 'https://fonts.googleapis.com/css2?' + dod.map((f) => 'family=' + f).join('&') + '&display=swap' });
  const r = await p.evaluate(async (dod) => {
    const F = new Map(); for (const d of TEME) for (const f of d.font || []) { const m = /^(?:(italic) )?(?:(\d+) )?\d+px (.+)$/.exec(f); F.set(`${m[1] || ''} ${m[2] || 400} ${m[3]}`, d.id); }
    F.set(' 600 Manrope', 'stranica'); F.set(' 400 "DM Serif Display"', 'stranica'); dod.forEach((f) => { const [n, w] = f.split(':wght@'); for (const q of (w || '400').split(';')) F.set(` ${q} "${n.replace(/\+/g, ' ')}"`, 'proba'); });
    const c = document.createElement('canvas'); c.width = c.height = 80; const g = c.getContext('2d', { willReadFrequently: true });
    const slika = (font, z) => { g.clearRect(0, 0, 80, 80); g.font = font; g.fillText(z, 10, 55); return g.getImageData(0, 0, 80, 80).data.join(); };
    const out = [];
    for (const [k, id] of F) { const [st, w, ...n] = k.trim().startsWith('italic') ? k.trim().split(' ') : ['', ...k.trim().split(' ')], ime = n.join(' '); const f = (z) => `${st} ${w} 40px ${ime}, ${z}`; try { await document.fonts.load(f('serif'), 'AčćđšžČĆĐŠŽ€–'); } catch {} let bez = ''; for (const z of 'čćđšžČĆĐŠŽ€–%éâ') if (slika(f('monospace'), z) !== slika(f('cursive'), z) || slika(f('monospace'), z) !== slika(f('serif'), z)) bez += z; out.push(`${id}: ${k.trim()} ${bez ? '✗ nema ' + bez : 'ima sve'}`); }
    return out;
  }, dod);
  console.log(r.join('\n')); await b.close();
})();
