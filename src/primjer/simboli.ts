// Primjer „Simbol akademije” (nije za main): deset simbola u koje je uklopljen broj sekundi provedenih u učenju.
// Svaki je crtež na platnu, širine po broju znamenki: `n` klizi (1 → 2 → 3…), pa se simbol glatko širi, a ne zamijeni.
// Ishodište: x = 0 u sredini, y = 0 na vrhu, visina V. Mala inačica (bez broja) stane u 32 × 32, ishodište u sredini.
import { mix } from '../theme';

export type G = CanvasRenderingContext2D;
export type Boje = { zlato: string; vino: string; tlo: string; slova: string };
/** `cifre` = broj kao tekst; `n` = za koliko je znamenki simbol upravo širok. */
export type Ulaz = { g: G; n: number; cifre: string; b: Boje };
export type Simbol = { id: string; ime: string; opis: string; sirina: (n: number) => number; crtaj: (u: Ulaz) => void; mali: (g: G, b: Boje) => void };

export const V = 100;
const NASLOV = "'DM Serif Display', Georgia, serif";
const TIJELO = 'Manrope, system-ui, sans-serif';
const PERO = "'Playball', 'DM Serif Display', Georgia, serif";
const TAU = Math.PI * 2;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sluc = (i: number) => {
  const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};
export const a = (hex: string, k: number) => {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex);
  return m ? `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${k})` : hex;
};
/** Vrijednost između dva cijela broja znamenki. */
const izmedju = (T: number[], n: number) => {
  const i = clamp(Math.floor(n) - 1, 0, T.length - 1), j = Math.min(i + 1, T.length - 1);
  return lerp(T[i], T[j], clamp(n - 1 - i));
};
function potez(g: G, boja: string, w = 1.5) {
  g.strokeStyle = boja;
  g.lineWidth = w;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.stroke();
}
function ispuni(g: G, boja: string | CanvasGradient) {
  g.fillStyle = boja;
  g.fill();
}
function kutija(g: G, x: number, y: number, w: number, h: number, r: number) {
  const q = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + q, y);
  g.arcTo(x + w, y, x + w, y + h, q);
  g.arcTo(x + w, y + h, x, y + h, q);
  g.arcTo(x, y + h, x, y, q);
  g.arcTo(x, y, x + w, y, q);
  g.closePath();
}
function krug(g: G, x: number, y: number, r: number) {
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
}
/** Glatka zatvorena crta kroz točke. */
function oblina(g: G, P: [number, number][]) {
  const m = P.length;
  g.beginPath();
  for (let i = 0; i < m; i++) {
    const p = P[i], q = P[(i + 1) % m], sx = (p[0] + q[0]) / 2, sy = (p[1] + q[1]) / 2;
    if (!i) g.moveTo((P[m - 1][0] + p[0]) / 2, (P[m - 1][1] + p[1]) / 2);
    g.quadraticCurveTo(p[0], p[1], sx, sy);
  }
  g.closePath();
}

/** Znamenke: jedinice uvijek stoje desno, a nova vodeća znamenka naraste na mjestu koje se za nju otvara. */
function znamenke(u: Ulaz, p: number, na: (c: string, x: number, vid: number, j: number) => void) {
  const d = ((u.n - 1) / 2) * p;
  for (let j = 0; j < u.cifre.length; j++) {
    const vid = clamp(u.n - j);
    if (vid > 0.01) na(u.cifre[u.cifre.length - 1 - j], d - j * p + ((1 - vid) * p) / 2, vid, j);
  }
}
/** Crta oko točke (x, y) umanjeno `k` puta (znamenka koja raste). */
function umanji(g: G, x: number, y: number, k: number, crtaj: () => void) {
  if (k > 0.995) return crtaj();
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  g.translate(-x, -y);
  crtaj();
  g.restore();
}
/** Broj u jednoj boji; `y` je sredina znamenki. */
function broj(u: Ulaz, y: number, p: number, vel: number, pismo: string, boja: string, x0 = 0, visina = 0.345) {
  const { g } = u;
  g.save();
  g.font = `${pismo === TIJELO ? '800 ' : ''}${vel}px ${pismo}`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const ga = g.globalAlpha;
  znamenke(u, p, (c, x, vid) => {
    g.globalAlpha = ga * vid;
    g.fillStyle = boja;
    umanji(g, x + x0, y, vid, () => g.fillText(c, x + x0, y + vel * visina));
  });
  g.restore();
}

/* ———————————— kapa s kićankom (za čašu i grozd) ———————————— */
/** Ploča kape: sredina (x, y), pola širine i pola visine; `glava` = pola širine dijela na glavi, `dolje` = dokle siže. */
function kapa(g: G, b: Boje, x: number, y: number, w: number, h: number, glava: number, dolje: number, kicanka: number, lw = 1.5) {
  const rub = (q: number) => y + h * (1 - q / w);
  g.beginPath();
  g.moveTo(x - glava, dolje);
  g.lineTo(x - glava, rub(glava));
  g.lineTo(x, y + h);
  g.lineTo(x + glava, rub(glava));
  g.lineTo(x + glava, dolje);
  g.quadraticCurveTo(x, dolje + glava * 0.28, x - glava, dolje);
  g.closePath();
  ispuni(g, mix(b.tlo, b.zlato, 0.14));
  potez(g, b.zlato, lw);
  g.beginPath();
  g.moveTo(x - w, y);
  g.lineTo(x, y - h);
  g.lineTo(x + w, y);
  g.lineTo(x, y + h);
  g.closePath();
  ispuni(g, mix(b.tlo, b.zlato, 0.3));
  potez(g, b.zlato, lw);
  // kićanka: od gumba u sredini do desnog kuta pa dolje
  const kx = x + w * 0.985;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + w * 0.55, y + h * 0.1, kx, y + 0.6);
  g.lineTo(kx, y + kicanka * 0.45);
  potez(g, b.zlato, lw * 0.85);
  const ky = y + kicanka * 0.42, kw = lw * 1.75;
  g.beginPath();
  g.moveTo(kx - kw * 0.45, ky);
  g.lineTo(kx + kw * 0.45, ky);
  g.lineTo(kx + kw, y + kicanka);
  g.quadraticCurveTo(kx, y + kicanka + lw * 0.9, kx - kw, y + kicanka);
  g.closePath();
  ispuni(g, mix(b.vino, '#FFFFFF', 0.12));
  potez(g, b.zlato, lw * 0.6);
  krug(g, x, y, lw * 0.95);
  ispuni(g, b.zlato);
}

/* ———————————— 1 · čaša s kapom ———————————— */
// za 1, 2, 3… znamenki druga čaša: flauta, degustacijska, bordoška, burgundska, široka
const RUB = [12, 16.5, 23, 29, 46, 55], TRBUH = [14.5, 23, 31, 40, 48.5, 57.5], NAJSIRE = [0.52, 0.6, 0.6, 0.6, 0.42, 0.42], KALEZ = [48, 46, 45, 44, 41, 41];
function kalez(g: G, R: number, M: number, k: number, H: number, y0: number) {
  g.beginPath();
  g.moveTo(-R, y0);
  g.bezierCurveTo(-R - (M - R) * 0.35, y0 + k * H * 0.42, -M, y0 + k * H * 0.66, -M, y0 + k * H);
  g.bezierCurveTo(-M, y0 + k * H + (1 - k) * H * 0.58, -M * 0.56, y0 + H, 0, y0 + H);
  g.bezierCurveTo(M * 0.56, y0 + H, M, y0 + k * H + (1 - k) * H * 0.58, M, y0 + k * H);
  g.bezierCurveTo(M, y0 + k * H * 0.66, R + (M - R) * 0.35, y0 + k * H * 0.42, R, y0);
}
/** Pola širine kaleža na visini y (gornja krivulja). */
function polaNa(R: number, M: number, k: number, H: number, dy: number) {
  let px = R, py = 0;
  for (let i = 1; i <= 30; i++) {
    const t = i / 30, q = 1 - t;
    const x = q * q * q * R + 3 * q * q * t * (R + (M - R) * 0.35) + 3 * q * t * t * M + t * t * t * M;
    const y = q * q * q * 0 + 3 * q * q * t * k * H * 0.42 + 3 * q * t * t * k * H * 0.66 + t * t * t * k * H;
    if (y >= dy) return lerp(px, x, (dy - py) / (y - py || 1));
    px = x;
    py = y;
  }
  return M;
}
function casa(u: Ulaz) {
  const { g, n, b } = u, y0 = 25;
  const R = izmedju(RUB, n), M = izmedju(TRBUH, n), k = izmedju(NAJSIRE, n), H = izmedju(KALEZ, n);
  const ys = y0 + H * 0.25, ws = polaNa(R, M, k, H, ys - y0);
  // stalak i podnožje
  g.beginPath();
  g.moveTo(0, y0 + H);
  g.lineTo(0, 94);
  potez(g, b.zlato, 1.9);
  g.beginPath();
  g.ellipse(0, 95, 13 + M * 0.14, 2.7, 0, 0, TAU);
  ispuni(g, mix(b.tlo, b.zlato, 0.14));
  potez(g, b.zlato, 1.4);
  // vino
  g.save();
  kalez(g, R, M, k, H, y0);
  ispuni(g, a(b.tlo, 0.55));
  g.clip();
  g.fillStyle = b.vino;
  g.fillRect(-M - 2, ys, 2 * M + 4, H + 4);
  g.beginPath();
  g.ellipse(0, ys, ws, 2.6, 0, 0, TAU);
  ispuni(g, mix(b.vino, '#FFFFFF', 0.2));
  g.restore();
  kalez(g, R, M, k, H, y0);
  potez(g, b.zlato, 1.6);
  broj(u, ys + 2 + (y0 + H - ys) * izmedju([0.4, 0.43, 0.43, 0.42, 0.37, 0.37], n), izmedju([13.8, 13.8, 13.8, 13.6, 13.2, 13.2], n), izmedju([26, 25, 25, 24.6, 24, 24], n), NASLOV, b.slova);
  kapa(g, b, 0, y0 - 9, R + 10, 6.8, R - 0.4, y0 + 0.5, 23);
}
function casaMala(g: G, b: Boje) {
  g.beginPath();
  g.moveTo(0, 6);
  g.lineTo(0, 13.4);
  g.moveTo(-5.4, 13.8);
  g.lineTo(5.4, 13.8);
  potez(g, b.zlato, 1.5);
  g.save();
  g.translate(0, -5.5);
  kalez(g, 6.2, 8.2, 0.55, 11.8, 0);
  g.save();
  g.clip();
  g.fillStyle = b.vino;
  g.fillRect(-9, 4, 18, 12);
  g.restore();
  kalez(g, 6.2, 8.2, 0.55, 11.8, 0);
  potez(g, b.zlato, 1.4);
  g.restore();
  kapa(g, b, 0, -9.4, 12, 3.9, 6, -5.3, 9.6, 1.25);
}

/* ———————————— 2 · knjige i boca ———————————— */
const KH = [60, 68, 55, 65, 58, 67], KP = 20;
function bocaStoji(g: G, b: Boje, x: number, dno: number, w: number, h: number, lw = 1.5) {
  const p = w / 2, v = w * 0.17, r = h * 0.55, s = h * 0.7;
  g.beginPath();
  g.moveTo(x - p, dno - 1.5);
  g.lineTo(x - p, dno - r);
  g.bezierCurveTo(x - p, dno - r - (s - r) * 0.75, x - v, dno - s + (s - r) * 0.25, x - v, dno - s);
  g.lineTo(x - v, dno - h);
  g.lineTo(x + v, dno - h);
  g.lineTo(x + v, dno - s);
  g.bezierCurveTo(x + v, dno - s + (s - r) * 0.25, x + p, dno - r - (s - r) * 0.75, x + p, dno - r);
  g.lineTo(x + p, dno - 1.5);
  g.quadraticCurveTo(x + p, dno, x + p - 1.5, dno);
  g.lineTo(x - p + 1.5, dno);
  g.quadraticCurveTo(x - p, dno, x - p, dno - 1.5);
  g.closePath();
  ispuni(g, mix(b.tlo, '#3F6B45', 0.6));
  potez(g, b.zlato, lw);
  // kapica od voska i etiketa
  g.fillStyle = mix(b.vino, '#FFFFFF', 0.1);
  g.fillRect(x - v - lw * 0.5, dno - h - lw * 0.5, 2 * v + lw, h * 0.15);
  g.strokeStyle = b.zlato;
  g.lineWidth = lw * 0.7;
  g.strokeRect(x - v - lw * 0.5, dno - h - lw * 0.5, 2 * v + lw, h * 0.15);
  kutija(g, x - p * 0.72, dno - r * 0.82, p * 1.44, r * 0.52, 1);
  ispuni(g, a(b.slova, 0.9));
}
function knjige(u: Ulaz) {
  const { g, n, b } = u, dno = 92, cijela = KP * n + 23, x0 = -cijela / 2;
  const nagib = clamp(n - 1) * 8.5;
  const pomak = nagib / 2;
  // polica
  g.beginPath();
  g.moveTo(x0 - nagib + pomak - 5, dno + 0.8);
  g.lineTo(cijela / 2 + pomak + 5, dno + 0.8);
  potez(g, b.zlato, 2.2);
  bocaStoji(g, b, cijela / 2 + pomak - 10.5, dno, 20, 76);
  const desno = x0 + pomak + KP * n;
  const pune = [mix(b.tlo, b.vino, 0.95), mix(b.tlo, b.zlato, 0.2), mix(b.tlo, b.vino, 0.6), mix(b.tlo, b.zlato, 0.11)];
  // (slijeva nadesno: nova knjiga izađe iza one koja je dotad bila prva)
  for (let j = u.cifre.length - 1; j >= 0; j--) {
    const c = u.cifre[u.cifre.length - 1 - j], vid = clamp(n - j);
    if (vid <= 0.01) continue;
    const h = KH[j % KH.length], w = KP - 1.6, xr = desno - j * KP - 0.8 + KP * (1 - vid);
    // vodeća knjiga (uz barem još jednu) naslonjena je na iduću; kad dođe nova, uspravi se
    const kut = j ? vid * (1 - clamp(n - j - 1)) * 0.14 : 0;
    g.save();
    g.globalAlpha *= clamp(vid * 3);
    g.translate(xr - Math.sin(kut) * h, dno);
    g.rotate(kut);
    kutija(g, -w, -h, w, h, 2.5);
    ispuni(g, pune[j % pune.length]);
    potez(g, b.zlato, 1.5);
    g.beginPath();
    for (const y of [-h + 7, -h + 10, -10, -7]) {
      g.moveTo(-w + 1, y);
      g.lineTo(-1, y);
    }
    potez(g, a(b.zlato, 0.6), 1);
    g.font = `21px ${NASLOV}`;
    g.textAlign = 'center';
    g.fillStyle = b.slova;
    g.fillText(c, -w / 2, -h / 2 + 7.2);
    g.restore();
  }
}
function knjigeMale(g: G, b: Boje) {
  const dno = 12.5;
  bocaStoji(g, b, 9, dno, 7.6, 25, 1.2);
  const K: [number, number, number, string][] = [[-1, 6.6, 20, mix(b.tlo, b.vino, 0.95)], [-7.9, 6.6, 17, mix(b.tlo, b.zlato, 0.22)]];
  K.forEach(([x, w, h, f], i) => {
    g.save();
    g.translate(x - (i ? 2.6 : 0), dno);
    g.rotate(i ? 0.15 : 0);
    kutija(g, -w / 2, -h, w, h, 1.2);
    ispuni(g, f);
    potez(g, b.zlato, 1.3);
    g.beginPath();
    g.moveTo(-w / 2 + 1, -h + 4);
    g.lineTo(w / 2 - 1, -h + 4);
    potez(g, a(b.zlato, 0.75), 1);
    g.restore();
  });
  g.beginPath();
  g.moveTo(-15, dno + 0.7);
  g.lineTo(15, dno + 0.7);
  potez(g, b.zlato, 1.6);
}

/* ———————————— 3 · olovka s čepom ———————————— */
/** Olovka od vrška (−L/2, 0) do čepa (L/2, 0); `h` pola debljine, `S` duljina tijela. */
function olovka(g: G, b: Boje, S: number, h: number, vrh: number, okov: number, cep: number, lw = 1.5) {
  const L = vrh + S + okov + cep, x0 = -L / 2, x1 = x0 + vrh, x2 = x1 + S, x3 = x2 + okov, f = h * 0.62;
  // drvo
  g.beginPath();
  g.moveTo(x0, 0);
  g.lineTo(x1, -h);
  g.lineTo(x1, h);
  g.closePath();
  ispuni(g, '#D8AE7C');
  // mina: kap vina
  g.beginPath();
  g.moveTo(x0, 0);
  g.lineTo(x0 + vrh * 0.34, -h * 0.34);
  g.quadraticCurveTo(x0 + vrh * 0.43, 0, x0 + vrh * 0.34, h * 0.34);
  g.closePath();
  ispuni(g, mix(b.vino, '#FFFFFF', 0.08));
  // tijelo: tri plohe, na srednjoj stoji broj
  const tijelo = () => {
    g.beginPath();
    g.moveTo(x1, -h);
    g.lineTo(x2, -h);
    g.lineTo(x2, h);
    g.lineTo(x1, h);
    g.quadraticCurveTo(x1 - vrh * 0.1, (h + f) / 2, x1, f);
    g.quadraticCurveTo(x1 - vrh * 0.22, 0, x1, -f);
    g.quadraticCurveTo(x1 - vrh * 0.1, -(h + f) / 2, x1, -h);
    g.closePath();
  };
  tijelo();
  ispuni(g, b.vino);
  g.save();
  g.clip();
  g.fillStyle = 'rgba(255,255,255,0.16)';
  g.fillRect(x0, -h, L, h - f);
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.fillRect(x0, f, L, h - f);
  g.restore();
  tijelo();
  potez(g, b.zlato, lw);
  g.beginPath();
  g.moveTo(x1, -h);
  g.lineTo(x0, 0);
  g.lineTo(x1, h);
  potez(g, b.zlato, lw);
  // okov i čep
  kutija(g, x2, -h - 0.6, okov, 2 * h + 1.2, 1);
  ispuni(g, mix(b.zlato, b.tlo, 0.35));
  potez(g, b.zlato, lw);
  g.beginPath();
  for (const q of [0.35, 0.65]) {
    g.moveTo(x2 + okov * q, -h);
    g.lineTo(x2 + okov * q, h);
  }
  potez(g, a(b.zlato, 0.9), lw * 0.6);
  kutija(g, x3, -h - 1, cep, 2 * h + 2, h * 0.32);
  ispuni(g, '#C4935C');
  g.save();
  g.clip();
  for (let i = 0; i < 12; i++) {
    g.beginPath();
    g.ellipse(x3 + sluc(i) * cep, (sluc(i + 20) * 2 - 1) * h, h * 0.13, h * 0.06, sluc(i + 40) * 3, 0, TAU);
    ispuni(g, 'rgba(92,54,28,0.6)');
  }
  g.restore();
  kutija(g, x3, -h - 1, cep, 2 * h + 2, h * 0.32);
  potez(g, b.zlato, lw);
}
const OP = 14.4;
function olovkaVelika(u: Ulaz) {
  const { g, n, b } = u, S = n * OP + 13, L = 27 + S + 8 + 21, kut = -0.15;
  const cy = 40, tx = (-L / 2) * Math.cos(kut), ty = cy - (L / 2) * Math.sin(kut);
  // trag: vitica koju olovka piše, duža za svaku znamenku
  g.beginPath();
  g.moveTo(tx + 0.5, ty + 1);
  const y1 = 80, kraj = L / 2 - 16, val = (kraj - tx) / 3.4;
  g.bezierCurveTo(tx - 5, ty + 13, tx - 2, y1 + 5, tx + val * 0.75, y1 - 1);
  g.bezierCurveTo(tx + val * 1.25, y1 - 6, tx + val * 1.6, y1 - 4, tx + val * 2, y1);
  g.bezierCurveTo(tx + val * 2.5, y1 + 5, kraj + 5, y1 + 6, kraj + 9, y1 - 3);
  g.bezierCurveTo(kraj + 11.5, y1 - 11, kraj, y1 - 12.5, kraj - 0.5, y1 - 6);
  g.bezierCurveTo(kraj - 0.5, y1 - 2.5, kraj + 4, y1 - 2.4, kraj + 4.4, y1 - 5.4);
  potez(g, mix(b.vino, '#FFFFFF', 0.24), 2);
  g.save();
  g.translate(0, cy);
  g.rotate(kut);
  olovka(g, b, S, 13.5, 27, 8, 21);
  broj(u, 0, OP, 20.5, NASLOV, b.slova, (27 - 29) / 2 + 0.5);
  g.restore();
}
function olovkaMala(g: G, b: Boje) {
  g.beginPath();
  g.moveTo(-12, 9.6);
  g.bezierCurveTo(-13, 14, -7, 14.4, -4, 12.2);
  g.bezierCurveTo(-1, 10, 2, 11, 4, 12.6);
  g.bezierCurveTo(7, 14.6, 11, 14, 12.4, 11.4);
  potez(g, mix(b.vino, '#FFFFFF', 0.3), 1.6);
  g.save();
  g.translate(0.6, -1.4);
  g.rotate(-0.7);
  olovka(g, b, 12, 4, 9, 2.6, 7, 1.25);
  g.restore();
}

/* ———————————— 4 · grozd s kapom ———————————— */
type Bobica = { kljuc: string; x: number; y: number; r: number; j: number; nova?: number };
// redovi bobica odozgo; drugi red (za jednu znamenku jedini) nosi broj
const REDOVI = [[0, 1], [1, 2, 1], [2, 3, 2, 1], [3, 4, 3, 1], [4, 5, 4, 2], [5, 6, 5, 3, 1]];
const BR = [20, 16.2, 12.9, 12.6, 12.2, 10.2];
function bobice(k: number): Bobica[] {
  const red = REDOVI[k - 1], r = BR[k - 1], p = r * 1.72, d = r * 1.5;
  const visina = 2 * r + (red.length - (red[0] ? 1 : 2)) * d, y0 = V - 2 - visina + r - (red[0] ? 0 : d);
  const o: Bobica[] = [];
  red.forEach((m, i) => {
    for (let j = 0; j < m; j++) {
      const s = i * 7 + j, nepar = i === 1 ? 0 : 1;
      o.push({ kljuc: `${i}-${j}`, x: ((m - 1) / 2 - j) * p + nepar * (sluc(s) - 0.5) * 2, y: y0 + i * d + nepar * (sluc(s + 30) - 0.5) * 1.6, r: r * (i === 1 ? 1 : 0.94 + 0.08 * sluc(s + 60)), j: i === 1 ? j : -1 });
    }
  });
  return o;
}
function grozdN(n: number): { b: Bobica[]; vrh: number; r: number } {
  const k = clamp(Math.floor(n), 1, 6), f = clamp(n - k), A = bobice(k), B = k < 6 && f > 0 ? bobice(k + 1) : A;
  const stare = new Map(A.map((q) => [q.kljuc, q])), nove = new Map(B.map((q) => [q.kljuc, q]));
  const o: Bobica[] = [];
  for (const q of B) {
    const s = stare.get(q.kljuc);
    if (s) o.push({ ...q, x: lerp(s.x, q.x, f), y: lerp(s.y, q.y, f), r: lerp(s.r, q.r, f) });
    else {
      // nova bobica izađe iza najbliže stare
      const m = A.reduce((t, w) => (Math.hypot(w.x - q.x, w.y - q.y) < Math.hypot(t.x - q.x, t.y - q.y) ? w : t));
      const e = clamp(f * 1.15);
      o.unshift({ ...q, x: lerp(m.x, q.x, e), y: lerp(m.y, q.y, e), r: lerp(m.r * 0.5, q.r, e), nova: f });
    }
  }
  for (const s of A) if (!nove.has(s.kljuc)) o.push({ ...s, r: s.r * (1 - f) });
  const gore = (T: Bobica[]) => Math.min(...T.map((q) => q.y - q.r));
  return { b: o, vrh: lerp(gore(A), gore(B), f), r: lerp(BR[k - 1], BR[Math.min(k, 5)], f) };
}
function grozd(u: Ulaz) {
  const { g, n, b } = u, { b: B, vrh, r } = grozdN(n);
  const dno = B.filter((q) => q.j < 0), red = B.filter((q) => q.j >= 0);
  // nove bobice najprije (iza ostalih), pa grozd, pa red s brojem
  const novo = (q: Bobica) => q.nova !== undefined;
  for (const q of [...B.filter(novo), ...dno.filter((x) => !novo(x)), ...red.filter((x) => !novo(x))]) {
    krug(g, q.x, q.y, q.r - 0.5);
    ispuni(g, q.j >= 0 ? b.vino : mix(b.tlo, b.vino, 0.62));
    potez(g, b.zlato, q.j >= 0 ? 1.6 : 1.25);
    if (q.r > 3) {
      g.beginPath();
      g.arc(q.x, q.y, q.r * 0.68, Math.PI * 1.08, Math.PI * 1.42);
      potez(g, 'rgba(255,255,255,0.35)', 1.2);
    }
  }
  g.font = `800 ${(r * 1.18).toFixed(2)}px ${TIJELO}`;
  g.textAlign = 'center';
  for (const q of red) {
    const c = u.cifre[u.cifre.length - 1 - q.j];
    if (!c) continue;
    g.save();
    g.globalAlpha *= clamp(n - q.j);
    g.fillStyle = b.slova;
    g.fillText(c, q.x, q.y + r * 0.42);
    g.restore();
  }
  // kapa malo nakrivo
  g.save();
  g.translate(0, vrh - 1.5);
  g.rotate(-0.09);
  const w = izmedju([24, 23, 25, 27, 29, 30], n);
  kapa(g, b, 0, -4.5, w, 6.6, w * 0.56, 5.5, 20);
  g.restore();
}
function grozdMali(g: G, b: Boje) {
  const r = 5.1;
  for (const [x, y] of [[-4.6, 1.2], [4.6, 1], [0, 9]] as const) {
    krug(g, x, y, r);
    ispuni(g, b.vino);
    potez(g, b.zlato, 1.35);
  }
  g.save();
  g.translate(0, -5.6);
  g.rotate(-0.09);
  kapa(g, b, 0, -3.4, 13, 4.1, 7, 2.6, 11, 1.25);
  g.restore();
}

/* ———————————— 5 · kreda na bačvi ———————————— */
const BP = 17.5;
function superelipsa(g: G, x: number, y: number, A: number, B: number, m: number) {
  g.beginPath();
  for (let i = 0; i < 72; i++) {
    const t = (i / 72) * TAU, c = Math.cos(t), s = Math.sin(t);
    const px = x + A * Math.sign(c) * Math.abs(c) ** (2 / m), py = y + B * Math.sign(s) * Math.abs(s) ** (2 / m);
    if (i) g.lineTo(px, py);
    else g.moveTo(px, py);
  }
  g.closePath();
}
/** Potez kredom: malo hrapav, kao na drvu. */
function kredom(g: G, c: string, x: number, y: number, vel: number) {
  g.font = `${vel}px ${PERO}`;
  g.textAlign = 'center';
  g.fillStyle = 'rgba(250,246,240,0.5)';
  g.fillText(c, x + 0.5, y + 0.35);
  g.fillStyle = 'rgba(250,246,240,0.92)';
  g.fillText(c, x, y);
}
function pipa(g: G, b: Boje, x: number, y: number, k = 1) {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  kutija(g, -2.6, 0, 5.2, 10, 1.2);
  ispuni(g, mix(b.tlo, b.zlato, 0.5));
  potez(g, b.zlato, 1.3);
  krug(g, 0, 0, 4.4);
  ispuni(g, mix(b.tlo, b.zlato, 0.35));
  potez(g, b.zlato, 1.4);
  g.beginPath();
  g.moveTo(-4.6, -6.4);
  g.lineTo(4.6, -6.4);
  g.moveTo(0, -6.4);
  g.lineTo(0, -2);
  potez(g, b.zlato, 1.9);
  // kap
  g.beginPath();
  g.moveTo(0, 11.6);
  g.bezierCurveTo(1, 13.4, 2.1, 14.4, 2.1, 15.7);
  g.arc(0, 15.7, 2.1, 0, Math.PI);
  g.bezierCurveTo(-2.1, 14.4, -1, 13.4, 0, 11.6);
  g.closePath();
  ispuni(g, mix(b.vino, '#FFFFFF', 0.22));
  g.restore();
}
function bacva(u: Ulaz) {
  const { g, n, b } = u, cy = 42, B = 40, A = Math.max(B + clamp(n - 1) * 3, (n * BP) / 2 + 23), m = lerp(2, 2.5, clamp((n - 1) / 3));
  superelipsa(g, 0, cy, A, B, m);
  ispuni(g, mix(b.tlo, b.zlato, 0.2));
  potez(g, b.zlato, 1.7);
  g.save();
  superelipsa(g, 0, cy, A - 6, B - 6, m);
  ispuni(g, mix(b.tlo, '#8A5B34', 0.42));
  g.clip();
  // dužice: svaka znamenka na svojoj
  const d = ((n - 1) / 2) * BP + BP / 2;
  for (let j = -2; j <= Math.ceil(n) + 2; j++) {
    const x = d - j * BP;
    g.beginPath();
    g.moveTo(x, cy - B);
    g.lineTo(x, cy + B);
    potez(g, a(b.zlato, 0.42), 1);
    // god u drvu
    g.beginPath();
    g.moveTo(x - BP * 0.7, cy - B + 8 + 9 * sluc(j + 3));
    g.lineTo(x - BP * 0.66, cy - B + 15 + 9 * sluc(j + 3));
    g.moveTo(x - BP * 0.3, cy + B - 21 + 6 * sluc(j + 9));
    g.lineTo(x - BP * 0.33, cy + B - 14 + 6 * sluc(j + 9));
    potez(g, a(b.zlato, 0.22), 1);
  }
  g.restore();
  superelipsa(g, 0, cy, A - 6, B - 6, m);
  potez(g, a(b.zlato, 0.9), 1.3);
  for (const s of [-1, 1]) {
    krug(g, s * (A - 3), cy, 1.1);
    ispuni(g, b.zlato);
  }
  const ga = g.globalAlpha;
  znamenke(u, BP, (c, x, vid, j) => {
    g.globalAlpha = ga * vid;
    umanji(g, x, cy, vid, () => kredom(g, c, x, cy + 8.6 + (sluc(j + 2) - 0.5) * 2, 28));
  });
  g.globalAlpha = ga;
  pipa(g, b, 0, 81);
}
function bacvaMala(g: G, b: Boje) {
  krug(g, 0, -1, 13);
  ispuni(g, mix(b.tlo, b.zlato, 0.22));
  potez(g, b.zlato, 1.4);
  krug(g, 0, -1, 10.2);
  ispuni(g, mix(b.tlo, '#8A5B34', 0.42));
  g.save();
  g.clip();
  g.beginPath();
  for (const x of [-4.6, 4.6]) {
    g.moveTo(x, -14);
    g.lineTo(x, 12);
  }
  potez(g, a(b.zlato, 0.5), 1);
  g.restore();
  krug(g, 0, -1, 10.2);
  potez(g, a(b.zlato, 0.9), 1.1);
  kredom(g, 'i', 0, 4.4, 17);
  pipa(g, b, 0, 11.6, 0.42);
}

/* ———————————— 6 · voštani pečat ———————————— */
function mrlja(x: number, y: number, A: number, B: number, k: number): [number, number][] {
  const o: [number, number][] = [];
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * TAU, c = Math.cos(t), s = Math.sin(t), m = 2.35;
    const q = 1 + k * (0.05 * Math.sin(3 * t + 1) + 0.035 * Math.sin(5 * t + 2.2) + 0.022 * Math.sin(8 * t + 0.5));
    const kap = k * (4.5 * Math.exp(-(((t - 1.95) / 0.2) ** 2)) + 2.6 * Math.exp(-(((t - 1.1) / 0.17) ** 2)));
    o.push([x + A * q * Math.sign(c) * Math.abs(c) ** (2 / m), y + B * q * Math.sign(s) * Math.abs(s) ** (2 / m) + kap]);
  }
  return o;
}
function vrpca(g: G, b: Boje, s: number, x: number, y: number, d: number, w: number, lw: number) {
  g.beginPath();
  g.moveTo(s * x, y);
  g.lineTo(s * (x + d * 0.42), y + d);
  g.lineTo(s * (x + d * 0.42 - w * 0.78), y + d - w * 0.34);
  g.lineTo(s * (x + d * 0.42 - w * 1.08), y + d + w * 0.3);
  g.lineTo(s * (x - w * 1.02), y);
  g.closePath();
  ispuni(g, mix(b.tlo, b.zlato, 0.36));
  potez(g, b.zlato, lw);
}
function pecatBlob(g: G, b: Boje, x: number, y: number, A: number, B: number, k: number, lw: number, unutra: number) {
  oblina(g, mrlja(x, y, A, B, k));
  const f = g.createLinearGradient(x - A, y - B, x + A * 0.6, y + B);
  f.addColorStop(0, mix(b.vino, '#FFFFFF', 0.24));
  f.addColorStop(0.45, b.vino);
  f.addColorStop(1, mix(b.vino, '#000000', 0.28));
  ispuni(g, f);
  potez(g, b.zlato, lw);
  // utisnuti rub
  oblina(g, mrlja(x, y, A - unutra, B - unutra, k * 0.25));
  ispuni(g, 'rgba(0,0,0,0.16)');
  g.save();
  g.translate(0.7, 0.9);
  potez(g, 'rgba(255,255,255,0.28)', lw * 0.8);
  g.restore();
  oblina(g, mrlja(x, y, A - unutra, B - unutra, k * 0.25));
  potez(g, 'rgba(0,0,0,0.42)', lw * 0.8);
}
const PP = 15.6;
function pecat(u: Ulaz) {
  const { g, n, b } = u, cy = 38, A = (n * PP) / 2 + 26, B = 33;
  vrpca(g, b, -1, 13, cy + 22, 32, 14, 1.4);
  vrpca(g, b, 1, 13, cy + 22, 32, 14, 1.4);
  pecatBlob(g, b, 0, cy, A, B, 1, 1.6, 8);
  broj(u, cy - 0.9, PP, 28, NASLOV, 'rgba(0,0,0,0.5)', -0.9);
  broj(u, cy, PP, 28, NASLOV, b.slova);
}
function pecatMali(g: G, b: Boje) {
  vrpca(g, b, -1, 5, 3, 10.6, 5.4, 1.15);
  vrpca(g, b, 1, 5, 3, 10.6, 5.4, 1.15);
  pecatBlob(g, b, 0, -3.4, 11.6, 10.8, 0.9, 1.35, 3);
  // utisnuta čašica
  g.beginPath();
  g.moveTo(-3, -8.2);
  g.bezierCurveTo(-3.8, -2.6, 3.8, -2.6, 3, -8.2);
  g.closePath();
  g.moveTo(0, -4);
  g.lineTo(0, 0.6);
  g.moveTo(-2.3, 0.8);
  g.lineTo(2.3, 0.8);
  potez(g, b.slova, 1.2);
}

/* ———————————— 7 · tastevin ———————————— */
function lanac(g: G, b: Boje, x0: number, y0: number, x1: number, y1: number, k: number, r: number) {
  for (let i = 0; i < k; i++) {
    const t = (i + 0.5) / k, x = lerp(x0, x1, t), y = lerp(y0, y1, t) + Math.sin(t * Math.PI) * 2.4, kut = Math.atan2(y1 - y0, x1 - x0);
    g.beginPath();
    g.ellipse(x, y, r * 1.35, i % 2 ? r * 0.35 : r * 0.85, kut, 0, TAU);
    potez(g, a(b.zlato, 0.95 - 0.75 * t ** 1.6), 1.1);
  }
}
const TP = 15.4;
function zrnca(g: G, b: Boje, x: number, y: number, A: number, B: number, k: number, r: number, k2 = k, f = 0) {
  // jednako razmaknuta po duljini ruba
  const P: [number, number][] = [];
  let L = 0;
  const D = [0];
  for (let i = 0; i <= 160; i++) {
    const t = (i / 160) * TAU;
    P.push([x + A * Math.cos(t), y + B * Math.sin(t)]);
    if (i) D.push((L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])));
  }
  // (kad ih treba više, neka se razdvoje na dva: f = 0 je stari, f = 1 novi broj zrnaca)
  const kol = f > 0 ? k2 : k;
  for (let j = 0, i = 0; j < kol; j++) {
    const s = (f > 0 ? lerp(Math.round((j * k) / k2) / k, j / k2, f) : j / k) * L;
    while (i < 159 && D[i + 1] < s) i++;
    while (i > 0 && D[i] > s) i--;
    const q = clamp((s - D[i]) / (D[i + 1] - D[i] || 1));
    krug(g, lerp(P[i][0], P[i + 1][0], q), lerp(P[i][1], P[i + 1][1], q), r);
    ispuni(g, mix(b.tlo, b.zlato, 0.55));
    potez(g, b.zlato, 1);
  }
}
function tastevin(u: Ulaz) {
  const { g, n, b } = u, cy = 64, A = (n * TP) / 2 + 29, B = 32, kx = Math.min(A * 0.62 + 10, 62);
  lanac(g, b, -4, 26, -kx, 3, 8, 3);
  lanac(g, b, 4, 26, kx, 3, 8, 3);
  krug(g, 0, 27.5, 5);
  potez(g, b.zlato, 1.7);
  superelipsa(g, 0, cy, A, B, 2.15);
  const f = g.createLinearGradient(0, cy - B, 0, cy + B);
  f.addColorStop(0, mix(b.tlo, b.zlato, 0.34));
  f.addColorStop(1, mix(b.tlo, b.zlato, 0.14));
  ispuni(g, f);
  potez(g, b.zlato, 1.7);
  superelipsa(g, 0, cy, A - 10.5, B - 10.5, 2.15);
  ispuni(g, b.vino);
  potez(g, b.zlato, 1.4);
  const k = Math.floor(n), fr = n - k, koliko = (q: number) => 16 + 3 * q;
  zrnca(g, b, 0, cy, A - 5.2, B - 5.2, koliko(k), 2.3, koliko(k + 1), fr);
  // odsjaj na vinu
  g.beginPath();
  g.ellipse(0, cy, A - 14, B - 14, 0, Math.PI * 1.12, Math.PI * 1.4);
  potez(g, 'rgba(255,255,255,0.3)', 1.3);
  broj(u, cy, TP, 27, NASLOV, b.slova);
}
function tastevinMali(g: G, b: Boje) {
  g.beginPath();
  g.moveTo(-2, -6.4);
  g.lineTo(-10, -14.5);
  g.moveTo(2, -6.4);
  g.lineTo(10, -14.5);
  g.save();
  g.setLineDash([1.2, 2.5]);
  potez(g, b.zlato, 1.7);
  g.restore();
  krug(g, 0, -6.4, 2.4);
  potez(g, b.zlato, 1.3);
  g.beginPath();
  g.ellipse(0, 4.6, 13, 9.4, 0, 0, TAU);
  ispuni(g, mix(b.tlo, b.zlato, 0.26));
  potez(g, b.zlato, 1.4);
  zrnca(g, b, 0, 4.6, 10.4, 6.9, 14, 0.75);
  g.beginPath();
  g.ellipse(0, 4.6, 7.6, 4.3, 0, 0, TAU);
  ispuni(g, b.vino);
  potez(g, b.zlato, 1.15);
}

/* ———————————— 8 · vijenac od loze ———————————— */
/** List loze: tri režnja, žila po sredini. `kut` = kamo gleda vrh. */
function lozin(g: G, b: Boje, x: number, y: number, kut: number, r: number, pun: number, lw: number) {
  if (r < 0.4) return;
  g.save();
  g.translate(x, y);
  g.rotate(kut);
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-r * 0.12, -r * 0.3, r * 0.02, -r * 0.62, r * 0.3, -r * 0.6);
  g.quadraticCurveTo(r * 0.42, -r * 0.42, r * 0.5, -r * 0.3);
  g.bezierCurveTo(r * 0.72, -r * 0.42, r * 0.92, -r * 0.2, r * 1.12, 0);
  g.bezierCurveTo(r * 0.92, r * 0.2, r * 0.72, r * 0.42, r * 0.5, r * 0.3);
  g.quadraticCurveTo(r * 0.42, r * 0.42, r * 0.3, r * 0.6);
  g.bezierCurveTo(r * 0.02, r * 0.62, -r * 0.12, r * 0.3, 0, 0);
  g.closePath();
  ispuni(g, mix(b.tlo, b.zlato, pun));
  potez(g, b.zlato, lw);
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(r * 0.85, 0);
  potez(g, a(b.zlato, 0.7), lw * 0.7);
  g.restore();
}
const VP = 15.6;
function vijenac(u: Ulaz) {
  const { g, n, b } = u, cy = 46, A = (n * VP) / 2 + 27, B = 38, listova = 3.6 + n * 0.85;
  const od = Math.PI * 0.5 + 0.1, doK = Math.PI * 1.5 - 0.42;
  const tocka = (t: number): [number, number] => [A * Math.cos(t), cy + B * Math.sin(t)];
  for (const s of [1, -1]) {
    g.beginPath();
    for (let i = 0; i <= 44; i++) {
      const [x, y] = tocka(lerp(od, doK, i / 44));
      if (i) g.lineTo(s * -x, y);
      else g.moveTo(s * -x, y);
    }
    potez(g, b.zlato, 1.7);
    for (let i = 0; i < Math.ceil(listova); i++) {
      const vel = clamp(listova - i), q = Math.min(1, (i + 0.75) / listova), t = lerp(od, doK, q), [x, y] = tocka(t);
      const [x2, y2] = tocka(t + 0.02), smjer = Math.atan2(y2 - y, -s * (x2 - x));
      const van = i % 2 ? 1 : -1;
      lozin(g, b, s * -x, y, smjer + s * van * 0.72, (11.4 - 2.2 * q) * vel, van > 0 ? 0.34 : 0.2, 1.2);
    }
  }
  // grozdić na mjestu gdje se loze križaju
  const gy = cy + B + 2;
  for (const [x, y] of [[-4.6, 0], [4.6, 0], [0, 1], [-2.5, 5.6], [2.5, 5.6], [0, 10]] as const) {
    krug(g, x, gy + y * 0.95 - 1.5, 3);
    ispuni(g, mix(b.vino, '#FFFFFF', 0.06));
    potez(g, b.zlato, 1);
  }
  // iza broja nema podloge (vide se bačve podruma), pa ga odvaja meka tamna sjena kao i ostala slova u aplikaciji
  g.save();
  g.shadowColor = a(b.tlo, 0.95);
  g.shadowBlur = 7 * g.getTransform().a;
  broj(u, cy - 1, VP, 29, NASLOV, b.slova);
  broj(u, cy - 1, VP, 29, NASLOV, b.slova);
  g.restore();
}
function vijenacMali(g: G, b: Boje) {
  for (const s of [1, -1]) {
    g.beginPath();
    for (let i = 0; i <= 20; i++) {
      const t = lerp(Math.PI * 0.5 + 0.1, Math.PI * 1.5 - 0.5, i / 20), x = s * -11 * Math.cos(t), y = 11.5 * Math.sin(t);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    potez(g, b.zlato, 1.3);
    for (let i = 0; i < 3; i++) {
      const t = lerp(Math.PI * 0.5 + 0.1, Math.PI * 1.5 - 0.5, (i + 0.95) / 3), x = s * -11 * Math.cos(t), y = 11.5 * Math.sin(t);
      const k = Math.atan2(11.5 * Math.cos(t), s * 11 * Math.sin(t));
      lozin(g, b, x, y, k + s * (i % 2 ? 0.7 : -0.7), 6.2, i % 2 ? 0.45 : 0.28, 1.05);
    }
  }
  // kap u sredini
  g.beginPath();
  g.moveTo(0, -6);
  g.bezierCurveTo(1.6, -2.6, 4.2, -0.8, 4.2, 2);
  g.arc(0, 2, 4.2, 0, Math.PI);
  g.bezierCurveTo(-4.2, -0.8, -1.6, -2.6, 0, -6);
  g.closePath();
  ispuni(g, b.vino);
  potez(g, b.zlato, 1.2);
}

/* ———————————— 9 · svitak s mrljom od čaše ———————————— */
function valjak(g: G, b: Boje, x: number, w: number, y0: number, y1: number, s: number, lw: number) {
  kutija(g, x - w / 2, y0, w, y1 - y0, w / 2);
  const f = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  f.addColorStop(0, mix(b.tlo, b.zlato, s > 0 ? 0.2 : 0.42));
  f.addColorStop(1, mix(b.tlo, b.zlato, s > 0 ? 0.42 : 0.2));
  ispuni(g, f);
  potez(g, b.zlato, lw);
  // gumb na krajevima štapa
  for (const [y, d] of [[y0, -1], [y1, 1]] as const) {
    krug(g, x, y + d * w * 0.3, w * 0.24);
    ispuni(g, mix(b.tlo, b.zlato, 0.7));
    potez(g, b.zlato, lw * 0.7);
  }
}
/** Trag dna čaše: prsten koji nije posvuda jednako debeo. */
function trag(g: G, boja: string, x: number, y: number, r: number, w: number) {
  for (let i = 0; i < 46; i++) {
    const t0 = (i / 46) * TAU, t1 = ((i + 1.35) / 46) * TAU, d = 0.55 + 0.45 * Math.sin(t0 * 1 + 0.6) + 0.18 * Math.sin(t0 * 3 + 2);
    g.beginPath();
    g.arc(x, y, r, t0, t1);
    g.strokeStyle = boja;
    g.lineCap = 'butt';
    g.lineWidth = w * (0.35 + 0.75 * clamp(d));
    g.stroke();
  }
}
const SP = 15.6;
function svitak(u: Ulaz) {
  const { g, n, b } = u, pola = (n * SP) / 2 + 13, w = izmedju([17, 15.5, 14.4, 13.4, 12.4, 11.6], n), y0 = 20, y1 = 80;
  g.beginPath();
  g.moveTo(-pola, y0);
  g.quadraticCurveTo(0, y0 - 2.5, pola, y0);
  g.lineTo(pola, y1);
  g.quadraticCurveTo(0, y1 - 2.5, -pola, y1);
  g.closePath();
  ispuni(g, mix(b.tlo, b.zlato, 0.12));
  g.save();
  g.clip();
  const tb = a(mix(b.vino, '#FFFFFF', 0.1), 0.95);
  trag(g, tb, pola - 16, y1 - 20, 20, 5.6);
  for (const [x, y, r] of [[-41, 9, 1.7], [-38.5, 3.6, 1]] as const) {
    krug(g, pola + x, y1 - 14 + y, r);
    ispuni(g, tb);
  }
  g.restore();
  g.beginPath();
  g.moveTo(-pola, y0);
  g.quadraticCurveTo(0, y0 - 2.5, pola, y0);
  g.moveTo(pola, y1);
  g.quadraticCurveTo(0, y1 - 2.5, -pola, y1);
  potez(g, b.zlato, 1.6);
  valjak(g, b, -pola - w / 2 + 1.5, w, y0 - 8, y1 + 8, -1, 1.5);
  valjak(g, b, pola + w / 2 - 1.5, w, y0 - 8, y1 + 8, 1, 1.5);
  broj(u, 48.5, SP, 30, NASLOV, b.slova);
}
function svitakMali(g: G, b: Boje) {
  g.beginPath();
  g.rect(-9, -8, 18, 16.5);
  ispuni(g, mix(b.tlo, b.zlato, 0.14));
  g.save();
  g.clip();
  trag(g, mix(b.vino, '#FFFFFF', 0.2), 3, 2.6, 5.2, 1.9);
  g.restore();
  g.beginPath();
  g.moveTo(-9, -8);
  g.lineTo(9, -8);
  g.moveTo(-9, 8.5);
  g.lineTo(9, 8.5);
  potez(g, b.zlato, 1.4);
  g.beginPath();
  g.moveTo(-5.4, -3.8);
  g.lineTo(4.5, -3.8);
  g.moveTo(-5.4, 0);
  g.lineTo(0, 0);
  potez(g, a(b.slova, 0.9), 1.3);
  valjak(g, b, -10.6, 5, -11, 11.5, -1, 1.25);
  valjak(g, b, 10.6, 5, -11, 11.5, 1, 1.25);
}

/* ———————————— 10 · hram s bocama ———————————— */
const HP = 30;
function hram(u: Ulaz) {
  const { g, n, b } = u, pola = (n * HP) / 2, zid = pola + 10, vrh = izmedju([7, 6, 5, 4, 3, 3], n), y1 = 27;
  // boce-stupovi: jedna više od broja znamenki; nova dođe slijeva s novom znamenkom
  const gdje = (j: number) => Math.max(-pola, pola - j * HP);
  for (let j = Math.ceil(n - 0.001); j >= 0; j--) {
    g.save();
    g.globalAlpha *= clamp((n - j + 1) * 4);
    bocaStoji(g, b, gdje(j), 87, 12, 52, 1.3);
    g.restore();
  }
  // zabat i greda
  g.beginPath();
  g.moveTo(-zid - 5, y1);
  g.lineTo(0, vrh);
  g.lineTo(zid + 5, y1);
  g.closePath();
  ispuni(g, mix(b.tlo, b.zlato, 0.18));
  potez(g, b.zlato, 1.6);
  kutija(g, -zid, y1, 2 * zid, 5.4, 1);
  ispuni(g, mix(b.tlo, b.zlato, 0.34));
  potez(g, b.zlato, 1.4);
  // grozdić u zabatu
  const gy = lerp(vrh, y1, 0.52);
  for (const [x, y] of [[-3.5, 0], [3.5, 0], [0, 0.3], [-1.8, 3.6], [1.8, 3.6], [0, 7]] as const) {
    krug(g, x, gy + y * 0.9, 2.1);
    ispuni(g, mix(b.vino, '#FFFFFF', 0.1));
    potez(g, b.zlato, 0.8);
  }
  // stepenice
  kutija(g, -zid, 87, 2 * zid, 4.6, 0.8);
  ispuni(g, mix(b.tlo, b.zlato, 0.3));
  potez(g, b.zlato, 1.4);
  kutija(g, -zid - 5, 91.6, 2 * zid + 10, 5, 0.8);
  ispuni(g, mix(b.tlo, b.zlato, 0.2));
  potez(g, b.zlato, 1.4);
  broj(u, 63, HP, 24, NASLOV, b.slova);
}
function hramMali(g: G, b: Boje) {
  for (const x of [-9, 0, 9]) bocaStoji(g, b, x, 10.6, 5.2, 16, 1);
  g.beginPath();
  g.moveTo(-14.6, -6);
  g.lineTo(0, -14);
  g.lineTo(14.6, -6);
  g.closePath();
  ispuni(g, mix(b.tlo, b.zlato, 0.26));
  potez(g, b.zlato, 1.35);
  g.beginPath();
  g.moveTo(-13, 11.4);
  g.lineTo(13, 11.4);
  g.moveTo(-14.6, 14);
  g.lineTo(14.6, 14);
  potez(g, b.zlato, 1.5);
}

export const SIMBOLI: Simbol[] = [
  { id: 'casa', ime: 'Čaša s kapom', opis: 'Za svaku znamenku šira čaša, od flaute do široke.', sirina: (n) => 2 * Math.max(izmedju(RUB, n) + 14, izmedju(TRBUH, n) + 3), crtaj: casa, mali: casaMala },
  { id: 'knjige', ime: 'Knjige i boca', opis: 'Za svaku znamenku nova knjiga na polici; boca ih drži.', sirina: (n) => KP * n + 23 + 20, crtaj: knjige, mali: knjigeMale },
  { id: 'olovka', ime: 'Olovka s čepom', opis: 'Čep umjesto gumice. Olovka je duža za svaku znamenku i piše viticu.', sirina: (n) => (n * OP + 69) * 0.99 + 6, crtaj: olovkaVelika, mali: olovkaMala },
  { id: 'grozd', ime: 'Grozd s kapom', opis: 'Svaka znamenka u svojoj bobici, pa grozd raste s njima.', sirina: (n) => Math.max(izmedju([48, 48, 53, 58, 62, 64], n) + 4, 2 * izmedju(BR, n) * (0.86 * (n - 1) + 1) + 6), crtaj: grozd, mali: grozdMali },
  { id: 'bacva', ime: 'Kreda na bačvi', opis: 'Podrumari bačve označavaju kredom. Svaka znamenka ima svoju dužicu.', sirina: (n) => 2 * Math.max(40 + clamp(n - 1) * 3, (n * BP) / 2 + 23) + 4, crtaj: bacva, mali: bacvaMala },
  { id: 'pecat', ime: 'Voštani pečat', opis: 'Broj je utisnut u vosak koji se za svaku znamenku razlije šire.', sirina: (n) => n * PP + 52 + 8, crtaj: pecat, mali: pecatMali },
  { id: 'tastevin', ime: 'Tastevin', opis: 'Sommelierska zdjelica na lancu, znak struke. Za svaku znamenku šira.', sirina: (n) => n * TP + 58 + 6, crtaj: tastevin, mali: tastevinMali },
  { id: 'vijenac', ime: 'Vijenac od loze', opis: 'Kao lovorov vijenac, ali od loze. Za svaku znamenku naraste.', sirina: (n) => n * VP + 54 + 18, crtaj: vijenac, mali: vijenacMali },
  { id: 'svitak', ime: 'Svitak s mrljom', opis: 'Diploma na kojoj je ostao trag čaše. Za svaku znamenku odmota se dalje.', sirina: (n) => n * SP + 26 + 2 * izmedju([17, 15.5, 14.4, 13.4, 12.4, 11.6], n), crtaj: svitak, mali: svitakMali },
  { id: 'hram', ime: 'Hram s bocama', opis: 'Boce umjesto stupova. Za svaku znamenku još jedna.', sirina: (n) => n * HP + 20 + 12, crtaj: hram, mali: hramMali }
];
