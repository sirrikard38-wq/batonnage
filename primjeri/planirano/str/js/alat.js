'use strict';
// Zajednički alat: SVG čvorovi, opruge, nasumični brojevi, glatke krivulje, tekst koji uvijek stane, boce.
const NS = 'http://www.w3.org/2000/svg';
const F = (n) => Math.round(n * 10) / 10;
/** Novi SVG čvor (s atributima, u roditelju). */
function el(vrsta, a, u) { const e = document.createElementNS(NS, vrsta); if (a) for (const k in a) e.setAttribute(k, a[k]); if (u) u.appendChild(e); return e; }
/** Atributi se pišu samo kad se promijene. */
function set(e, a) { const m = e._a || (e._a = {}); for (const k in a) if (m[k] !== a[k]) { m[k] = a[k]; e.setAttribute(k, a[k]); } return e; }
function txt(e, s) { if (e._t !== s) { e._t = s; e.textContent = s; } }
const mix = (a, b, k) => a + (b - a) * k;
const ogr = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const meko = (x, a = 0, b = 1) => { x = ogr((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const TAU = Math.PI * 2;
/** Ponovljivi nasumični brojevi iz sjemena. */
function sjeme(n) { n = n | 0; return () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const izSlova = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };

/** Opruga bez odskakanja (c = 1) ili s malo odskoka (c < 1). */
/** Koliko je prošlo od prošle sličice (s); postavlja ga jezgra. */
let KORAK = 1 / 60;
class Opruga {
  constructor(x = 0, k = 90, c = 1) { this.x = x; this.v = 0; this.cilj = x; this.k = k; this.c = 2 * Math.sqrt(k) * c; }
  na(x) { this.cilj = x; return this; }
  odmah(x) { this.x = this.cilj = x; this.v = 0; return this; }
  korak(dt) {
    if (this.x === this.cilj && this.v === 0) return false;
    for (let n = Math.max(1, Math.ceil(dt / 0.009)), h = dt / n; n--;) { this.v += (this.k * (this.cilj - this.x) - this.c * this.v) * h; this.x += this.v * h; }
    if (Math.abs(this.cilj - this.x) < 0.0008 * Math.max(1, Math.abs(this.cilj)) && Math.abs(this.v) < 0.01 * Math.max(1, Math.abs(this.cilj))) { this.x = this.cilj; this.v = 0; }
    return true;
  }
}

/** Glatka krivulja kroz točke. */
function glatko(t, zatvoreno, nastavi) {
  const n = t.length, g = (i) => (zatvoreno ? t[(i + n) % n] : t[i < 0 ? 0 : i >= n ? n - 1 : i]);
  let d = (nastavi ? 'L' : 'M') + F(t[0][0]) + ' ' + F(t[0][1]);
  for (let i = 0; i < (zatvoreno ? n : n - 1); i++) {
    const a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2);
    d += 'C' + F(b[0] + (c[0] - a[0]) / 6) + ' ' + F(b[1] + (c[1] - a[1]) / 6) + ' ' + F(c[0] - (e[0] - b[0]) / 6) + ' ' + F(c[1] - (e[1] - b[1]) / 6) + ' ' + F(c[0]) + ' ' + F(c[1]);
  }
  return zatvoreno ? d + 'Z' : d;
}
/** Nepravilna mrlja: isti `q` daje isti oblik. */
function mrlja(cx, cy, rx, ry, n, sj, grub = 0.1) {
  const q = sjeme(sj), t = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (q() - 0.5) * 0.25, r = 1 + (q() - 0.5) * 2 * grub; t.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]); }
  return t;
}
/** Uzorkovani profil: točke [v, vrijednost] → vrijednost u v (glatko). */
function profil(t, v) {
  if (v <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (v <= t[i][0]) {
    const a = t[i - 1], b = t[i], z = t[i - 2] || a, c = t[i + 1] || b, k = (v - a[0]) / (b[0] - a[0]), h = b[0] - a[0];
    const m0 = b[0] === z[0] ? 0 : ((b[1] - z[1]) / (b[0] - z[0])) * h, m1 = c[0] === a[0] ? 0 : ((c[1] - a[1]) / (c[0] - a[0])) * h, k2 = k * k, k3 = k2 * k;
    return (2 * k3 - 3 * k2 + 1) * a[1] + (k3 - 2 * k2 + k) * m0 + (-2 * k3 + 3 * k2) * b[1] + (k3 - k2) * m1;
  }
  return t[t.length - 1][1];
}

// ——— tekst koji uvijek stane ———
const PISMA = {
  naslov: (px) => `400 ${px}px "DM Serif Display", Georgia, serif`,
  tekst: (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`,
  ruka: (px) => `700 ${px}px Caveat, "Segoe Print", cursive`,
  karta: (px) => `italic 600 ${px}px "EB Garamond", Georgia, serif`,
};
const mjera = document.createElement('canvas').getContext('2d');
function sirina(s, font) { mjera.font = font; return mjera.measureText(s).width; }
/** Veličina i redci u kojima natpis stane u širinu: najprije manja slova, pa dva retka, na kraju trotočka. */
function stane(s, pismo, w, od, najmanje, redaka = 2, vis = 999) {
  s = s.trim() || ' ';
  let px = od;
  while (px > najmanje && sirina(s, pismo(px)) > w) px -= 0.5;
  if (sirina(s, pismo(px)) <= w) return { px, r: [s] };
  if (redaka > 1 && s.includes(' ')) {
    let naj = null;
    for (let i = s.indexOf(' '); i > 0; i = s.indexOf(' ', i + 1)) { const a = s.slice(0, i), b = s.slice(i + 1), m = Math.max(sirina(a, pismo(100)), sirina(b, pismo(100))); if (!naj || m < naj.m) naj = { m, r: [a, b] }; }
    px = Math.min(od, (w / naj.m) * 100, vis / 1.96);
    if (px >= Math.min(najmanje, 11.5)) return { px, r: naj.r };
  }
  px = najmanje; let t = s; while (t.length > 1 && sirina(t + '…', pismo(px)) > w) t = t.slice(0, -1);
  return { px, r: [t.trimEnd() + '…'] };
}
/** Natpis u SVG-u koji sam bira veličinu i broj redaka. */
class Natpis {
  constructor(u, pismo, a) { this.e = el('text', { 'text-anchor': 'middle', ...a }, u); this.r = [el('tspan', null, this.e), el('tspan', null, this.e)]; this.pismo = pismo; this.kljuc = ''; }
  /** x, y je sredina natpisa; `s` dodatno mjerilo (pri povećavanju). */
  na(s, x, y, w, od, najmanje, redaka = 2, a) {
    const kljuc = s + '|' + Math.round(w) + '|' + od + '|' + SLOVA_VERZIJA + '|' + Math.round(this.vis || 999);
    if (kljuc !== this.kljuc) { this.kljuc = kljuc; this.f = stane(s, this.pismo, w, od, najmanje, redaka, this.vis); set(this.e, { style: 'font:' + this.pismo(this.f.px) }); }
    const { px, r } = this.f, lh = px * 0.98;
    r.forEach((t, i) => { txt(this.r[i], t); set(this.r[i], { x: F(x), y: F(y + px * 0.34 + (i - (r.length - 1) / 2) * lh) }); });
    if (r.length < 2) txt(this.r[1], '');
    if (a) set(this.e, a);
    this.w = Math.max(...r.map((t) => sirina(t, this.pismo(px)))); this.h = lh * r.length;
    return this;
  }
}
let SLOVA_VERZIJA = 0;

// ——— boje ———
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(ogr(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const boja = (a, b, k) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => mix(v, y[i], k))); };
const svjetlije = (h, k) => boja(h, '#ffffff', k), tamnije = (h, k) => boja(h, '#000000', k);
const sjaj = (h) => { const [r, g, b] = rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
/** Boja slova koja se na podlozi sigurno vidi. */
const naPodlozi = (h) => (sjaj(h) > 0.5 ? '#1D0D08' : '#FFF6EC');

// ——— boca (uspravna, dno u 0,0, visina 100) ———
const BOCE = {
  bordeaux: 'M-13 0V-55C-13 -66 -5 -67 -5 -78V-97H5V-78C5 -67 13 -66 13 -55V0Q0 3 -13 0Z',
  burgundija: 'M-14.5 0V-42C-14.5 -60 -5 -66 -5 -82V-97H5V-82C5 -66 14.5 -60 14.5 -42V0Q0 3 -14.5 0Z',
  flauta: 'M-11 0V-48C-11 -66 -4.6 -76 -4.6 -88V-97H4.6V-88C4.6 -76 11 -66 11 -48V0Q0 3 -11 0Z',
  pjenusac: 'M-16 0V-40C-16 -60 -5.4 -66 -5.4 -84V-96H5.4V-84C5.4 -66 16 -60 16 -40V0Q0 3.4 -16 0Z',
};
const OBLIK = { crno: 'bordeaux', bijelo: 'burgundija', rose: 'flauta', pjenusavo: 'pjenusac', desertno: 'flauta' };
const STAKLO = { crno: '#1F3A2A', bijelo: '#4E6237', rose: '#D98C7C', pjenusavo: '#24402F', desertno: '#7A4A16' };
const KAPICA = { crno: '#8E2436', bijelo: '#D9BC58', rose: '#F0B3A4', pjenusavo: '#E3C765', desertno: '#C98A2B' };
/** Nacrta bocu u `u` (100 visoka, stoji u ishodištu). */
function boca(u, v) {
  const g = el('g', { class: 'boca' }, u), d = BOCE[OBLIK[v.vrsta]], s = STAKLO[v.vrsta];
  el('path', { d, fill: s }, g);
  el('path', { d, fill: 'url(#b-sjena)' }, g);
  el('path', { d: 'M-5.6 -78V-97.6H5.6V-78Q0 -76 -5.6 -78Z', fill: KAPICA[v.vrsta] }, g);
  el('path', { d: 'M-5.6 -78V-97.6H-1.6V-77.2Z', fill: 'rgba(255,255,255,.28)' }, g);
  const w = OBLIK[v.vrsta] === 'flauta' ? 9.6 : 12.4;
  el('path', { d: `M${-w} -40Q0 -38 ${w} -40V-13Q0 -11 ${-w} -13Z`, fill: '#F3E9D6' }, g);
  el('path', { d: `M${-w} -36.6Q0 -34.6 ${w} -36.6M${-w} -16.4Q0 -14.4 ${w} -16.4`, stroke: v.boja, 'stroke-width': 1.5, fill: 'none' }, g);
  el('path', { d: `M${-w * 0.55} -27.4H${w * 0.55}M${-w * 0.35} -23H${w * 0.35}`, stroke: '#4A342B', 'stroke-width': 1.7, 'stroke-linecap': 'round', fill: 'none' }, g);
  el('path', { d: `M${-w + 2.4} -52V-6`, stroke: 'rgba(255,255,255,.3)', 'stroke-width': 1.8, 'stroke-linecap': 'round', fill: 'none' }, g);
  return g;
}
