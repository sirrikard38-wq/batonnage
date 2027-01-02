// Primjeri „Na vrh analize”: zajednički crteži (boca kao ikona uz podkategoriju, čep, vadičepi, mlaz vina).
// Sve se crta na platno; ishodište i jedinice piše uz svaku funkciju.
import { mix } from '../theme';

export type G = CanvasRenderingContext2D;
export const INK = '#F5EDE6';
export const GOLD = '#F0C27B';
export const STAKLO = '#2B4A2E';
const WOOD = '#5A2A38';
const STEEL = '#A79CA6';
const DARK = '#2A1826';
export const TAU = Math.PI * 2;
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 → 1 mekano s obje strane. */
export const meko = (x: number) => {
  const k = clamp(x);
  return k * k * (3 - 2 * k);
};
/** Brzo krene pa se smiri. */
export const izleti = (x: number) => 1 - (1 - clamp(x)) ** 3;
export const ink = (a: number) => `rgba(245,237,230,${a})`;
export const gold = (a: number) => `rgba(240,194,123,${a})`;
/** Ponovljiv „slučajan” broj 0–1. */
export const sluc = (i: number) => {
  const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};
/** Glatki šum −1…1 (zbroj triju valova koji se ne ponavljaju). */
export const sum = (t: number, i = 0) => (Math.sin(t * 1.0 + i * 1.7) + Math.sin(t * 1.73 + i * 4.1) * 0.7 + Math.sin(t * 2.91 + i * 2.3) * 0.45) / 2.15;
const prozirno = (hex: string, a: number) => {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex);
  return m ? `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})` : hex;
};
export const boji = prozirno;

export function crta(g: G, t: number[], boja: string, w = 1.4) {
  g.beginPath();
  g.moveTo(t[0], t[1]);
  for (let i = 2; i < t.length; i += 2) g.lineTo(t[i], t[i + 1]);
  g.strokeStyle = boja;
  g.lineWidth = w;
  g.stroke();
}
export function krug(g: G, x: number, y: number, r: number, boja: string | CanvasGradient) {
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
  g.fillStyle = boja;
  g.fill();
}
export function rub(g: G, x: number, y: number, w: number, h: number, r: number) {
  const q = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + q, y);
  g.arcTo(x + w, y, x + w, y + h, q);
  g.arcTo(x + w, y + h, x, y + h, q);
  g.arcTo(x, y + h, x, y, q);
  g.arcTo(x, y, x + w, y, q);
  g.closePath();
}
function oboji(g: G, ispuna: string | CanvasGradient, obrub: string, w: number) {
  g.fillStyle = ispuna;
  g.fill();
  g.strokeStyle = obrub;
  g.lineWidth = w;
  g.stroke();
}

/* ———————————————————————— boca ———————————————————————— */

/** Koliko je jedinica ikone visoka boca (bez čepa): od dna do otvora. `v` 0 = točno kao ikona, 1 = vitkija. */
export const bocaH = (v = 0) => 18 + 3.6 * v;
/** Oblik boce: ravna ramena (kao ikona), burgundska, visoka rajnska, plosnata i trbušasta u pletenoj košari. */
export type OblikBoce = 'bordo' | 'burgund' | 'rajnska' | 'plosnata' | 'pletena';
/** Odsjaj na tijelu (x, od, do) i dokle je vrat ravan – po obliku. */
const SJAJ: Record<Exclude<OblikBoce, 'bordo'>, [number, number, number, number]> = {
  burgund: [-3.15, 2.1, 7.6, 15.6],
  rajnska: [-2.05, 2.1, 9.6, 18.6],
  plosnata: [-4, 4, 7, 12.4],
  pletena: [-3.1, 8.9, 9.1, 13.8],
};
export type Boca = {
  oblik?: OblikBoce;
  /** Pikseli po jedinici ikone uz podkategoriju (6 = šest puta veća). */
  u: number;
  vino: string;
  /** Koliko je vina u boci (0–1). */
  puna: number;
  stil?: 'ikona' | 'obris' | 'pjenusac';
  /** 0 = oblik ikone, 1 = vitkija boca iste širine. */
  v?: number;
  /** Nagib površine vina (rad), suprotan nagibu boce. */
  nagib?: number;
  naglasak?: string;
};
/** Obris boce iz ikone; (0, 0) je sredina dna. */
function obrisBoce(g: G, u: number, v: number, oblik: OblikBoce = 'bordo') {
  const r = 0.9 * u;
  const vrh = bocaH(v);
  if (oblik !== 'bordo') {
    // [pola širine, dokle je stijenka ravna, pa točke zavoja do vrata]
    const t: Record<string, number[]> = {
      burgund: [4.5, 7.4, 4.5, 10.6, 2.15, 11.2, 15.4],
      rajnska: [3.2, 9.2, 3.2, 13.6, 2.15, 14.2, 18.4],
      plosnata: [5.5, 5.4, 5.5, 9.6, 2, 9.6, 12.2],
      pletena: [5.1, 5, 5.1, 9.6, 2.1, 9.2, 13.6],
    };
    const [w, y0, x1, y1, x2, y2, y3] = t[oblik];
    const okrugla = oblik === 'plosnata' || oblik === 'pletena';
    g.beginPath();
    g.moveTo(-2 * u, -vrh * u);
    g.lineTo(-2 * u, -y3 * u);
    g.bezierCurveTo(-x2 * u, -y2 * u, -x1 * u, -y1 * u, -w * u, -y0 * u);
    if (okrugla) {
      g.bezierCurveTo(-w * u, -1.6 * u, -3.6 * u, 0, -2.4 * u, 0);
      g.lineTo(2.4 * u, 0);
      g.bezierCurveTo(3.6 * u, 0, w * u, -1.6 * u, w * u, -y0 * u);
    } else {
      g.lineTo(-w * u, -r);
      g.quadraticCurveTo(-w * u, 0, -w * u + r, 0);
      g.lineTo(w * u - r, 0);
      g.quadraticCurveTo(w * u, 0, w * u, -r);
      g.lineTo(w * u, -y0 * u);
    }
    g.bezierCurveTo(x1 * u, -y1 * u, x2 * u, -y2 * u, 2 * u, -y3 * u);
    g.lineTo(2 * u, -vrh * u);
    g.closePath();
    return;
  }
  const t = 2 * v; // (tijelo je vitkijoj boci toliko više)
  g.beginPath();
  g.moveTo(-2 * u, -vrh * u);
  g.lineTo(-2 * u, -(12 + t) * u);
  g.bezierCurveTo(-4 * u, -(10.8 + t) * u, -4 * u, -(9.6 + t) * u, -4 * u, -(8 + t) * u);
  g.lineTo(-4 * u, -r);
  g.quadraticCurveTo(-4 * u, 0, -4 * u + r, 0);
  g.lineTo(4 * u - r, 0);
  g.quadraticCurveTo(4 * u, 0, 4 * u, -r);
  g.lineTo(4 * u, -(8 + t) * u);
  g.bezierCurveTo(4 * u, -(9.6 + t) * u, 4 * u, -(10.8 + t) * u, 2 * u, -(12 + t) * u);
  g.lineTo(2 * u, -vrh * u);
  g.closePath();
}
/** Pletena košara oko donjeg dijela trbušaste boce (crta se unutar njezina obrisa). */
function kosara(g: G, u: number) {
  const y1 = -7.9 * u;
  const s = g.createLinearGradient(-5.1 * u, 0, 5.1 * u, 0);
  s.addColorStop(0, '#7D5A2C');
  s.addColorStop(0.3, '#DDB873');
  s.addColorStop(0.62, '#BC9150');
  s.addColorStop(1, '#6B4A22');
  g.fillStyle = s;
  g.fillRect(-6 * u, y1, 12 * u, 9 * u);
  // vodoravne niti, pa preko njih rebra koja prate trbuh boce
  g.strokeStyle = 'rgba(70,44,16,.5)';
  g.lineWidth = Math.max(0.6, 0.12 * u);
  g.beginPath();
  for (let r = 0; r < 9; r++) {
    const y = y1 + (0.75 + r * 0.92) * u;
    g.moveTo(-5.4 * u, y);
    g.quadraticCurveTo(0, y + 0.7 * u, 5.4 * u, y);
  }
  g.stroke();
  g.strokeStyle = 'rgba(255,226,166,.55)';
  g.lineWidth = Math.max(0.8, 0.26 * u);
  g.beginPath();
  for (const k of [-0.82, -0.48, -0.16, 0.16, 0.48, 0.82]) {
    g.moveTo(k * 4.5 * u, y1 + 0.5 * u);
    g.bezierCurveTo(k * 5.9 * u, -5.4 * u, k * 5.6 * u, -2 * u, k * 2.9 * u, 0);
  }
  g.stroke();
  // gornji rub košare
  g.strokeStyle = '#F0CF90';
  g.lineWidth = 0.75 * u;
  g.beginPath();
  g.moveTo(-5.2 * u, y1);
  g.quadraticCurveTo(0, y1 + 0.9 * u, 5.2 * u, y1);
  g.stroke();
}
/** Boca kao ikona uz podkategoriju, samo veća: zeleno staklo, svijetao obrub, zlato na grlu; kroz staklo se vidi vino. */
export function boca(g: G, b: Boca) {
  const { u, vino, stil = 'ikona', naglasak = GOLD, v = 0, oblik = 'bordo' } = b;
  const vrhB = bocaH(v);
  const dulje = 2 * v;
  const samoObris = stil === 'obris';
  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  obrisBoce(g, u, v, oblik);
  if (samoObris) {
    g.fillStyle = 'rgba(255,255,255,.045)';
    g.fill();
  } else {
    const s = g.createLinearGradient(-4 * u, 0, 4 * u, 0);
    s.addColorStop(0, mix(STAKLO, '#0B1410', 0.35));
    s.addColorStop(0.22, mix(STAKLO, '#8FBF8A', 0.16));
    s.addColorStop(0.55, STAKLO);
    s.addColorStop(1, mix(STAKLO, '#0B1410', 0.5));
    g.fillStyle = s;
    g.fill();
  }
  // vino: površina ostaje vodoravna i kad se boca nagne
  g.save();
  obrisBoce(g, u, v, oblik);
  g.clip();
  const vrh = lerp(-0.6, 1.6 - vrhB, clamp(b.puna)) * u;
  const nag = Math.tan(clamp(b.nagib ?? 0, -0.6, 0.6)) * 6 * u;
  g.beginPath();
  g.moveTo(-6 * u, vrh - nag);
  g.quadraticCurveTo(0, vrh + 0.25 * u, 6 * u, vrh + nag);
  g.lineTo(6 * u, u);
  g.lineTo(-6 * u, u);
  g.closePath();
  const f = g.createLinearGradient(-4 * u, 0, 4 * u, 0);
  if (samoObris) {
    f.addColorStop(0, prozirno(vino, 0.62));
    f.addColorStop(0.3, prozirno(mix(vino, '#FFFFFF', 0.18), 0.72));
    f.addColorStop(1, prozirno(mix(vino, '#0C0409', 0.35), 0.72));
  } else {
    f.addColorStop(0, mix(mix(vino, STAKLO, 0.42), '#0A0708', 0.5));
    f.addColorStop(0.27, mix(mix(vino, STAKLO, 0.24), '#0A0708', 0.1));
    f.addColorStop(0.6, mix(mix(vino, STAKLO, 0.34), '#0A0708', 0.28));
    f.addColorStop(1, mix(mix(vino, STAKLO, 0.5), '#0A0708', 0.62));
  }
  g.fillStyle = f;
  g.fill();
  g.strokeStyle = prozirno(mix(vino, '#FFFFFF', 0.35), 0.5);
  g.lineWidth = Math.max(0.7, 0.13 * u);
  g.beginPath();
  g.moveTo(-6 * u, vrh - nag);
  g.quadraticCurveTo(0, vrh + 0.25 * u, 6 * u, vrh + nag);
  g.stroke();
  // odsjaj uz lijevi rub
  g.strokeStyle = samoObris ? 'rgba(255,255,255,.28)' : 'rgba(225,245,220,.34)';
  g.lineWidth = 0.55 * u;
  g.beginPath();
  const [sx, sod, sdo, vrat] = oblik === 'bordo' ? [-2.75, 2.1, 7.3 + dulje, 11.9 + dulje] : SJAJ[oblik];
  g.moveTo(sx * u, -sdo * u);
  g.lineTo(sx * u, -sod * u);
  g.moveTo(-1.05 * u, -(vrhB - 4.2) * u);
  g.lineTo(-1.05 * u, -Math.min(vrat, vrhB - 4.4) * u);
  g.stroke();
  if (oblik === 'pletena') kosara(g, u);
  g.restore();
  // zlato na grlu
  if (!samoObris) {
    const dno = stil === 'pjenusac' ? -(11.4 + dulje) : 3.1 - vrhB;
    const rame = -(12 + dulje);
    const z = g.createLinearGradient(-2 * u, 0, 2 * u, 0);
    z.addColorStop(0, '#B98A45');
    z.addColorStop(0.35, '#FBDDA2');
    z.addColorStop(1, '#A87A3B');
    g.beginPath();
    g.moveTo(-2 * u, (0.4 - vrhB) * u);
    g.lineTo(-2 * u, Math.min(dno, rame) * u);
    if (dno > rame) {
      g.quadraticCurveTo(-2.9 * u, (rame + 0.4) * u, -3.2 * u, dno * u + 0.5 * u);
      g.quadraticCurveTo(0, dno * u - 0.6 * u, 3.2 * u, dno * u + 0.5 * u);
      g.quadraticCurveTo(2.9 * u, (rame + 0.4) * u, 2 * u, rame * u);
    } else {
      g.quadraticCurveTo(0, dno * u + 0.5 * u, 2 * u, dno * u);
    }
    g.lineTo(2 * u, (0.4 - vrhB) * u);
    g.closePath();
    g.fillStyle = z;
    g.fill();
  }
  obrisBoce(g, u, v, oblik);
  g.strokeStyle = samoObris ? naglasak : INK;
  g.lineWidth = Math.max(1, samoObris ? 0.26 * u : 0.2 * u);
  g.stroke();
  // prsten na otvoru
  rub(g, -2.3 * u, -(vrhB + 0.05) * u, 4.6 * u, 0.8 * u, 0.36 * u);
  if (samoObris) {
    g.lineWidth = Math.max(1, 0.24 * u);
    g.stroke();
  } else oboji(g, samoObris ? 'transparent' : '#D9AE6A', INK, Math.max(1, 0.16 * u));
  g.restore();
}

/* ———————————————————————— čep ———————————————————————— */

/** Ravan čep (valjak, ne gljiva); (0, 0) je sredina donjeg dijela, ide prema gore. `hw` pola širine, `len` duljina. */
export function cep(g: G, hw: number, len: number, vino: string, obris?: string) {
  const ry = hw * 0.26;
  g.save();
  g.lineJoin = 'round';
  const tijelo = () => {
    g.beginPath();
    g.moveTo(-hw, -len + ry * 0.4);
    g.lineTo(-hw, -ry * 0.6);
    g.quadraticCurveTo(-hw * 0.96, ry * 0.5, 0, ry * 0.7);
    g.quadraticCurveTo(hw * 0.96, ry * 0.5, hw, -ry * 0.6);
    g.lineTo(hw, -len + ry * 0.4);
    g.ellipse(0, -len, hw, ry, 0, 0, Math.PI, true);
    g.closePath();
  };
  if (obris) {
    tijelo();
    oboji(g, 'rgba(211,166,119,.2)', obris, Math.max(1, hw * 0.16));
    g.beginPath();
    g.ellipse(0, -len, hw, ry, 0, 0, TAU);
    g.stroke();
    g.restore();
    return;
  }
  const c = g.createLinearGradient(-hw, 0, hw, 0);
  c.addColorStop(0, '#A9764C');
  c.addColorStop(0.32, '#DDB283');
  c.addColorStop(0.62, '#CB9A69');
  c.addColorStop(1, '#8F5E37');
  tijelo();
  g.fillStyle = c;
  g.fill();
  g.save();
  tijelo();
  g.clip();
  // donji kraj je bio u vinu
  const m = g.createLinearGradient(0, 0, 0, -len * 0.3);
  m.addColorStop(0, prozirno(mix(vino, '#3A1418', 0.25), 0.85));
  m.addColorStop(0.45, prozirno(vino, 0.45));
  m.addColorStop(1, prozirno(vino, 0));
  g.fillStyle = m;
  g.fillRect(-hw, -len * 0.3, hw * 2, len * 0.3 + ry);
  // pluto: sitne jamice i par duljih brazdi
  const n = Math.round((hw * len) / 26);
  for (let i = 0; i < n; i++) {
    g.beginPath();
    g.ellipse(-hw * 0.86 + sluc(i) * hw * 1.72, -len * 0.06 - sluc(i + 50.5) * len * 0.86, hw * (0.05 + (i % 3) * 0.035), hw * (0.035 + (i % 2) * 0.03), 0, 0, TAU);
    g.fillStyle = 'rgba(84,46,24,.62)';
    g.fill();
  }
  g.strokeStyle = 'rgba(84,46,24,.5)';
  g.lineWidth = Math.max(0.6, hw * 0.07);
  for (let i = 0; i < 3; i++) {
    const x = hw * (-0.5 + i * 0.52);
    const y = -len * (0.28 + sluc(i + 7) * 0.5);
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + hw * 0.07, y - len * 0.05, x - hw * 0.03, y - len * 0.1);
    g.stroke();
  }
  g.restore();
  // gornja ploha
  g.beginPath();
  g.ellipse(0, -len, hw, ry, 0, 0, TAU);
  oboji(g, '#E8C598', INK, Math.max(0.9, hw * 0.1));
  tijelo();
  g.strokeStyle = INK;
  g.lineWidth = Math.max(0.9, hw * 0.1);
  g.stroke();
  g.restore();
}

/* ———————————————————————— vadičepi ———————————————————————— */

/** Spirala vadičepa od y0 do y1 (y raste prema dolje); `faza` je okreće. */
function spirala(g: G, y0: number, y1: number, r: number, korak: number, faza: number, w: number) {
  g.beginPath();
  for (let y = y0; y <= y1 + 0.01; y += korak / 14) g.lineTo(Math.sin(((y - y0) / korak) * TAU + faza) * r * clamp((y1 - y) / (korak * 0.6), 0.1, 1), y);
  g.lineCap = 'round';
  g.strokeStyle = DARK;
  g.lineWidth = w * 2.2;
  g.stroke();
  g.strokeStyle = INK;
  g.lineWidth = w;
  g.stroke();
}
/** Dio spirale koji viri iz čepa; (0, 0) je vrh čepa. */
function vrat(g: G, k: number, faza: number) {
  spirala(g, -9 * k, 3 * k, 3.1 * k, 7.5 * k, faza, 1.1 * k);
}
/** Drvena ručka (T): `okret` je kut vrtnje oko osi čepa, pa se ručka suzi i raširi. (0, 0) je vrh čepa. */
export function rucka(g: G, k: number, okret: number) {
  g.save();
  vrat(g, k, okret);
  crta(g, [0, -17 * k, 0, -8 * k], DARK, 4.2 * k);
  crta(g, [0, -17 * k, 0, -8 * k], '#D9D0D6', 2.2 * k);
  const c = Math.cos(okret);
  const w = (6.5 + 19.5 * Math.abs(c)) * k;
  const h = 9.5 * k;
  const d = g.createLinearGradient(0, -22 * k - h / 2, 0, -22 * k + h / 2);
  d.addColorStop(0, '#8A4A5C');
  d.addColorStop(0.5, WOOD);
  d.addColorStop(1, '#351420');
  rub(g, -w, -22 * k - h / 2, w * 2, h, h / 2);
  oboji(g, d, GOLD, 1.1 * k);
  // zlatni prsten u sredini i kraj ručke koji gleda prema nama
  rub(g, -3 * k, -22 * k - h / 2 - 0.6 * k, 6 * k, h + 1.2 * k, 1.6 * k);
  oboji(g, '#C99A55', INK, 0.8 * k);
  const s = Math.sin(okret);
  if (Math.abs(s) > 0.25) {
    g.beginPath();
    g.ellipse((c > 0 ? 1 : -1) * Math.sign(s) * w * 0.82 * Math.abs(c), -22 * k, 3.4 * k * Math.abs(s), 3.6 * k, 0, 0, TAU);
    g.fillStyle = 'rgba(240,194,123,.28)';
    g.fill();
  }
  g.restore();
}
/** Konobarski vadičep zaboden u čep: drška vodoravno preko čepa, poluga visi sa strane. (0, 0) je vrh čepa. */
export function konobarski(g: G, k: number, poluga: number) {
  g.save();
  vrat(g, k, 0.6);
  g.translate(0, -12 * k);
  g.scale(k, k);
  // poluga s nožicom (desno), njiše se oko svoje osi
  g.save();
  g.translate(25, 1);
  g.rotate(poluga);
  g.beginPath();
  g.moveTo(-2.6, 0);
  g.lineTo(-3.4, 24);
  g.lineTo(-7.2, 27);
  g.lineTo(-6, 30);
  g.lineTo(0.2, 28.6);
  g.lineTo(2.6, 0);
  g.closePath();
  oboji(g, STEEL, INK, 1);
  g.restore();
  // drška
  g.rotate(-0.05);
  g.beginPath();
  g.moveTo(29, -5);
  g.bezierCurveTo(12, -9.5, -8, -5, -22, -8.4);
  g.bezierCurveTo(-35, -11, -41, -4, -38, 1.4);
  g.bezierCurveTo(-32, 6, -22, 1.5, -10, 3.2);
  g.bezierCurveTo(4, 5, 16, 4.6, 29, 4);
  g.bezierCurveTo(32.5, 2, 32.5, -3, 29, -5);
  g.closePath();
  const d = g.createLinearGradient(0, -10, 0, 6);
  d.addColorStop(0, '#8A4456');
  d.addColorStop(1, '#431C28');
  oboji(g, d, GOLD, 1.2);
  crta(g, [20, -2.6, -30, -4.4], gold(0.45), 0.9);
  for (const x of [-9, -23]) krug(g, x, -1.4, 1.5, GOLD);
  krug(g, 25, -0.4, 3.2, STEEL);
  g.strokeStyle = INK;
  g.lineWidth = 0.9;
  g.stroke();
  krug(g, 0, -0.6, 2.6, STEEL);
  g.stroke();
  g.restore();
}
/** Krilati vadičep: `krila` 1 = gore (zaboden), 0 = dolje (čep izvučen). (0, 0) je vrh čepa. */
export function krilati(g: G, k: number, krila: number) {
  g.save();
  g.scale(k, k);
  spirala(g, -10, 2, 3, 6.5, 0.4, 1.1);
  const PY = -32;
  const rise = (1 - krila) * 9;
  // zupčana letva i ručka
  rub(g, -2.6, PY - 13 - rise, 5.2, 26 + rise, 1);
  oboji(g, '#5B4F5B', INK, 0.8);
  for (let y = PY - 10 - rise; y < PY + 8; y += 3.2) crta(g, [-2.6, y, 2.6, y], ink(0.5), 0.6);
  rub(g, -13, PY - 20 - rise, 26, 6.6, 3.3);
  const d = g.createLinearGradient(0, PY - 20 - rise, 0, PY - 13 - rise);
  d.addColorStop(0, '#8A4A5C');
  d.addColorStop(1, '#3E1824');
  oboji(g, d, GOLD, 1);
  // zvono
  g.beginPath();
  g.moveTo(-6, PY - 5);
  g.lineTo(-6, PY + 7);
  g.bezierCurveTo(-6.4, PY + 15, -12, PY + 16, -12.5, -6);
  g.lineTo(-12.5, -1);
  g.lineTo(12.5, -1);
  g.lineTo(12.5, -6);
  g.bezierCurveTo(12, PY + 16, 6.4, PY + 15, 6, PY + 7);
  g.lineTo(6, PY - 5);
  g.closePath();
  const z = g.createLinearGradient(-12, 0, 12, 0);
  z.addColorStop(0, 'rgba(167,156,166,.34)');
  z.addColorStop(0.35, 'rgba(235,226,232,.5)');
  z.addColorStop(1, 'rgba(120,108,120,.34)');
  oboji(g, z, INK, 1);
  // krila
  const a = lerp(-0.95, 1.05, krila);
  for (const q of [-1, 1]) {
    g.save();
    g.translate(q * 6.5, PY);
    g.scale(q, 1);
    g.rotate(-a);
    g.beginPath();
    g.moveTo(0, -2.8);
    g.bezierCurveTo(10, -6, 18, -2, 29, -3.6);
    g.arc(31, 0, 3.8, -1.9, 1.9);
    g.bezierCurveTo(18, 3, 10, 2, 0, 3);
    g.closePath();
    const v = g.createLinearGradient(0, -4, 0, 4);
    v.addColorStop(0, '#DAD0D7');
    v.addColorStop(1, '#857984');
    oboji(g, v, INK, 0.9);
    g.beginPath();
    g.arc(31, 0, 1.7, 0, TAU);
    g.strokeStyle = 'rgba(30,18,32,.7)';
    g.stroke();
    for (let i = 0; i < 8; i++) {
      const b = (i / 8) * TAU + 0.2;
      crta(g, [Math.cos(b) * 3.6, Math.sin(b) * 3.6, Math.cos(b) * 5.2, Math.sin(b) * 5.2], INK, 1.2);
    }
    krug(g, 0, 0, 4, '#6A5E69');
    g.strokeStyle = INK;
    g.lineWidth = 0.9;
    g.stroke();
    krug(g, 0, 0, 1.2, GOLD);
    g.restore();
  }
  g.restore();
}
/** Žičana košarica s pločicom (pjenušac); (0, 0) je vrh čepa, `hw` pola širine čepa. */
export function kosarica(g: G, hw: number, len: number) {
  g.save();
  g.strokeStyle = '#E9DFC6';
  g.lineWidth = Math.max(0.8, hw * 0.11);
  for (const x of [-1, -0.34, 0.34, 1]) {
    g.beginPath();
    g.moveTo(x * hw * 0.7, -hw * 0.1);
    g.quadraticCurveTo(x * hw * 1.25, len * 0.35, x * hw * 1.12, len * 0.8);
    g.stroke();
  }
  g.beginPath();
  g.ellipse(0, len * 0.8, hw * 1.14, hw * 0.3, 0, 0, TAU);
  g.stroke();
  g.beginPath();
  g.ellipse(0, -hw * 0.12, hw * 0.86, hw * 0.28, 0, 0, TAU);
  const z = g.createLinearGradient(-hw, 0, hw, 0);
  z.addColorStop(0, '#B98A45');
  z.addColorStop(0.4, '#FBDDA2');
  z.addColorStop(1, '#A87A3B');
  oboji(g, z, INK, Math.max(0.8, hw * 0.09));
  g.restore();
}

/* ———————————————————————— mlaz ———————————————————————— */

export type Mlaz = {
  /** Pola širine mlaza (px). */
  hw: number;
  /** Lelujanje: koliko (px), na kojoj duljini (px), kojom brzinom (rad/s). */
  val?: [number, number, number];
  /** Dva pramena koja se ovijaju. */
  pramenovi?: boolean;
  /** Umjesto neprekinutog mlaza niz duguljastih kapi. */
  kapi?: boolean;
  /** Mjehurići i pjena u mlazu. */
  pjena?: boolean;
  /** Samo obris. */
  obris?: string;
};
export type Mjera = {
  /** Os mlaza na zaslonu. */
  x: number;
  /** Čelo mlaza (gore), čep i rep (dolje), na zaslonu. */
  celo: number;
  cep: number;
  rep: number;
  /** Donji kraj čepa do kojeg se mlaz proširi i duljina čepa (0 = nema čepa). */
  cepHw: number;
  cepLen: number;
  /** Izlazi li rep još iz grla (tada je pun, ne šiljast). */
  izGrla: boolean;
  vino: string;
  t: number;
  /** Koliko je mlaz već putovao (px): valovi i mjehurići putuju s njim. */
  put: number;
  /** Visina platna (crta se samo ono što se vidi). */
  H: number;
};
/** Presjek mlaza na udaljenosti `d` od čela (px): 0 = nema ga. */
function presjek(d: number, m: Mjera, o: Mlaz, L: number): number {
  const isp = m.cep - m.celo; // (ispred čepa: tanji jezičac)
  const r = L - d;
  // (čelo je zaobljena kap, rep se istanji)
  const c = d < 26 ? Math.sqrt(clamp(d / 11)) * (1 + 0.5 * meko(1 - d / 26)) : 1;
  const k = m.izGrla ? 1 : Math.pow(clamp(r / 120), 0.6);
  const t = m.cepLen && d < isp - 4 ? 0.62 : 1;
  // vrat i trbuh: blagi valovi koji putuju s mlazom
  const v = 1 + 0.13 * Math.sin(d * 0.045 + 1.3) + 0.08 * Math.sin(d * 0.083 - m.t * 2.1);
  let w = o.hw * c * k * t * v;
  if (m.cepLen) {
    // uz čep se vino razlije oko njega
    const g = d - isp;
    const a = g > 0 ? meko(1 - g / 20) : meko(1 - (-g - m.cepLen) / 16) * (g < -m.cepLen ? 1 : 0);
    w = lerp(w, Math.max(w, m.cepHw * 0.82), a);
  }
  return w;
}
const pomak = (d: number, m: Mjera, o: Mlaz) => (o.val ? o.val[0] * Math.sin((d / o.val[1]) * TAU - m.t * o.val[2]) * meko(d / 70) : 0);
/** Jedan pramen (ili cijeli mlaz) kao zatvoren oblik. */
function tijeloMlaza(g: G, m: Mjera, sirina: (d: number) => number, os: (d: number) => number, L: number) {
  const od = clamp(-8 - m.celo, 0, L);
  const dO = clamp(m.H + 8 - m.celo, 0, L);
  const K = 5;
  const n = Math.max(2, Math.ceil((dO - od) / K));
  const lijevo: number[] = [];
  const desno: number[] = [];
  for (let i = 0; i <= n; i++) {
    const d = lerp(od, dO, i / n);
    const w = sirina(d);
    const x = m.x + os(d);
    lijevo.push(x - w, m.celo + d);
    desno.push(x + w, m.celo + d);
  }
  g.beginPath();
  g.moveTo(lijevo[0], lijevo[1]);
  for (let i = 2; i < lijevo.length; i += 2) g.lineTo(lijevo[i], lijevo[i + 1]);
  for (let i = desno.length - 2; i >= 0; i -= 2) g.lineTo(desno[i], desno[i + 1]);
  g.closePath();
}
function bojaMlaza(g: G, x: number, w: number, vino: string) {
  const f = g.createLinearGradient(x - w, 0, x + w, 0);
  f.addColorStop(0, mix(vino, '#12040A', 0.3));
  f.addColorStop(0.3, mix(vino, '#FFFFFF', 0.24));
  f.addColorStop(0.58, vino);
  f.addColorStop(1, mix(vino, '#12040A', 0.42));
  return f;
}
/** Kap izdužena u smjeru leta. */
export function kap(g: G, x: number, y: number, r: number, dulje: number, vino: string) {
  g.beginPath();
  g.moveTo(x, y - r * dulje * 0.9);
  g.bezierCurveTo(x + r * 1.15, y - r * 0.9, x + r * 1.05, y + r * 0.5, x + r * 0.28, y + r * dulje);
  g.quadraticCurveTo(x, y + r * dulje * 1.35, x - r * 0.28, y + r * dulje);
  g.bezierCurveTo(x - r * 1.05, y + r * 0.5, x - r * 1.15, y - r * 0.9, x, y - r * dulje * 0.9);
  g.closePath();
  g.fillStyle = bojaMlaza(g, x, r, vino);
  g.fill();
  if (r > 1.6) {
    g.beginPath();
    g.ellipse(x - r * 0.34, y - r * 0.25, r * 0.16, r * 0.5, 0, 0, TAU);
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.fill();
  }
}
/** Uski mlaz vina: od repa (dolje) kroz čep do čela (gore). Stalan hitac koji se samo malo rastegne. */
export function mlaz(g: G, m: Mjera, o: Mlaz) {
  const L = m.rep - m.celo;
  if (L < 3) return;
  const isp = m.cep - m.celo;
  g.save();
  g.lineJoin = 'round';
  if (o.kapi) {
    // niz duguljastih kapi: razmak raste prema repu, svaka lagano titra
    const K = 30;
    for (let d = 10 + (isp % K), i = 0; d < L - 4; d += K, i++) {
      const y = m.celo + d;
      if (y < -40 || y > m.H + 40) continue;
      const a = m.izGrla ? 1 : clamp((L - d) / 90);
      const r = o.hw * (0.86 + 0.3 * sluc(i + 3)) * lerp(0.45, 1, Math.pow(a, 0.5)) * (d < isp - m.cepLen ? 0.7 : 1) * (1 + 0.06 * Math.sin(m.t * 9 + i * 2.1));
      kap(g, m.x + Math.sin(i * 2.4) * 0.8, y, r, 2.15 + 0.12 * Math.sin(m.t * 7 + i), m.vino);
      if (i % 2) krug(g, m.x + Math.sin(i * 1.3) * o.hw * 0.7, y + K / 2, o.hw * 0.24, bojaMlaza(g, m.x, o.hw, m.vino));
    }
    g.restore();
    return;
  }
  const w = (d: number) => presjek(d, m, o, L);
  const os = (d: number) => pomak(d, m, o);
  if (o.pramenovi) {
    // dva pramena: onaj koji je straga crta se prvi, pa se križaju kao pletenica
    const faza = (d: number) => (d / 62) * TAU - m.put * 0.012;
    const A = (q: number) => (d: number) => q * Math.sin(faza(d)) * o.hw * 0.92 * meko(d / 40) * clamp((L - d) / 60);
    const S = (d: number) => w(d) * 0.56;
    const korak = 31;
    const pocetak = Math.floor((m.put * 0.012 * 62) / TAU / korak) * korak;
    for (const q of [-1, 1]) {
      tijeloMlaza(g, m, S, A(q), L);
      g.fillStyle = bojaMlaza(g, m.x, o.hw * 1.5, q < 0 ? mix(m.vino, '#12040A', 0.28) : m.vino);
      g.fill();
    }
    // (na svakom drugom križanju naprijed dođe onaj drugi)
    g.save();
    g.beginPath();
    for (let d = -korak * 2 - (pocetak % (korak * 2)) + ((m.put * 0.012 * 62) / TAU); d < L; d += korak * 2) g.rect(m.x - 30, m.celo + d, 60, korak);
    g.clip();
    tijeloMlaza(g, m, S, A(-1), L);
    g.fillStyle = bojaMlaza(g, m.x, o.hw * 1.5, m.vino);
    g.fill();
    g.restore();
  } else {
    tijeloMlaza(g, m, w, os, L);
    if (o.obris) {
      const f = g.createLinearGradient(m.x - o.hw, 0, m.x + o.hw, 0);
      f.addColorStop(0, prozirno(m.vino, 0.5));
      f.addColorStop(1, prozirno(mix(m.vino, '#0C0409', 0.3), 0.62));
      oboji(g, f, o.obris, 1.2);
    } else {
      g.fillStyle = bojaMlaza(g, m.x, Math.max(o.hw, 2), m.vino);
      g.fill();
      if (o.hw > 2.2) {
        // tanak odsjaj niz mlaz
        const od = clamp(-8 - m.celo, 16, L);
        const dO = clamp(m.H + 8 - m.celo, 16, L - 20);
        g.beginPath();
        for (let d = od; d <= dO; d += 7) {
          const x = m.x + os(d) - w(d) * 0.42;
          if (d === od) g.moveTo(x, m.celo + d);
          else g.lineTo(x, m.celo + d);
        }
        g.strokeStyle = 'rgba(255,255,255,.34)';
        g.lineWidth = Math.max(0.7, o.hw * 0.2);
        g.lineCap = 'round';
        g.stroke();
      }
    }
  }
  if (o.pjena) {
    // mjehurići i pjena putuju s mlazom
    for (let i = 0; i < L / 7; i++) {
      const d = 8 + i * 7 + sluc(i) * 5;
      const y = m.celo + d;
      if (y < -8 || y > m.H + 8) continue;
      const s = clamp((L - d) / 60);
      const gore = meko(1 - Math.abs(d - isp) / 70);
      const x = m.x + os(d) + (sluc(i + 20) - 0.5) * 2 * (w(d) + 1.6 + gore * 3.4);
      const r = (0.7 + sluc(i + 40) * 1.3 + gore * 1.3) * s;
      krug(g, x, y, r, `rgba(255,248,228,${0.42 + 0.3 * sluc(i + 9)})`);
    }
  }
  // par sitnih kapi uz čelo i oko mlaza: lete jednako brzo
  const koliko = o.hw < 2.2 ? 3 : 6;
  for (let i = 0; i < koliko; i++) {
    const d = i < 3 ? -7 - i * 9 - sluc(i) * 5 : isp + 30 + sluc(i + 5) * 120;
    if (i >= 3 && d > L - 20) continue;
    const y = m.celo + d;
    if (y < -10 || y > m.H + 10) continue;
    const q = i < 3 ? (sluc(i + 30) - 0.5) * 3 : (i % 2 ? 1 : -1) * (o.hw + 3 + sluc(i + 11) * 4);
    kap(g, m.x + q, y, (i < 3 ? 1.9 - i * 0.35 : 1.1) * clamp(o.hw / 3, 0.6, 1.2), 1.5, m.vino);
  }
  g.restore();
}
/** Pjena na grlu: `k` 0–1. (0, 0) je sredina otvora. */
export function pjena(g: G, hw: number, k: number, t: number, dolje: number) {
  if (k <= 0) return;
  for (let i = 0; i < 16; i++) {
    const a = sluc(i) * Math.PI;
    const r = (0.5 + sluc(i + 3) * 0.6) * hw * k;
    const x = Math.cos(a) * hw * 0.95 * k;
    const y = -Math.sin(a) * hw * 0.5 * k + Math.sin(t * 6 + i) * 0.4;
    krug(g, x, y, r * 0.55, `rgba(255,${246 - (i % 3) * 5},${224 - (i % 4) * 9},.72)`);
  }
  // curi niz grlo
  for (const q of [-1, 1]) {
    const d = dolje * k * (q > 0 ? 1 : 0.7);
    for (let i = 0; i < 6; i++) krug(g, q * hw * (1 + 0.06 * Math.sin(i + t * 2)), (i / 5) * d, hw * (0.3 - i * 0.025), 'rgba(255,244,220,.66)');
  }
}
