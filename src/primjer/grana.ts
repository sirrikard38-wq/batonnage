// Primjeri „Na vrh analize”: strelica od grančica, u crtežu loze iz pozadine Analize (zlatne stabljike, listići, vitice).
// Ishodište (0, 0) je desni rub zaslona i dno retka: x ide ulijevo u minus, y prema gore u minus. Strelica izraste zdesna.
import { clamp, type G, lerp, meko, TAU } from './crtez';

export type T = [number, number];
export type Zlato = (a: number) => string;
export const STRELICE = [
  { id: 'mladica', ime: 'Mladica', opis: 'Jedna grančica izraste zdesna, a dva lista na vrhu su šiljak.' },
  { id: 'rozgve', ime: 'Dvije rozgve', opis: 'Dvije grane se ovijaju, a na vrhu se razdvoje u šiljak.' },
  { id: 'vitice', ime: 'Vitice', opis: 'Šiljak su dvije vitice koje se na kraju zavrnu.' },
  { id: 'grancice', ime: 'Tri grančice', opis: 'Tri šiljka jedan iznad drugoga, gornji je najjasniji.' },
  { id: 'grozd', ime: 'Grozd', opis: 'Šiljak je grozd okrenut prema gore, u boji vina.' },
] as const;
export type StrelicaId = (typeof STRELICE)[number]['id'];
/** Širina i visina crteža (px) u mjerilu 1. */
export const STRELICA_W = 124;
export const STRELICA_H = 128;
/** Os strelice: koliko je udaljena od desnog ruba. */
export const OS = 60;

/** Kubične krivulje → niz točaka. */
export function tocke(segs: [T, T, T, T][], n = 26): T[] {
  const out: T[] = [segs[0][0]];
  for (const [a, b, c, d] of segs)
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      out.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]);
    }
  return out;
}
/** Grančica koja se prema vrhu stanji; nacrtana do udjela `k`. */
export function grancica(g: G, p: T[], k: number, w0: number, w1: number, boja: string) {
  if (k <= 0.002) return;
  const n = (p.length - 1) * clamp(k);
  const L: T[] = [];
  const D: T[] = [];
  const m = Math.ceil(n);
  for (let i = 0; i <= m; i++) {
    const j = Math.min(i, n);
    const a = Math.min(p.length - 2, Math.floor(j));
    const f = j - a;
    const x = lerp(p[a][0], p[a + 1][0], f);
    const y = lerp(p[a][1], p[a + 1][1], f);
    const q = p[Math.min(p.length - 1, a + 1)];
    const r = p[Math.max(0, a - (f < 0.01 && a > 0 ? 1 : 0))];
    const dx = q[0] - r[0];
    const dy = q[1] - r[1];
    const l = Math.hypot(dx, dy) || 1;
    // (vrh koji još raste je šiljast)
    const w = (lerp(w0, w1, j / (p.length - 1)) * (k < 1 ? clamp((n - j) / 5 + 0.25) : 1)) / 2;
    L.push([x - (dy / l) * w, y + (dx / l) * w]);
    D.push([x + (dy / l) * w, y - (dx / l) * w]);
  }
  g.beginPath();
  g.moveTo(L[0][0], L[0][1]);
  for (const q of L) g.lineTo(q[0], q[1]);
  for (let i = D.length - 1; i >= 0; i--) g.lineTo(D[i][0], D[i][1]);
  g.closePath();
  g.fillStyle = boja;
  g.fill();
}
/** Listić kao u pozadini (šiljast oval sa žilom); `k` je rast, `s` širina. Kut 0 = udesno, raste u smjeru kazaljke. */
export function listic(g: G, x: number, y: number, kut: number, r: number, k: number, zlato: Zlato, s = 0.62, njise = 0) {
  if (k <= 0.01) return;
  const e = meko(k);
  g.save();
  g.translate(x, y);
  g.rotate(kut + njise + (1 - e) * 0.5);
  g.scale(0.12 + 0.88 * e, 0.12 + 0.88 * e);
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(r * 0.22, -r * s, r * 0.78, -r * s * 0.82, r * 1.04, 0);
  g.bezierCurveTo(r * 0.78, r * s * 0.82, r * 0.22, r * s, 0, 0);
  g.closePath();
  g.fillStyle = zlato(0.2 * e);
  g.fill();
  g.strokeStyle = zlato(0.92 * e);
  g.lineWidth = 1.2;
  g.lineJoin = 'round';
  g.stroke();
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(r * 0.94, 0);
  g.stroke();
  // bočne žilice (samo na većim listovima)
  if (r > 17) {
    g.lineWidth = 0.75;
    g.strokeStyle = zlato(0.6 * e);
    g.beginPath();
    for (const q of [0.3, 0.5, 0.69]) {
      const d = s * r * (q < 0.4 ? 0.4 : q < 0.6 ? 0.42 : 0.28);
      for (const z of [-1, 1]) {
        g.moveTo(r * q, 0);
        g.quadraticCurveTo(r * (q + 0.07), z * d * 0.6, r * (q + 0.17), z * d);
      }
    }
    g.stroke();
  }
  g.restore();
}
/** Vitica: krak koji se na kraju zavrne u spiralu. `smjer` 1 = zavrće u smjeru kazaljke. */
export function spiralaTocke(x: number, y: number, kut: number, ravno: number, r0: number, krugova: number, smjer: 1 | -1): T[] {
  const out: T[] = [];
  const n1 = 16;
  for (let i = 0; i <= n1; i++) {
    const d = (ravno * i) / n1;
    // (krak je blago izbočen)
    const o = Math.sin((i / n1) * Math.PI) * ravno * 0.07 * -smjer;
    out.push([x + Math.cos(kut) * d - Math.sin(kut) * o, y + Math.sin(kut) * d + Math.cos(kut) * o]);
  }
  const cx = out[n1][0] - Math.sin(kut) * r0 * smjer;
  const cy = out[n1][1] + Math.cos(kut) * r0 * smjer;
  const a0 = Math.atan2(out[n1][1] - cy, out[n1][0] - cx);
  const n2 = Math.round(krugova * 26);
  for (let i = 1; i <= n2; i++) {
    const q = i / n2;
    const r = r0 * (1 - q) ** 0.85 + 0.6;
    const a = a0 + smjer * q * krugova * TAU;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
}
/** Stabljika od desnog ruba do vrha: niska petlja ulijevo pa uspravno. */
const stabljika = (vrh: number, os = -OS) =>
  tocke([
    [[2, -9], [-20, -1], [os - 1, 5], [os + 0.5, -34]],
    [[os + 0.5, -34], [os + 1.6, -62], [os - 1.6, -88], [os, vrh]],
  ]);
const LOZA = stabljika(-119);
const LOZA_KRATKA = stabljika(-78);
/** Dvije rozgve: pomak od iste osi, naizmjence lijevo i desno. */
function rozgva(q: 1 | -1): T[] {
  const os = stabljika(-121);
  const out: T[] = os.map((p, i) => {
    const a = os[Math.max(0, i - 1)];
    const b = os[Math.min(os.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const u = i / (os.length - 1);
    const o = q * Math.sin(u * TAU * 3.5) * 4.6 * Math.min(1, i / 6) * (1 - meko((u - 0.84) / 0.16));
    return [p[0] - ((b[1] - a[1]) / l) * o, p[1] + ((b[0] - a[0]) / l) * o] as T;
  });
  const z = out[out.length - 1];
  // na vrhu se prekriže i svaka se spusti na svoju stranu
  return [...out, ...tocke([[z, [-OS + q * 9, -112], [-OS + q * 20, -108], [-OS + q * 27, -92]]]).slice(1)];
}
const ROZGVA_A = rozgva(1);
const ROZGVA_B = rozgva(-1);
const VITICA_L = spiralaTocke(-OS, -119, Math.PI * 0.735, 31, 7.5, 1.3, -1);
const VITICA_D = spiralaTocke(-OS, -119, Math.PI * 0.265, 31, 7.5, 1.3, 1);
/** Šiljak od grančice: od desnog kraja preko vrha do lijevog. */
const siljak = (y: number, w: number, h: number): T[] =>
  tocke([
    [[-OS + w, y + h], [-OS + w * 0.66, y + h * 0.5], [-OS + w * 0.3, y + h * 0.24], [-OS, y]],
    [[-OS, y], [-OS - w * 0.3, y + h * 0.24], [-OS - w * 0.66, y + h * 0.5], [-OS - w, y + h]],
  ]);
const SILJCI = [
  { p: [...tocke([[[2, -14], [-10, -9], [-22, -12], [-OS + 19, -40]]]), ...siljak(-58, 19, 18).slice(1)] as T[], w: 19, y: -58, h: 18, a: 0.52 },
  { p: siljak(-87, 23.5, 22), w: 23.5, y: -87, h: 22, a: 0.76 },
  { p: siljak(-120, 28, 26), w: 28, y: -120, h: 26, a: 1 },
];
const LIST_L = Math.PI * 0.715;
const LIST_D = Math.PI * 0.285;

/** Strelica: `k` je rast 0–1, `t` sekunde (njihanje), `zlato` naglasna boja, `vino` boja vina, `vjetar` −1…1. */
export function strelica(g: G, id: StrelicaId, k: number, t: number, zlato: Zlato, vino: string, vjetar = 0) {
  const od = (a: number, b: number) => meko((k - a) / (b - a));
  const nj = (i: number) => Math.sin(t * 0.8 + i * 1.9) * 0.055 + vjetar * 0.12;
  g.save();
  g.lineCap = 'round';
  g.translate(0, -9);
  g.rotate(Math.sin(t * 0.35) * 0.012 + vjetar * 0.02);
  g.translate(0, 9);
  if (id === 'mladica') {
    grancica(g, LOZA, od(0, 0.6), 3, 1.7, zlato(0.95));
    listic(g, -26, -1.9, -1.95, 11, od(0.22, 0.5), zlato, 0.6, nj(1));
    listic(g, -OS + 1.4, -50, -0.55, 15, od(0.4, 0.68), zlato, 0.62, nj(2));
    grancica(g, spiralaTocke(-OS + 0.8, -42, Math.PI * 1.13, 12, 5, 1.35, 1), od(0.42, 0.8), 1.3, 0.8, zlato(0.8));
    listic(g, -OS + 0.4, -120, LIST_L, 38, od(0.56, 0.96), zlato, 0.25, nj(3) * 0.4);
    listic(g, -OS - 0.4, -120, LIST_D, 38, od(0.56, 0.96), zlato, 0.25, -nj(4) * 0.4);
  } else if (id === 'rozgve') {
    grancica(g, ROZGVA_B, od(0, 0.86), 2.5, 1.5, zlato(0.72));
    grancica(g, ROZGVA_A, od(0.04, 0.9), 2.5, 1.5, zlato(1));
    listic(g, -OS - 26.4, -93, Math.PI * 0.64, 12, od(0.8, 1), zlato, 0.56, nj(1));
    listic(g, -OS + 26.4, -93, Math.PI * 0.36, 12, od(0.8, 1), zlato, 0.56, -nj(2));
    listic(g, -OS + 4, -58, -0.5, 13, od(0.5, 0.78), zlato, 0.6, nj(3));
    listic(g, -OS - 4, -40, Math.PI + 0.45, 11, od(0.42, 0.7), zlato, 0.6, nj(4));
  } else if (id === 'vitice') {
    grancica(g, LOZA, od(0, 0.58), 3, 1.9, zlato(0.95));
    grancica(g, VITICA_L, od(0.54, 1), 2.1, 1, zlato(0.95));
    grancica(g, VITICA_D, od(0.54, 1), 2.1, 1, zlato(0.95));
    listic(g, -OS + 1.4, -60, -0.6, 14, od(0.4, 0.68), zlato, 0.6, nj(1));
    listic(g, -OS + 0.6, -44, Math.PI + 0.6, 14, od(0.34, 0.62), zlato, 0.6, nj(2));
  } else if (id === 'grancice') {
    SILJCI.forEach((s, i) => {
      const a = i * 0.24;
      const z: Zlato = (q) => zlato(q * s.a);
      grancica(g, s.p, od(a, a + 0.4), i ? 2 : 2.5, i ? 2 : 1.7, z(0.98));
      // pupoljak na vrhu i listić na svakom kraju
      if (i) listic(g, -OS + s.w - 0.5, s.y + s.h - 1, Math.PI * 0.3, 10, od(a + 0.14, a + 0.42), z, 0.56, nj(i));
      listic(g, -OS - s.w + 0.5, s.y + s.h - 1, Math.PI * 0.7, 10, od(a + 0.3, a + 0.52), z, 0.56, -nj(i + 3));
    });
  } else {
    grancica(g, LOZA_KRATKA, od(0, 0.5), 3, 2.2, zlato(0.95));
    listic(g, -OS + 1.2, -52, -0.5, 16, od(0.3, 0.6), zlato, 0.6, nj(1));
    listic(g, -OS + 0.8, -40, Math.PI + 0.5, 14, od(0.26, 0.56), zlato, 0.6, nj(2));
    // bobice: od peteljke prema vrhu, jedna po jedna
    const R = 4.9;
    let n = 0;
    for (let red = 5; red >= 1; red--)
      for (let i = 0; i < red; i++, n++) {
        const b = od(0.44 + n * 0.031, 0.58 + n * 0.031);
        if (b <= 0) continue;
        const x = -OS + (i - (red - 1) / 2) * R * 1.94 + Math.sin(n * 2.3) * 0.5 + nj(n) * (6 - red) * 0.9;
        const y = -80 - (5 - red) * R * 1.74 + Math.cos(n * 1.7) * 0.4;
        g.beginPath();
        g.arc(x, y, R * (0.2 + 0.8 * b) * (0.94 + 0.1 * Math.sin(n * 3.1)), 0, TAU);
        g.fillStyle = vino;
        g.globalAlpha = b;
        g.fill();
        g.strokeStyle = zlato(0.95);
        g.lineWidth = 1.1;
        g.stroke();
        g.beginPath();
        g.arc(x - R * 0.34, y - R * 0.34, R * 0.22 * b, 0, TAU);
        g.fillStyle = 'rgba(255,255,255,.5)';
        g.fill();
        g.globalAlpha = 1;
      }
  }
  g.restore();
}
