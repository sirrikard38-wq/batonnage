'use strict';
// Jezgra: podaci, otvaranje, spremanje (povlačenjem ili dodirom), imenovanje, brisanje s „Vrati”. Kako što izgleda, zna scena.
const SCENE = [];
const MIRNO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (id) => document.getElementById(id);
const M = { kat: [], ladica: [], br: 5 }; // model: potkategorije s vinima i vina koja čekaju u Traži
const A = { i: -1, sc: null, kat: [], plus: null, otv: null, vino: null, biraj: null, pisi: null, let: [], poruka: null, W: 0, H: 0, vrh: 0 };
let T = 0; // vrijeme scene u sekundama

const kModel = (id) => M.kat.find((k) => k.id === id);
const kZiv = (id) => A.kat.find((k) => k.id === id && !k.brise);
const gdjeJe = (vid) => M.kat.find((k) => k.vina.includes(vid));
const vina = (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'vino' : 'vina'}`;

// ——— živi likovi prema modelu ———
const pl = () => ({ x: new Opruga(0, 70), y: new Opruga(0, 70), w: new Opruga(0, 70), h: new Opruga(0, 70) });
function naMjesto(s, r, odmah) { for (const k of ['x', 'y', 'w', 'h']) odmah ? s[k].odmah(r[k]) : s[k].na(r[k]); }
function noviK(m, odmah) {
  const g = el('g', { class: 'kat', role: 'button', tabindex: 0 }, $('kate'));
  const k = { id: m.id, ime: m.ime, rbr: parseInt(m.id.slice(1), 10) - 1, sj: izSlova(m.id) + M.kat.indexOf(m) * 977, g, sl: pl(), o: new Opruga(0, 62), p: new Opruga(odmah ? 1 : 0, 26), z: new Opruga(0, 120), vina: [], svjezi: !odmah };
  k.umjetnost = el('g', null, g);
  k.lik = A.sc.novo(k.umjetnost, k);
  k.dodir = el('rect', { class: 'dodir', rx: 18 }, g);
  k.redovi = el('g', { class: 'redovi' }, g);
  g.addEventListener('click', (e) => { e.stopPropagation(); naKat(k); });
  g.addEventListener('keydown', (e) => { if (e.target === g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); naKat(k); } });
  return k;
}
function noviV(k, vid, i, odmah) {
  const kv = { v: VINO[vid], p: new Opruga(odmah ? 1 : 0, 48), i: new Opruga(i, 60).odmah(i), z: new Opruga(0, 120), rođen: T };
  const g = (kv.red = el('g', { class: 'red', role: 'button', tabindex: -1, 'aria-label': `${kv.v.naziv}, ${kv.v.vinarija}` }, k.redovi));
  kv.dodir = el('rect', { class: 'dodir', rx: 14 }, g);
  kv.a = new Natpis(g, (px) => PISMA.tekst(px, 700), {});
  kv.b = new Natpis(g, (px) => PISMA.tekst(px, 500), {});
  g.addEventListener('click', (e) => { e.stopPropagation(); naVino(k, kv); });
  g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); naVino(k, kv); } });
  return kv;
}
function uskladi(odmah) {
  for (const m of M.kat) {
    let k = kZiv(m.id);
    if (!k) { k = noviK(m, odmah); A.kat.push(k); k.novo = true; }
    k.ime = m.ime; k.p.na(1);
    m.vina.forEach((vid, i) => {
      let kv = k.vina.find((x) => x.v.id === vid && !x.brise);
      if (!kv) { kv = noviV(k, vid, i, odmah); k.vina.push(kv); if (k.lik.dodano) k.lik.dodano(kv, odmah); }
      kv.i.na(i); kv.p.na(1);
    });
    for (const kv of k.vina) if (!m.vina.includes(kv.v.id)) { kv.brise = true; kv.p.na(0); }
    k.vina.sort((a, b) => a.i.cilj - b.i.cilj);
    k.g.setAttribute('aria-label', `${m.ime || 'Nova'}, ${vina(m.vina.length)}`);
  }
  for (const k of A.kat) if (!kModel(k.id)) { k.brise = true; k.p.na(0); k.o.na(0); }
  raspored(odmah);
}
/** Mjesta svih potkategorija i „nove”; visina sadržaja može prijeći zaslon (tada se lista). */
function raspored(odmah) {
  const { W, H, sc } = A; if (!sc || !W) return;
  const r = sc.mjesta(M.kat.length + 1, W, H, M);
  A.visina = Math.max(H, r.h || H);
  M.kat.forEach((m, i) => { const k = kZiv(m.id); if (k) { naMjesto(k.sl, r.m[i], odmah || k.novo); k.novo = false; k.mj = r.m[i]; } });
  naMjesto(A.plus.sl, r.m[M.kat.length], odmah); A.plus.mj = r.m[M.kat.length];
  for (const k of A.kat) otvorenOkvir(k);
}
function otvorenOkvir(k) {
  const m = kModel(k.id); if (!m) return;
  const c = A.sc.otvoreno(Math.max(1, m.vina.length + (k.dolazi || 0)), A.W, A.H);
  if (!k.ot || k.o.x < 0.02) { k.ot = { ...c, vrh: k.ot ? k.ot.vrh : 0 }; k.cilj = c; k.od = null; return; }
  if (k.cilj && Object.keys(c).every((q) => c[q] === k.cilj[q])) return;
  k.cilj = c; k.od = { ...k.ot }; k.tt = 0;
}
/** Otvoreni se okvir pri dodavanju i micanju vina glatko prilagodi novom broju redaka. */
function prilagodi(k, dt) {
  k.tt += dt / 0.5; const e = meko(k.tt);
  for (const c in k.cilj) k.ot[c] = typeof k.cilj[c] !== 'number' || c === 'st' ? k.cilj[c] : mix(k.od[c], k.cilj[c], e);
  if (k.tt >= 1) k.od = null;
}

// ——— radnje ———
function otvori(id) {
  const k = kZiv(id); if (!k) return;
  otvorenOkvir(k); k.ot.vrh = $('lista').scrollTop;
  A.otv = id; A.vino = null; A.poruka = null;
  for (const x of A.kat) x.o.na(x === k ? 1 : 0);
  $('kate').appendChild(k.g); // (otvorena je iznad ostalih)
  prikazi();
}
function zatvori() { if (A.otv === null) return; const k = kZiv(A.otv); A.otv = null; A.vino = null; for (const x of A.kat) x.o.na(0); if (k) k.g.focus({ preventScroll: true }); prikazi(); }
function naKat(k) {
  if (k.brise) return;
  if (A.pisi) return gotovoIme();
  if (A.biraj) return spremi(A.biraj.v, k.id);
  if (A.otv === null) return otvori(k.id);
  if (A.otv === k.id) { A.vino = null; prikazi(); } else zatvori();
}
function naVino(k, kv) {
  if (A.biraj || A.otv !== k.id || kv.brise) return naKat(k);
  A.vino = A.vino === kv.v.id ? null : kv.v.id; A.poruka = null; prikazi();
}
function naPlus() {
  if (A.pisi) return gotovoIme();
  const cekaVino = A.biraj && A.biraj.v;
  const m = { id: 'n' + M.br++, ime: '', vina: [] };
  M.kat.push(m); A.poruka = null;
  if (A.otv !== null) zatvori();
  uskladi(); A.pisi = { id: m.id, novo: true, ceka: cekaVino }; A.biraj = null; prikazi(true);
  const k = kZiv(m.id); requestAnimationFrame(() => uVidu(k));
}
function uVidu(k) { const L = $('lista'), y = k.mj.y + k.mj.h + 12; if (y > L.scrollTop + A.H) L.scrollTo({ top: y - A.H, behavior: MIRNO ? 'auto' : 'smooth' }); }
function gotovoIme() {
  const p = A.pisi; if (!p) return; A.pisi = null;
  const m = kModel(p.id), u = $('ime'); if (m) { const s = (u ? u.value : m.ime).trim(); m.ime = s || p.staro || 'Nova'; const k = kZiv(m.id); if (k) k.ime = m.ime; }
  if (u) u.blur(); uskladi(); prikazi();
  if (p.ceka && m) setTimeout(() => spremi(p.ceka, m.id), 380);
}
/** Vino putuje u potkategoriju: iz Traži, iz druge potkategorije ili iz prsta. */
function spremi(v, kid, od) {
  const k = kZiv(kid); if (!k) return;
  const iz = gdjeJe(v.id);
  A.biraj = null; A.poruka = null;
  if (iz && iz.id === kid) { prikazi(); return; }
  od = od || (iz ? odakle(kZiv(iz.id), v.id) : izLadice());
  if (iz) { iz.vina = iz.vina.filter((x) => x !== v.id); }
  M.ladica = M.ladica.filter((x) => x !== v.id);
  const L = { v, k, od, faza: 'leti', t: 0, g: el('g', { class: 'leti' }, $('zrak')) }; boca(L.g, v); A.let.push(L);
  if (A.otv === kid) { k.dolazi = (k.dolazi || 0) + 1; L.najavljen = true; } // otvorena potkategorija napravi mjesto dok boca još leti
  uskladi(); prikazi();
}
function izLadice() { const r = $('ladica').getBoundingClientRect(); return { x: r.left + 44, y: r.top + r.height - 12, kut: 0, s: 0.58 }; }
function odakle(k, vid) { const kv = k && k.vina.find((x) => x.v.id === vid), z = $('crtez').getBoundingClientRect(); const p = (kv && k.lik.gdje && k.lik.gdje(kv, k.G)) || { x: k.G.x + k.G.w / 2, y: k.G.y + k.G.h / 2 }; return { x: z.left + p.x, y: z.top + p.y, kut: p.kut || 0, s: p.s || 0.4 }; }
function sleti(L) {
  const m = kModel(L.k.id); if (!m) return;
  if (L.najavljen) L.k.dolazi--;
  m.vina.push(L.v.id); uskladi();
  const kv = L.k.vina.find((x) => x.v.id === L.v.id && !x.brise);
  L.kv = kv; if (L.k.lik.odmah) kv.p.odmah(1); if (L.k.lik.stigao) L.k.lik.stigao(kv, L.k);
  crtajK(L.k, 0, A.o, A.uz); // novo vino odmah stoji na svom mjestu, nikad na tren u kutu
  prikazi();
}
function pamti(poruka, vrati) { A.poruka = { tekst: poruka, vrati, kraj: performance.now() + 8000 }; }
function makniVino(vid) {
  const m = gdjeJe(vid); if (!m) return; const i = m.vina.indexOf(vid); m.vina.splice(i, 1); M.ladica.unshift(vid); A.vino = null;
  pamti(`Maknuto: ${VINO[vid].naziv}`, () => { const k = kModel(m.id); if (!k || gdjeJe(vid)) return; k.vina.splice(Math.min(i, k.vina.length), 0, vid); M.ladica = M.ladica.filter((x) => x !== vid); });
  uskladi(); prikazi();
}
function obrisiKat(id) {
  const i = M.kat.findIndex((k) => k.id === id); if (i < 0) return; const [m] = M.kat.splice(i, 1);
  M.ladica.unshift(...m.vina); A.otv = null; A.vino = null; for (const x of A.kat) x.o.na(0);
  pamti(`Obrisano: ${m.ime}`, () => { m.vina = m.vina.filter((x) => M.ladica.includes(x)); M.ladica = M.ladica.filter((x) => !m.vina.includes(x)); M.kat.splice(Math.min(i, M.kat.length), 0, m); });
  uskladi(); prikazi();
}

// ——— naslov i ladica: sadržaj se glatko pretopi kad se promijeni ———
function pretopi(kutija, kljuc, slozi, odmah) {
  if (kutija.dataset.kljuc === kljuc) return; kutija.dataset.kljuc = kljuc;
  for (const s of [...kutija.children]) { if (s.classList.contains('odlazi')) continue; s.classList.add('odlazi'); s.inert = true; setTimeout(() => s.remove(), 230); }
  const d = document.createElement('div'); d.className = 'sloj'; slozi(d); kutija.appendChild(d);
  if (!odmah) { d.style.opacity = '0'; d.getBoundingClientRect(); d.style.opacity = ''; }
}
function gumb(u, natpis, radi, razred, opis) { const b = document.createElement('button'); b.type = 'button'; b.className = 'g ' + (razred || ''); if (opis) b.setAttribute('aria-label', opis); b.innerHTML = razred && razred.includes('znak') ? natpis : ''; if (!b.innerHTML) b.textContent = natpis; b.addEventListener('click', (e) => { e.stopPropagation(); radi(); }); u.appendChild(b); return b; }
function tekst(u, a, b) { const d = document.createElement('div'); d.className = 'dva'; const x = document.createElement('b'); x.textContent = a; d.appendChild(x); if (b) { const y = document.createElement('span'); y.textContent = b; d.appendChild(y); } u.appendChild(d); return d; }
const ZN = {
  natrag: '<svg viewBox="0 0 24 24"><path d="M19 12H5.5M11 6l-6 6 6 6"/></svg>',
  olovka: '<svg viewBox="0 0 24 24"><path d="M5 19l1-4L16.2 4.8a1.7 1.7 0 0 1 2.4 0l.6.6a1.7 1.7 0 0 1 0 2.4L9 18z M14 7l3 3"/></svg>',
  kriz: '<svg viewBox="0 0 24 24"><path d="M5.6 5.2C9.8 9.6 14 14.2 18.6 18.9M18.2 5.4C14.4 9.2 10 13.8 5.4 18.6"/></svg>',
};
function bocaHtml(v, h) { const s = el('svg', { viewBox: '-20 -100 40 104', width: (h * 40) / 104, height: h, 'aria-hidden': true }); boca(s, v); return s; }
function prikazi(uDodiru) {
  const m = A.otv && kModel(A.otv);
  // naslov
  if (A.pisi) {
    const p = A.pisi, k = kModel(p.id);
    pretopi($('glava'), 'ime:' + p.id, (d) => {
      const u = document.createElement('input'); u.id = 'ime'; u.maxLength = 24; u.placeholder = 'Naziv, npr. Bijelo'; u.value = k.ime; u.autocomplete = 'off'; u.setAttribute('aria-label', 'Naziv potkategorije'); u.enterKeyHint = 'done';
      u.addEventListener('input', () => { k.ime = u.value; const z = kZiv(k.id); if (z) z.ime = u.value; });
      u.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); gotovoIme(); } if (e.key === 'Escape') { u.value = p.staro || ''; gotovoIme(); } });
      d.appendChild(u); gumb(d, 'Gotovo', gotovoIme, 'pun');
    }, uDodiru);
    const u = $('ime'); if (u && document.activeElement !== u) { u.focus({ preventScroll: true }); if (p.staro) u.select(); }
  } else if (m) pretopi($('glava'), 'otv:' + m.id + ':' + m.ime, (d) => {
    gumb(d, ZN.natrag, zatvori, 'znak', 'Natrag');
    const h = document.createElement('h1'); h.textContent = m.ime; d.appendChild(h);
    gumb(d, ZN.olovka, () => { A.pisi = { id: m.id, staro: m.ime }; prikazi(true); }, 'znak', 'Preimenuj');
    gumb(d, ZN.kriz, () => obrisiKat(m.id), 'znak desno', 'Obriši potkategoriju');
  });
  else { const n = M.kat.reduce((s, k) => s + k.vina.length, 0); pretopi($('glava'), 'pregled:' + n, (d) => { const h = document.createElement('h1'); h.textContent = 'Planirano analizirati'; d.appendChild(h); const s = document.createElement('span'); s.className = 'koliko'; s.textContent = vina(n); d.appendChild(s); }); }
  // ladica
  const L = $('ladica'), v = A.vino && VINO[A.vino], s = M.ladica[0] && VINO[M.ladica[0]];
  if (A.poruka) pretopi(L, 'poruka:' + A.poruka.tekst, (d) => { tekst(d, A.poruka.tekst); if (A.poruka.vrati) gumb(d, 'Vrati', () => { const p = A.poruka; A.poruka = null; if (p && p.vrati) p.vrati(); uskladi(); prikazi(); }, 'pun'); });
  else if (A.biraj) pretopi(L, 'biraj:' + A.biraj.v.id, (d) => { d.appendChild(bocaHtml(A.biraj.v, 60)); tekst(d, 'Kamo s vinom?', `${A.biraj.v.naziv} · dodirni mjesto`); gumb(d, 'Odustani', () => { A.biraj = null; prikazi(); }); });
  else if (v) pretopi(L, 'vino:' + v.id, (d) => {
    d.classList.add('odabrano'); tekst(d, v.naziv, `${v.vinarija} · ${v.regija}`);
    gumb(d, 'Analiziraj', () => { A.poruka = { tekst: `U aplikaciji se ovdje otvara nova analiza: ${v.naziv}.`, kraj: performance.now() + 4200 }; prikazi(); }, 'pun');
    gumb(d, 'Premjesti', () => { const x = v; zatvori(); A.biraj = { v: x }; prikazi(); });
    gumb(d, ZN.kriz, () => makniVino(v.id), 'znak', 'Makni vino');
  });
  else if (s) pretopi(L, 'trazi:' + s.id, (d) => { d.classList.add('vuci'); d.appendChild(bocaHtml(s, 60)); const t = tekst(d, s.naziv, `${s.vinarija} · ${s.regija}`), c = document.createElement('i'); c.textContent = 'Primjer iz Traži'; t.prepend(c); gumb(d, 'Spremi', () => pocniBirati(s), 'pun'); });
  else pretopi(L, 'prazno', (d) => tekst(d, 'Sva ogledna vina su spremljena.'));
  document.body.classList.toggle('bira', !!A.biraj);
}
function pocniBirati(v) { if (A.pisi) gotovoIme(); if (A.otv) return spremi(v, A.otv); A.poruka = null; A.biraj = { v }; prikazi(); }

// ——— povlačenje boce prstom ———
(function () {
  const L = $('ladica'); let d = null;
  const nad = (x, y) => {
    const r = $('pozornica').getBoundingClientRect(); if (y > r.bottom || y < r.top) return null;
    const z = $('crtez').getBoundingClientRect(), X = x - z.left, Y = y - z.top; let naj = null;
    for (const k of [...A.kat, A.plus]) { if (k.brise) continue; const b = k === A.plus ? k.mj : A.otv === k.id ? k.G : k.mj; if (A.otv && k.id !== A.otv) continue; const dx = Math.max(b.x - X, 0, X - b.x - b.w), dy = Math.max(b.y - Y, 0, Y - b.y - b.h), q = dx * dx + dy * dy; if (q < 700 && (!naj || q < naj.q)) naj = { k, q }; }
    return naj && naj.k;
  };
  L.addEventListener('pointerdown', (e) => {
    if (e.button || e.target.closest('button') || !e.target.closest('.vuci') || !M.ladica[0]) return;
    d = { id: e.pointerId, x: e.clientX, y: e.clientY, v: VINO[M.ladica[0]], ide: false }; L.setPointerCapture(e.pointerId);
  });
  L.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return;
    if (!d.ide && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7) { d.ide = true; if (A.pisi) gotovoIme(); const g = el('g', { class: 'leti' }, $('zrak')); boca(g, d.v); d.g = g; d.p = izLadice(); L.classList.add('prazna'); }
    if (!d.ide) return;
    d.cx = e.clientX; d.cy = e.clientY - 26; A.nosim = d;
    A.nad = nad(e.clientX, e.clientY - 44);
  });
  const kraj = (e) => {
    if (!d || e.pointerId !== d.id) return; const x = d; d = null; A.nosim = null; const k = A.nad; A.nad = null; L.classList.remove('prazna');
    if (!x.ide) { if (e.type === 'pointerup') pocniBirati(x.v); return; }
    const od = { ...x.p }; x.g.remove();
    if (k === A.plus) { A.biraj = { v: x.v }; naPlus(); return; }
    if (k) return spremi(x.v, k.id, od);
    const L2 = { v: x.v, od, faza: 'vrati', t: 0, g: el('g', { class: 'leti' }, $('zrak')) }; boca(L2.g, x.v); A.let.push(L2);
  };
  L.addEventListener('pointerup', kraj); L.addEventListener('pointercancel', kraj);
  $('lista').addEventListener('click', () => { if (A.pisi) return gotovoIme(); if (A.biraj) { A.biraj = null; prikazi(); } else if (A.otv) zatvori(); });
  addEventListener('keydown', (e) => { if (e.key !== 'Escape' || A.pisi) return; if (A.biraj) { A.biraj = null; prikazi(); } else if (A.vino) { A.vino = null; prikazi(); } else zatvori(); });
})();

// ——— sličice ———
let zadnje = 0;
function kadar(ts) {
  requestAnimationFrame(kadar);
  const dt = Math.min(0.034, Math.max(0, (ts - zadnje) / 1000)); zadnje = ts; if (!A.sc || !A.W) return;
  T += MIRNO ? 0 : dt;
  const k1 = MIRNO ? 0.034 * 12 : dt; // (bez pokreta: sve stigne odmah)
  let otv = 0, uz = null;
  for (const k of A.kat) if (k.o.x > otv) { otv = k.o.x; uz = k; }
  A.o = otv; A.uz = uz;
  const plusZ = A.nad === A.plus ? 1 : A.biraj ? 0.35 + 0.25 * Math.sin(T * 4) : 0;
  for (const k of [...A.kat, A.plus]) {
    for (const s of [k.sl.x, k.sl.y, k.sl.w, k.sl.h, k.o, k.p, k.z]) s.korak(k1);
    k.z.na(k === A.plus ? plusZ : A.nad === k ? 1 : A.biraj && !(gdjeJe(A.biraj.v.id) || {}).vina?.includes(A.biraj.v.id) ? 0.35 + 0.25 * Math.sin(T * 4 + k.sj) : A.biraj ? (gdjeJe(A.biraj.v.id).id === k.id ? 0 : 0.35 + 0.25 * Math.sin(T * 4 + k.sj)) : 0);
  }
  const L = $('lista'), vis = Math.max(A.visina, otv > 0.01 && uz.ot ? uz.ot.vrh + uz.ot.y + uz.ot.h + 10 : 0, A.H);
  if (A.vis !== vis) { A.vis = vis; $('crtez').style.height = vis + 'px'; }
  KORAK = k1;
  if (A.sc.prije) A.sc.prije(T, k1, A);
  for (const k of [...A.kat]) crtajK(k, k1, otv, uz);
  A.kat = A.kat.filter((k) => { if (k.brise && k.p.x < 0.004) { k.g.remove(); return false; } return true; });
  // „nova”
  const P = A.plus, pv = 1 - meko(otv, 0, 0.55);
  P.G = { x: P.sl.x.x, y: P.sl.y.x, w: P.sl.w.x, h: P.sl.h.x, z: P.z.x, t: T, dt, W: A.W, H: A.H };
  set(P.g, { opacity: F(pv * 10) / 10, style: pv < 0.05 ? 'visibility:hidden' : '' });
  set(P.dodir, { x: F(P.G.x), y: F(P.G.y), width: F(P.G.w), height: F(P.G.h) });
  P.lik.crtaj(P.G);
  leti(k1, dt);
  if (A.poruka && ts > A.poruka.kraj) { A.poruka = null; prikazi(); }
}
function crtajK(k, k1, otv, uz) {
  KORAK = k1;
  if (k.od) prilagodi(k, k1);
  const o = ogr(k.o.x, 0, 1.02), s = k.sl, q = k.ot || { x: 0, y: 0, w: 1, h: 1, vrh: 0 }, G = (k.G = k.G || {});
  G.sx = s.x.x; G.sy = s.y.x; G.sw = s.w.x; G.sh = s.h.x;
  G.x = mix(G.sx, q.x, o); G.y = mix(G.sy, q.y + q.vrh, o); G.w = mix(G.sw, q.w, o); G.h = mix(G.sh, q.h, o);
  G.o = o; G.p = ogr(k.p.x, 0, 1); G.z = k.z.x; G.t = T; G.W = A.W; G.H = A.H; G.ot = q; G.sj = k.sj; G.n = k.vina.length; G.ime = k.ime; const sk = ogr(G.h / q.h, 0, 1.05); G.prvi = q.prvi * sk; G.rh = q.rh * sk; /* redci se skupljaju zajedno s oblikom, pa nikad ne izađu iz njega */ G.pise = !!(A.pisi && A.pisi.id === k.id);
  for (const kv of k.vina) { kv.p.korak(k1); kv.i.korak(k1); kv.z.na(A.vino === kv.v.id ? 1 : 0).korak(k1); }
  // ostale se odmaknu i ugase dok je jedna otvorena
  let vid = 1, dx = 0, dy = 0;
  if (uz && uz !== k) { const g = uz.G, b = meko(otv, 0, 0.7); vid = 1 - b; const ax = G.sx + G.sw / 2 - (uz.sl.x.x + uz.sl.w.x / 2), ay = G.sy + G.sh / 2 - (uz.sl.y.x + uz.sl.h.x / 2), l = Math.hypot(ax, ay) || 1; dx = (ax / l) * 70 * otv; dy = (ay / l) * 70 * otv; }
  if (k.brise) vid *= meko(k.p.x, 0.12, 0.9);
  set(k.g, { opacity: F(vid * 100) / 100, transform: dx || dy ? `translate(${F(dx)} ${F(dy)})` : '', style: vid < 0.02 ? 'visibility:hidden' : '' });
  k.lik.crtaj(G, k);
  const D = k.brise ? { x: 0, y: -999, w: 1, h: 1 } : A.otv === k.id ? { x: q.x, y: q.y + q.vrh, w: q.w, h: q.h } : k.mj; set(k.dodir, { x: F(D.x), y: F(D.y), width: F(D.w), height: F(D.h) });
  // redci s nazivima vina (samo dok je otvoreno)
  const vidi = meko(o, 0.5, 0.95);
  set(k.redovi, { opacity: F(vidi * 100) / 100, style: vidi < 0.02 ? 'visibility:hidden;pointer-events:none' : A.otv === k.id ? '' : 'pointer-events:none' });
  if (vidi >= 0.02) for (const kv of k.vina) {
    const r = k.lik.red(kv, G), v = kv.v, w = r.w;
    const x = r.sidro === 'middle' ? r.x : r.x, sid = r.sidro || 'start';
    kv.a.na(v.naziv, x, r.y - 9, w, r.vel || 17, 12, 1, { 'text-anchor': sid, fill: r.boja || '#F5EDE6' });
    kv.b.na(v.vinarija, x, r.y + 11, w, 13, 11, 1, { 'text-anchor': sid, fill: r.boja2 || r.boja || '#CDBFC6', 'fill-opacity': r.boja2 ? 1 : 0.78 });
    set(kv.red, { opacity: F(ogr(kv.p.x) * (r.vid === undefined ? 1 : r.vid) * 100) / 100, transform: r.kut ? `rotate(${F(r.kut)} ${F(r.x)} ${F(r.y)})` : '', tabindex: o > 0.9 ? 0 : -1, 'aria-pressed': A.vino === v.id });
    const h = r.dodir; set(kv.dodir, { x: F(h.x), y: F(h.y), width: F(h.w), height: F(h.h) });
  }
  k.vina = k.vina.filter((kv) => { if (kv.brise && kv.p.x < 0.004) { kv.red.remove(); if (k.lik.maknuto) k.lik.maknuto(kv); return false; } return true; });
}
/** Boce u zraku: povlačenje prstom, let do mjesta, izlijevanje, povratak. */
function leti(k1, dt) {
  const stavi = (g, x, y, kut, s, op) => set(g, { transform: `translate(${F(x)} ${F(y)}) rotate(${F(kut)}) scale(${Math.round(s * 1000) / 1000})`, opacity: op === undefined ? 1 : F(op * 100) / 100 });
  const d = A.nosim;
  if (d) { const k = 1 - Math.exp(-dt * 22); d.p.kut = mix(d.p.kut, ogr((d.cx - d.p.x) * 0.7, -26, 26), k); d.p.x = mix(d.p.x, d.cx, k); d.p.y = mix(d.p.y, d.cy + 26, k); d.p.s = mix(d.p.s, 0.86, k * 0.5); stavi(d.g, d.p.x, d.p.y, d.p.kut, d.p.s); }
  const z = $('crtez').getBoundingClientRect();
  A.let = A.let.filter((L) => {
    L.t += k1;
    if (L.faza === 'vrati') { const e = izLadice(), k = meko(L.t / 0.42); stavi(L.g, mix(L.od.x, e.x, k), mix(L.od.y, e.y, k), mix(L.od.kut, 0, k), mix(L.od.s, e.s, k), 1 - meko(L.t, 0.34, 0.46)); if (L.t > 0.46) { L.g.remove(); return false; } return true; }
    const K = L.k, lik = K.lik, c = lik.ulaz(K.G, L.v, K.vina.length - (L.kv ? 1 : 0), L), kraj = { x: z.left + c.x, y: z.top + c.y, kut: c.kut || 0, s: c.s || 0.4 };
    if (L.faza === 'leti') {
      const tr = c.traje || 0.72, k = ogr(L.t / tr), e = k * k * (3 - 2 * k), dug = Math.hypot(kraj.x - L.od.x, kraj.y - L.od.y);
      const p = c.put ? c.put(k, L.od, z) : { x: mix(L.od.x, kraj.x, e), y: mix(L.od.y, kraj.y, e) - Math.sin(Math.PI * e) * (c.luk === undefined ? ogr(dug * 0.28, 30, 110) : c.luk) };
      stavi(L.g, p.x, p.y, p.kut === undefined ? mix(L.od.kut, kraj.kut, meko(k, 0.35, 1)) : p.kut, p.s === undefined ? mix(L.od.s, kraj.s, e) : p.s, p.vid);
      if (k >= 1) { L.faza = 'lije'; L.t = 0; sleti(L); if (lik.odmah) { L.g.remove(); return false; } }
      return true;
    }
    const lije = lik.lije || 0.05; if (L.kv) L.kv.tok = ogr(L.t / lije);
    stavi(L.g, kraj.x, kraj.y, kraj.kut, kraj.s, 1 - meko(L.t, lije, lije + 0.26));
    if (L.t > lije + 0.26) { L.g.remove(); if (L.kv) L.kv.tok = undefined; return false; }
    return true;
  });
}

// ——— scena ———
function svijet() {
  const c = $('svijet'), { W, H, sc } = A, r = Math.min(2, devicePixelRatio || 1); c.width = Math.round(W * r); c.height = Math.round(H * r);
  const x = c.getContext('2d'); x.scale(r, r); sc.svijet(x, W, H, sjeme(sc.id * 7919));
}
function ucitaj(i) {
  A.i = i; A.sc = SCENE[i]; A.otv = null; A.vino = null; A.biraj = null; A.poruka = null; A.pisi = null;
  for (const L of A.let) L.g.remove(); A.let = [];
  $('kate').textContent = ''; $('iza').textContent = ''; $('ispred').textContent = ''; $('def').textContent = ''; A.kat = [];
  if (A.sc.def) A.sc.def($('def')); if (A.sc.iza) A.sc.iza($('iza'), $('ispred'));
  const g = el('g', { class: 'kat plus', role: 'button', tabindex: 0, 'aria-label': 'Nova potkategorija' }, $('kate')), u = el('g', null, g);
  A.plus = { g, sl: pl(), o: new Opruga(0), p: new Opruga(1), z: new Opruga(0, 120), sj: 5, lik: A.sc.plus(u), dodir: el('rect', { class: 'dodir', rx: 18 }, g) };
  g.addEventListener('click', (e) => { e.stopPropagation(); if (A.otv) zatvori(); else naPlus(); });
  g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); naPlus(); } });
  document.body.dataset.scena = A.sc.id; $('lista').scrollTop = 0;
  svijet(); uskladi(true); prikazi();
}
