// Mjeri unutarnju širinu svake čaše po visini (za izračun volumena tekućine).
// Rezultat: src/data/glass-profiles.json – za svaku čašu polovica širine u 41 točki, od dna prema vrhu.
// Pokretanje: node scripts/glass-profiles.js  (treba Playwright s Chromiumom)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'data', 'glasses.ts'), 'utf8');
const shapes = [];
const re = /id: '([^']+)'.*?inner: '([^']+)'.*?yTop: ([\d.]+), yBot: ([\d.]+)/g;
let m;
while ((m = re.exec(src))) shapes.push({ id: m[1], inner: m[2], yTop: +m[3], yBot: +m[4] });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="200"><path id="p" d="M0 0"/></svg>');
  const out = {};
  for (const s of shapes) {
    out[s.id] = await page.evaluate(({ inner, yTop, yBot }) => {
      const p = document.getElementById('p');
      p.setAttribute('d', inner);
      const res = [];
      for (let i = 0; i <= 40; i++) {
        const y = yBot - ((yBot - yTop) * i) / 40 - (i === 0 ? 0.6 : 0);
        let min = null;
        let max = null;
        for (let x = 0; x <= 120; x += 0.25) {
          if (p.isPointInFill(new DOMPoint(x, y))) {
            if (min === null) min = x;
            max = x;
          }
        }
        res.push(min === null ? 0 : Math.round(((max - min) / 2) * 100) / 100);
      }
      return res;
    }, s);
  }
  fs.writeFileSync(path.join(__dirname, '..', 'src', 'data', 'glass-profiles.json'), JSON.stringify(out, null, 1) + '\n');
  console.log(Object.keys(out).map((k) => `${k}: dno ${out[k][0]}, sredina ${out[k][20]}, vrh ${out[k][40]}`).join('\n'));
  await browser.close();
})();
