// Simbol Vinske akademije, „Čaša s kapom” (vlasnik, 2. 1. 2027.): čaša s maturantskom kapom, a u vinu broj sekundi provedenih u
// učenju. Za svaku znamenku više čaša je druga i šira (flauta, degustacijska, bordoška, burgundska, široka); mala je bez broja.
// Vino se ljulja s mobitelom kao u ostalim čašama – ista fizika (stepWine u wine.ts). Kapa zatvara čašu, pa površina ostaje
// vodoravna i kad se mobitel nagne preko ruba (u otvorenoj čaši vino tada stane uz rub).
// Veliki: x = 0 u sredini, y = 0 na vrhu, visina MARK_H. Mali stane u MINI × MINI, ishodište je u sredini.
import { readAccel, readFullRoll, readFullRollRaw, readRollRate } from '../../logic/tilt';
import { HEAD_FAMILY, mix } from '../../theme';
import { bez, GlassShape, makeWine, Pt, setLevel, stepWine, Wine } from './wine';

type G = CanvasRenderingContext2D;
export type MarkColours = { gold: string; wine: string; ground: string; ink: string };
export const MARK_H = 100;
export const MINI = 32;

const TAU = Math.PI * 2;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Vrijednost za `n` znamenki; `n` smije biti i između dva cijela broja (dok se čaša širi). */
const between = (list: number[], n: number) => {
  const i = clamp(Math.floor(n) - 1, 0, list.length - 1);
  return lerp(list[i], list[Math.min(i + 1, list.length - 1)], clamp(n - 1 - i));
};
function stroke(g: G, colour: string, w: number) {
  g.strokeStyle = colour;
  g.lineWidth = w;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.stroke();
}
function fill(g: G, colour: string) {
  g.fillStyle = colour;
  g.fill();
}

// ——— kalež ———
/** R = pola širine otvora, M = pola najveće širine na dijelu visine `k`, H = visina, y0 = rub. */
type Bowl = { R: number; M: number; k: number; H: number; y0: number };
/** Obris od lijevog do desnog kraja ruba: četiri krivulje (dvije kontrolne točke i kraj). */
const curves = ({ R, M, k, H, y0 }: Bowl): [Pt, Pt, Pt][] => {
  const wide = y0 + k * H;
  const low = wide + (1 - k) * H * 0.58;
  const out = R + (M - R) * 0.35;
  return [
    [[-out, y0 + k * H * 0.42], [-M, y0 + k * H * 0.66], [-M, wide]],
    [[-M, low], [-M * 0.56, y0 + H], [0, y0 + H]],
    [[M * 0.56, y0 + H], [M, low], [M, wide]],
    [[M, y0 + k * H * 0.66], [out, y0 + k * H * 0.42], [R, y0]]
  ];
};
function bowlPath(g: G, b: Bowl) {
  g.beginPath();
  g.moveTo(-b.R, b.y0);
  for (const [p, q, r] of curves(b)) g.bezierCurveTo(p[0], p[1], q[0], q[1], r[0], r[1]);
}

// ——— vino ———
/** Koliko je kalež visok u jedinicama fizike: kao i ostale čaše, pa su i valovi jednako veliki u odnosu na čašu. */
const UNIT = 90;
// zaljuljanost i vidljivost valova (kao tanko vino u čaši na vrhu analize) i dubina vrtloga kad se mobitel vrti u krug
const WAVE = 1.5;
const SEEN = 7;
const DIP = 10;
/** Vino u simbolu; `q` = koliko je jedinica fizike u jedinici crteža. */
export type MarkWine = { w: Wine; q: number };

const shapeOf = (b: Bowl, q: number): GlassShape => {
  const bowl: Pt[] = [[-b.R * q, b.y0 * q]];
  const up = ([x, y]: Pt): Pt => [x * q, y * q];
  for (const c of curves(b)) bez(bowl[bowl.length - 1], up(c[0]), up(c[1]), up(c[2]), 12, bowl);
  return { kind: 'iso', bowl, rimY: b.y0 * q, bowlY: (b.y0 + b.H) * q, rw: b.R * q, mw: b.M * q, bh: b.H * q, sl: 0, fw: 0, noStem: true };
};
/** Ulij vino u kalež; `old` = vino koje se već ljulja, pa samo promijeni oblik (čaša se širi za novu znamenku). */
function pour(b: Bowl, level: number, old?: MarkWine): MarkWine {
  const q = UNIT / b.H;
  const shape = shapeOf(b, q);
  const w = old ? old.w : makeWine(shape, level);
  w.shape = shape;
  w.noWall = true;
  setLevel(w, level);
  // (kapa je poklopac: nema kuta na kojem bi vino došlo do ruba)
  w.crit = { amount: w.amount, a: Infinity };
  stepWine(w, w.ang.a, 0);
  return { w, q };
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const calmly = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
const NO_PUSH = { x: 0, z: 0 };
/** Vino stoji točno kako mobitel traži: nema što ni računati ni crtati. */
function atRest(w: Wine, roll: number, push: { x: number; z: number }) {
  const d = roll - w.ang.a;
  if (Math.abs(d - Math.round(d / TAU) * TAU) > 0.0012 || Math.abs(w.ang.v) > 0.004) return false;
  if (Math.hypot(push.x, push.z) > 0.06 || Math.hypot(w.sw.x, w.sw.z) > 0.0012 || Math.hypot(w.sw.vx, w.sw.vz) > 0.008 || w.spin > 0) return false;
  for (let i = 0; i < w.wh.length; i++) if (Math.abs(w.wh[i]) > 0.004 || Math.abs(w.wv[i]) > 0.03) return false;
  return true;
}
/** Pomakni vino za `dt` (s) prema nagibu i kretanju mobitela; vraća je li se išta pomaknulo. */
export function swayMark({ w }: MarkWine, dt: number): boolean {
  const calm = !!calmly?.matches;
  const roll = calm ? 0 : rad(readFullRoll());
  const push = calm ? NO_PUSH : readAccel();
  if (atRest(w, roll, push)) return false;
  const raw = calm ? 0 : rad(readFullRollRaw());
  const rate = calm ? 0 : rad(readRollRate());
  const parts = Math.max(1, Math.ceil(dt / 0.017));
  for (let i = 0; i < parts; i++) stepWine(w, roll, dt / parts, WAVE, 0, rate, raw, push.x, push.z);
  return true;
}
/** Postavi vino odmah kako mobitel sada stoji, bez ljuljanja (simbol se tek pojavljuje). */
export function levelMark({ w }: MarkWine) {
  w.ang = { a: calmly?.matches ? 0 : rad(readFullRoll()), v: 0 };
  w.sw = { x: 0, z: 0, vx: 0, vz: 0 };
  w.spin = 0;
  w.wh.fill(0);
  w.wv.fill(0);
  stepWine(w, w.ang.a, 0);
}

/** Nacrtaj vino (g je već odrezan kaležom); `top` = boja površine gledane malo odozgo, `ry` njezina poluvisina. */
function drawMarkWine(g: G, { w, q }: MarkWine, body: string, top?: string, ry = 0) {
  const pts = w.shape.bowl;
  const ex = Math.cos(w.ea);
  const ey = -Math.sin(w.ea);
  // dokle kalež seže uz površinu i gdje ga površina siječe
  let x0 = Infinity;
  let x1 = -Infinity;
  let xa = Infinity;
  let xb = -Infinity;
  let pu = 0;
  let pv = 0;
  for (let i = 0; i <= pts.length; i++) {
    const p = pts[i % pts.length];
    const u = p[0] * ex + p[1] * ey;
    const v = p[0] * w.gx + p[1] * w.gy - w.c;
    x0 = Math.min(x0, u);
    x1 = Math.max(x1, u);
    if (i && pv < 0 !== v < 0) {
      const cut = pu + ((u - pu) * pv) / (pv - v);
      xa = Math.min(xa, cut);
      xb = Math.max(xb, cut);
    }
    pu = u;
    pv = v;
  }
  const n = w.wh.length;
  const X = (i: number) => lerp(x0, x1, i / (n - 1));
  const Y = (i: number) => {
    const p = (2 * i) / (n - 1) - 1;
    return -w.wh[i] * SEEN - w.spin * DIP * (p * p - 1 / 3);
  };
  g.save();
  g.scale(1 / q, 1 / q);
  // ishodište na površini, os y prema stvarnom dolje
  g.translate(w.gx * w.c, w.gy * w.c);
  g.rotate(-w.ea);
  g.beginPath();
  g.moveTo(x0, 4 * UNIT);
  for (let i = 0; i < n; i++) g.lineTo(X(i), Y(i));
  g.lineTo(x1, 4 * UNIT);
  g.closePath();
  fill(g, body);
  if (top && xb > xa) {
    const mid = (xa + xb) / 2;
    const half = (xb - xa) / 2;
    const at = (x: number) => {
      const u = clamp((x - x0) / (x1 - x0)) * (n - 1);
      const i = Math.min(n - 2, Math.floor(u));
      return lerp(Y(i), Y(i + 1), u - i);
    };
    const M = 28;
    g.beginPath();
    for (let j = 0; j <= 2 * M; j++) {
      // (jednake kutne razlike: krajevi uz staklo ostaju obli)
      const a = (j / M) * Math.PI;
      const x = mid - half * Math.cos(a);
      g.lineTo(x, at(x) - ry * q * Math.sin(a));
    }
    g.closePath();
    fill(g, top);
  }
  g.restore();
}

// ——— kapa s kićankom ———
/** Ploča kape: sredina (x, y), pola širine i visine; `skull` = pola širine dijela na glavi, koji siže do `low`. */
function cap(g: G, b: MarkColours, y: number, w: number, h: number, skull: number, low: number, tassel: number, lw: number) {
  const edge = y + h * (1 - skull / w);
  g.beginPath();
  g.moveTo(-skull, low);
  g.lineTo(-skull, edge);
  g.lineTo(0, y + h);
  g.lineTo(skull, edge);
  g.lineTo(skull, low);
  g.quadraticCurveTo(0, low + skull * 0.28, -skull, low);
  g.closePath();
  fill(g, mix(b.ground, b.gold, 0.14));
  stroke(g, b.gold, lw);
  g.beginPath();
  g.moveTo(-w, y);
  g.lineTo(0, y - h);
  g.lineTo(w, y);
  g.lineTo(0, y + h);
  g.closePath();
  fill(g, mix(b.ground, b.gold, 0.3));
  stroke(g, b.gold, lw);
  // kićanka: od gumba u sredini do desnog kuta pa dolje
  const x = w * 0.985;
  g.beginPath();
  g.moveTo(0, y);
  g.quadraticCurveTo(w * 0.55, y + h * 0.1, x, y + 0.6);
  g.lineTo(x, y + tassel * 0.45);
  stroke(g, b.gold, lw * 0.85);
  const ty = y + tassel * 0.42;
  const tw = lw * 1.75;
  g.beginPath();
  g.moveTo(x - tw * 0.45, ty);
  g.lineTo(x + tw * 0.45, ty);
  g.lineTo(x + tw, y + tassel);
  g.quadraticCurveTo(x, y + tassel + lw * 0.9, x - tw, y + tassel);
  g.closePath();
  fill(g, mix(b.wine, '#FFFFFF', 0.12));
  stroke(g, b.gold, lw * 0.6);
  g.beginPath();
  g.arc(0, y, lw * 0.95, 0, TAU);
  fill(g, b.gold);
}

// ——— veliki simbol ———
// za 1, 2, 3… znamenki: pola širine otvora, pola najveće širine, na kojoj je visini, visina kaleža
const RIM = [12, 16.5, 23, 29, 46, 55];
const BELLY = [14.5, 23, 31, 40, 48.5, 57.5];
const WIDEST = [0.52, 0.6, 0.6, 0.6, 0.42, 0.42];
const DEEP = [48, 46, 45, 44, 41, 41];
// znamenke: mjesto u vinu (udio dubine), razmak i veličina
const DIGIT_Y = [0.4, 0.43, 0.43, 0.42, 0.37, 0.37];
const DIGIT_STEP = [13.8, 13.8, 13.8, 13.6, 13.2, 13.2];
const DIGIT_SIZE = [26, 25, 25, 24.6, 24, 24];
const TOP = 25;
const LEVEL = 0.75;
const bowlFor = (n: number): Bowl => ({ R: between(RIM, n), M: between(BELLY, n), k: between(WIDEST, n), H: between(DEEP, n), y0: TOP });

/** Koliko je simbol širok za `n` znamenki (jedinice crteža). */
export const markWidth = (n: number) => 2 * Math.max(between(RIM, n) + 14, between(BELLY, n) + 3);
/** Vino u velikom simbolu za `n` znamenki. */
export const markWine = (n: number, old?: MarkWine) => pour(bowlFor(n), LEVEL, old);

/** Znamenke: jedinice stoje desno, a nova vodeća naraste na mjestu koje se za nju otvara. */
function drawDigits(g: G, n: number, digits: string, y: number, colour: string) {
  const step = between(DIGIT_STEP, n);
  const size = between(DIGIT_SIZE, n);
  g.save();
  g.font = `400 ${size}px ${HEAD_FAMILY}`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = colour;
  const ga = g.globalAlpha;
  for (let j = 0; j < digits.length; j++) {
    const grown = clamp(n - j);
    if (grown < 0.01) continue;
    g.save();
    g.globalAlpha = ga * grown;
    g.translate(((n - 1) / 2 - j + (1 - grown) / 2) * step, y);
    g.scale(grown, grown);
    g.fillText(digits[digits.length - 1 - j], 0, size * 0.345);
    g.restore();
  }
  g.restore();
}

/** Čaša s kapom i brojem; `n` = za koliko je znamenki čaša upravo široka. */
export function drawMark(g: G, b: MarkColours, n: number, digits: string, wine: MarkWine) {
  const bowl = bowlFor(n);
  const { R, M, H, y0 } = bowl;
  // stalak i podnožje
  g.beginPath();
  g.moveTo(0, y0 + H);
  g.lineTo(0, 94);
  stroke(g, b.gold, 1.9);
  g.beginPath();
  g.ellipse(0, 95, 13 + M * 0.14, 2.7, 0, 0, TAU);
  fill(g, mix(b.ground, b.gold, 0.14));
  stroke(g, b.gold, 1.4);
  g.save();
  bowlPath(g, bowl);
  const ga = g.globalAlpha;
  g.globalAlpha = ga * 0.55;
  fill(g, b.ground);
  g.globalAlpha = ga;
  g.clip();
  drawMarkWine(g, wine, b.wine, mix(b.wine, '#FFFFFF', 0.2), 2.6);
  g.restore();
  bowlPath(g, bowl);
  stroke(g, b.gold, 1.6);
  const surface = y0 + H * (1 - LEVEL);
  drawDigits(g, n, digits, surface + 2 + (y0 + H - surface) * between(DIGIT_Y, n), b.ink);
  cap(g, b, y0 - 9, R + 10, 6.8, R - 0.4, y0 + 0.5, 23, 1.5);
}

// ——— mali simbol ———
const MINI_BOWL: Bowl = { R: 6.2, M: 8.2, k: 0.55, H: 11.8, y0: -5.5 };
/** Vino u malom simbolu. */
export const miniWine = () => pour(MINI_BOWL, 1 - 4 / MINI_BOWL.H);

/** Ista čaša s kapom, mala i bez broja. */
export function drawMini(g: G, b: MarkColours, wine: MarkWine) {
  g.beginPath();
  g.moveTo(0, 6);
  g.lineTo(0, 13.4);
  g.moveTo(-5.4, 13.8);
  g.lineTo(5.4, 13.8);
  stroke(g, b.gold, 1.5);
  g.save();
  bowlPath(g, MINI_BOWL);
  g.clip();
  drawMarkWine(g, wine, b.wine);
  g.restore();
  bowlPath(g, MINI_BOWL);
  stroke(g, b.gold, 1.4);
  cap(g, b, -9.4, 12, 3.9, 6, -5.3, 9.6, 1.25);
}
