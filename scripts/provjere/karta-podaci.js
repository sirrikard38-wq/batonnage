// Karte ispod odgovora u dnevnom kvizu, bez aplikacije: NODE_PATH=$(npm root -g) node scripts/provjere/karta-podaci.js [dana = 700] [ispis] (~25 s)
// Sva pitanja kroz `dana` dana (700 = svako barem dvaput, s raznim ponuđenim odgovorima), na raznim širinama zaslona, visinama
// karte, veličinama slova i na oba jezika:
//  · svaki ponuđeni odgovor i svako područje iz pitanja postoji na karti, a točka leži u svojoj državi i pokrajini;
//  · nazivi su cijeli, unutar karte, ne leže jedan preko drugog ni preko točke i stoje uz svoje mjesto;
//  · mjesto koje se nudi nije odrezano rubom karte, a na četiri manje karte naziv je ispod države;
//  · `ispis`: koliko kojih pitanja ima kartu i koja dobivaju četiri manje.
const ts = require('typescript'); const fs = require('fs'); const path = require('path'); const { chromium } = require('playwright');
const R = path.join(__dirname, '../../src/'); const DAYS = +(process.argv[2] || 700); const PRINT = process.argv.includes('ispis'); const PARTS = 3;
const code = {};
for (const f of ['logic/karta', 'logic/quiz', 'logic/quizBank', 'data/karta', 'data/mjesta', 'data/kvizBaza', 'data/svijet', 'data/form'])
  code[f] = ts.transpileModule(fs.readFileSync(R + f + '.ts', 'utf8'), { compilerOptions: { module: 'commonjs', target: 'ES2022' } }).outputText;
const fonts = path.join(__dirname, '../../node_modules/@expo-google-fonts/manrope');
const ttf = fs.readdirSync(fonts, { recursive: true }).find((x) => /600SemiBold.*\.ttf$/.test(x));
// širina karte (zaslon bez rubova), najveća visina, slova (12 px × postavka), jezik
const LOOKS = [[350, 280, 13.2, 'hr'], [350, 215, 13.2, 'hr'], [280, 215, 12, 'hr'], [280, 215, 16.2, 'hr'], [350, 250, 16.2, 'en'], [390, 280, 13.2, 'en'], [335, 215, 13.2, 'en'], [440, 280, 12, 'hr']];

(async () => {
  const b = await chromium.launch();
  const all = await Promise.all(Array.from({ length: PARTS }, async (_, part) => {
    const p = await (await b.newContext()).newPage();
    p.on('pageerror', (e) => console.log('GREŠKA u stranici', e.message));
    await p.setContent(`<style>@font-face{font-family:M;font-weight:600;src:url(data:font/ttf;base64,${fs.readFileSync(path.join(fonts, ttf)).toString('base64')})}</style>`);
    return p.evaluate(async ({ code, LOOKS, DAYS, part, PARTS }) => {
      await document.fonts.load('600 12px M');
      const cache = {};
      const req = (from, x) => {
        const q = x ? from.split('/').slice(0, -1).concat(x.split('/')).reduce((a, s) => (s === '.' ? a : s === '..' ? a.slice(0, -1) : [...a, s]), []).join('/') : from;
        if (cache[q]) return cache[q].exports;
        const m = (cache[q] = { exports: {} });
        new Function('module', 'exports', 'require', code[q])(m, m.exports, (y) => req(q, y));
        return m.exports;
      };
      const K = req('logic/karta'); const Q = req('logic/quiz'); const { OBLIK, OKVIR, SREDINA } = req('data/karta'); const { MJESTA } = req('data/mjesta');
      const ctx = document.createElement('canvas').getContext('2d');
      const measure = (t, s) => { ctx.font = `600 ${s}px M`; return ctx.measureText(t).width; };
      // obris natrag u točke (px)
      const rings = (d) => (d || '').split('z').filter(Boolean).map((r) => { const n = r.match(/-?\d+/g).map(Number); let x = 0, y = 0; const L = []; for (let i = 0; i < n.length; i += 2) { x += n[i]; y += n[i + 1]; L.push([x / 10, y / 10]); } return L; });
      const area = (L) => Math.abs(L.reduce((a, [x, y], i) => { const [u, v] = L[(i + 1) % L.length]; return a + x * v - u * y; }, 0)) / 2;
      const box = (L) => { let a = [1e9, 1e9, -1e9, -1e9]; for (const [x, y] of L) a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; return a; };
      const within = (RR, x, y) => { let c = false; for (const L of RR) for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const [ax, ay] = L[i], [bx, by] = L[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c; } return c; };
      const near = (RR, x, y) => { let m = 1e9; for (const L of RR) for (let i = 0; i < L.length; i++) { const [ax, ay] = L[i], [bx, by] = L[(i + 1) % L.length]; const dx = bx - ax, dy = by - ay; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(ax + t * dx - x, ay + t * dy - y)); } return m; };
      const off = (RR, n) => { let m = 1e9; for (let u = 0; u <= 4; u++) for (let v = 0; v <= 2; v++) { const x = n.x + (n.w * u) / 4, y = n.y + (n.h * v) / 2; if (within(RR, x, y)) return 0; m = Math.min(m, near(RR, x, y)); } return m; };
      const hit = (a, c) => Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 0.5 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 0.5;
      const bad = {}; const fail = (what, id) => { (bad[what] ||= []).push(id); };
      const kinds = {}; const four = new Set(); let n = 0, maps = 0, slow = 0, sum = 0, strange = 0, far = 0; const ids = new Set();
      const start = Date.UTC(2026, 11, 18);
      for (let d = part; d < DAYS; d += PARTS) {
        const day = new Date(start + d * 864e5).toISOString().slice(0, 10);
        for (const q of Q.dailyQuiz(day)) {
          n++; ids.add(q.id);
          const kind = q.id.split(':')[0]; const k = (kinds[kind] ||= [0, 0, 0]); k[0]++;
          const [w, max, size, lang] = LOOKS[Math.floor(d / PARTS) % LOOKS.length]; const id = `${day} ${q.id} (${w}×${max}, ${size} px, ${lang})`;
          const offered = q.options.every((o) => o.at);
          if (!offered && q.options.some((o) => o.at)) fail('samo neki odgovori imaju mjesto', id);
          for (const o of q.options) if (o.at && !(o.at[0] === '@' ? MJESTA[o.at.slice(1)] : OBLIK[o.at] && SREDINA[o.at])) fail('odgovor nema mjesta na karti', `${id} ${o.hr}`);
          if (q.spot && !MJESTA[q.spot.key]) { fail('područje nema mjesta na karti', `${id} ${q.spot.key}`); continue; }
          if (q.spot && !OKVIR[q.spot.land]) fail('država područja nije na karti', id);
          const t0 = performance.now(); const P = K.planMap(q, { lang, w, max, size, measure }); const ms = performance.now() - t0;
          if (!P) { if (offered || q.spot) fail('karte nema', id); continue; }
          maps++; k[1]++; sum += ms; slow = Math.max(slow, ms);
          if (P.cells.length > 1) { four.add(q.id + ' – ' + q.options.map((o) => o.hr).join(', ')); k[2]++; }
          if (P.h > max || P.w !== w) fail('karta je veća od zadanog', id);
          if (P.cells.length !== 1 && P.cells.length !== 4) fail('broj karata', id);
          if (offered && P.cells.flatMap((c) => c.places).length !== q.options.length) fail('nisu sva ponuđena mjesta', id);
          for (const c of P.cells) {
            if (c.x < 0 || c.y < 0 || c.x + c.w > P.w + 0.5 || c.y + c.h > P.h + 0.5) fail('manja karta izlazi', id);
            const shapes = c.places.map((x) => rings(x.d));
            const names = [...c.places.map((x) => ({ ...x.name, text: q.options[x.k].at[0] === '@' ? q.options[x.k].en : q.options[x.k][lang] })), ...(c.spot?.name ? [{ ...c.spot.name, text: q.spot.name[lang] }] : [])];
            names.forEach((x, i) => {
              if (x.x < 0 || x.y < 0 || x.x + x.w > c.w || x.y + x.h > c.h) fail('naziv izlazi iz karte', `${id} ${x.text}`);
              if (x.lines.join('').replace(/\s/g, '') !== x.text.replace(/\s/g, '')) fail('naziv nije cijel', `${id} ${x.text}`);
              if (Math.max(...x.lines.map((y) => measure(y, size))) > x.w) fail('slova šira od mjesta', `${id} ${x.text}`);
              names.slice(i + 1).forEach((y) => { if (hit(x, y)) fail('nazivi se preklapaju', `${id} ${x.text} / ${y.text}`); });
              for (const [dx, dy] of c.spot?.dots || []) if (hit(x, { x: dx - 4, y: dy - 4, w: 8, h: 8 })) fail('naziv preko točke', `${id} ${x.text}`);
            });
            c.places.forEach((x, i) => {
              if (x.dot) { if (x.dot[0] < 6 || x.dot[1] < 6 || x.dot[0] > c.w - 6 || x.dot[1] > c.h - 6) fail('točka na rubu karte', id); return; }
              const main = shapes[i].reduce((a, L) => (area(L) > area(a) ? L : a), []);
              if (!main.length) return fail('mjesto se ne vidi', `${id} ${q.options[x.k].hr}`);
              const e = box(main);
              if (e[0] < 1 || e[1] < 1 || e[2] > c.w - 1 || e[3] > c.h - 1) fail('mjesto je odrezano', `${id} ${q.options[x.k].hr} ${e.map(Math.round)}`);
              if (P.cells.length > 1) { if (x.name.y < e[3] - 1) fail('naziv preko države na maloj karti', `${id} ${q.options[x.k].hr}`); return; }
              if (off(shapes[i], x.name) > 18) { far++; fail('naziv daleko od svojeg mjesta', `${id} ${q.options[x.k].hr} ${Math.round(off(shapes[i], x.name))} px`); }
              // (naziv koji leži samo na tuđem mjestu čita se kao tuđi)
              const pts = [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((u) => [0.25, 0.75].map((v) => [x.name.x + u * x.name.w, x.name.y + v * x.name.h]));
              shapes.forEach((RR, j) => { if (j !== i && pts.filter(([a, e2]) => within(RR, a, e2)).length >= 7) { strange++; fail('naziv leži na tuđem mjestu', `${id} ${q.options[x.k].hr} na ${q.options[c.places[j].k].hr}`); } });
            });
            if (c.spot) {
              const at = offered ? shapes[c.places.findIndex((x) => x.k === q.answer)] : rings(c.home);
              for (const [x, y] of c.spot.dots) { if (x < 4 || y < 4 || x > c.w - 4 || y > c.h - 4) fail('područje je izvan karte', id); if (at?.length && !within(at, x, y) && near(at, x, y) > 2.5) fail('područje nije u svojoj državi ili pokrajini', `${id} ${near(at, x, y).toFixed(1)} px`); }
              if (!c.spot.dots.length && !c.spot.d) fail('područje se ne vidi', id);
              if (c.spot.around && c.spot.dots.length && !within(rings(c.spot.around), ...c.spot.dots[0]) && near(rings(c.spot.around), ...c.spot.dots[0]) > 2.5) fail('područje nije u svojoj pokrajini', id);
            }
          }
        }
      }
      return { bad, kinds, four: [...four], n, maps, slow, sum, ids: [...ids] };
    }, { code, LOOKS, DAYS, part, PARTS });
  }));
  await b.close();
  const sum = (f) => all.reduce((a, x) => a + f(x), 0);
  console.log(`${sum((x) => x.n)} pitanja (${new Set(all.flatMap((x) => x.ids)).size} različitih), ${sum((x) => x.maps)} s kartom; račun jedne karte ${(sum((x) => x.sum) / sum((x) => x.maps)).toFixed(0)} ms, najviše ${Math.max(...all.map((x) => x.slow)).toFixed(0)} ms`);
  if (PRINT) {
    const kinds = {}; all.forEach((x) => Object.entries(x.kinds).forEach(([k, v]) => { kinds[k] = (kinds[k] || [0, 0, 0]).map((y, i) => y + v[i]); }));
    console.log('vrsta: pitanja / s kartom / s četiri karte', JSON.stringify(kinds));
    const four = [...new Set(all.flatMap((x) => x.four))]; console.log(`četiri manje karte: ${four.length}`); four.slice(0, 12).forEach((x) => console.log('   ', x));
  }
  const bad = {}; all.forEach((x) => Object.entries(x.bad).forEach(([k, v]) => { bad[k] = [...(bad[k] || []), ...v]; }));
  for (const [k, v] of Object.entries(bad)) { console.log(`GREŠKA ${k}: ${v.length}`); v.slice(0, 6).forEach((x) => console.log('   ', x)); }
  console.log(Object.keys(bad).length ? `GREŠAKA: ${Object.values(bad).flat().length}` : 'SVE U REDU');
  process.exit(Object.keys(bad).length ? 1 : 0);
})();
