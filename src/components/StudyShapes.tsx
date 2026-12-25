// Vinska akademija i Dnevni kviz u Podrumu kao par oblika (prijedlog „Akademija i kviz”: parovi 1, 4, 5, 7 i 10).
// Svaki oblik: w × h (px, crta se 1 : 1), d = obris, deco = ukrasi, tc = središte teksta, fit = najveća širina
// 1. i 2. retka teksta (razmak od obrisa i ukrasa barem 3 px), len = duljina obrisa (za odsjaj kviza koji čeka).
import React, { useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { Platform, Pressable, TextStyle, useWindowDimensions, View } from 'react-native';
import { Text } from './Txt';
import Svg, { G, Path } from 'react-native-svg';
import { mark } from '../data/savjeti';
import { openPage } from '../logic/nav';
import { useK } from '../textScale';
import type { ShapeId } from '../logic/podrumShape';
import { alfa, platnoFont, podloga } from '../studio';
import { body, C, head, MAX_W, mix, readable } from '../theme';
import { FAST, onFrames } from './frameClock';
import { LiquidPause } from './liquid';
import { boxed, useFontsTick, useFills, useGold, usePal, usePlain, tint } from './ui';

type Deco = { d: string; k: 'l' | 's' | 'ff' };
type Shape = { w: number; h: number; d: string; deco: Deco[]; tc: [number, number]; fit: [number, number]; len: number };

// ——— pomagala za crtanje (kao u prijedlogu) ———
type Pt = [number, number];
const F = (n: number) => String(Math.round(n * 100) / 100);
const P = (p: Pt) => F(p[0]) + ' ' + F(p[1]);
const poly = (pts: Pt[]) => 'M' + pts.map(P).join('L') + 'Z';
const arcPts = (cx: number, cy: number, r: number, a0: number, a1: number, n: number): Pt[] => {
  const o: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return o;
};
const circle = (cx: number, cy: number, r: number) => `M${F(cx - r)} ${F(cy)}a${F(r)} ${F(r)} 0 1 0 ${F(2 * r)} 0a${F(r)} ${F(r)} 0 1 0 ${F(-2 * r)} 0Z`;
// superelipsa |x/a|^n + |y/b|^n = 1
const superPt = (cx: number, cy: number, a: number, b: number, n: number, t: number): Pt => {
  const c = Math.cos(t), s = Math.sin(t);
  return [cx + a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), cy + b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)];
};
const superIn = (cx: number, cy: number, a: number, b: number, n: number, p: Pt) => Math.pow(Math.abs((p[0] - cx) / a), n) + Math.pow(Math.abs((p[1] - cy) / b), n);

// 1 · etiketa (udubljeni kutovi, unutarnji okvir) i ogrlica s grla boce
function label(): Shape {
  const w = 224, h = 60, a = 1.5, b = w - 1.5, c = 1.5, e = h - 1.5, r = 9;
  const d = `M${a + r} ${c}H${b - r}A${r} ${r} 0 0 0 ${b} ${c + r}V${e - r}A${r} ${r} 0 0 0 ${b - r} ${e}H${a + r}A${r} ${r} 0 0 0 ${a} ${e - r}V${c + r}A${r} ${r} 0 0 0 ${a + r} ${c}Z`;
  const i = 5, R = r + i, k = Math.sqrt(R * R - i * i);
  const inner = `M${F(a + k)} ${c + i}H${F(b - k)}A${R} ${R} 0 0 0 ${b - i} ${F(c + k)}V${F(e - k)}A${R} ${R} 0 0 0 ${F(b - k)} ${e - i}H${F(a + k)}A${R} ${R} 0 0 0 ${a + i} ${F(e - k)}V${F(c + k)}A${R} ${R} 0 0 0 ${F(a + k)} ${c + i}Z`;
  return { w, h, d, deco: [{ d: inner, k: 'l' }], tc: [w / 2, 30.75], fit: [192, 193], len: 540.56 };
}
function collar(): Shape {
  const w = 224, R1 = 750, t = 48, R2 = R1 + t, cx = w / 2;
  const th = Math.asin(110.5 / R2), cy = 1.5 - R1 * Math.cos(th);
  const at = (R: number, g: number): Pt => [cx + R * Math.sin(g), cy + R * Math.cos(g)];
  const h = Math.ceil(cy + R2 + 1.5);
  const d = `M${P(at(R1, -th))}A${R1} ${R1} 0 0 0 ${P(at(R1, th))}L${P(at(R2, th))}A${R2} ${R2} 0 0 1 ${P(at(R2, -th))}Z`;
  let ends = '';
  for (const g of [0.8, 0.86]) for (const sg of [-1, 1]) ends += `M${P(at(R1 + 4, sg * g * th))}L${P(at(R2 - 4, sg * g * th))}`;
  return { w, h, d, deco: [{ d: ends, k: 'l' }], tc: [cx, 33.3], fit: [161, 130], len: 526.09 };
}

// 4 · hrastova klada s godovima i hrastov list
function oakLog(): Shape {
  const w = 232, h = 60, cy = 30;
  const bark = (x: number, k: number) => 2.8 + 0.45 * Math.sin(x / 9 + k) + 0.25 * Math.sin(x / 4.3 + 1 + k);
  const top: Pt[] = [], bot: Pt[] = [];
  for (let x = 13; x <= 214; x += 3) {
    top.push([x, bark(x, 0)]);
    bot.push([x, h - bark(x, 2)]);
  }
  const endR = arcPts(214, cy, 1, -90, 90, 20).map(([x, y]): Pt => [214 + (x - 214) * 15, cy + (y - cy) * (cy - bark(214, 0))]);
  const face = arcPts(13, cy, 1, 90, 270, 24).map(([x, y]): Pt => [13 + (x - 13) * 10, cy + (y - cy) * 27.4]);
  const d = poly([...top, ...endR, ...bot.reverse(), ...face]);
  const ring = (rx: number, ry: number) => `M13 ${F(cy - ry)}A${rx} ${ry} 0 0 1 13 ${F(cy + ry)}A${rx} ${ry} 0 0 1 13 ${F(cy - ry)}Z`;
  const rings = 'M13 2.6A10 27.4 0 0 1 13 57.4' + ring(6.8, 19) + ring(4.2, 11.5) + ring(1.8, 4.8) + 'M14 26L19.5 12';
  let dash = '';
  for (const [x, l, y] of [[34, 7, 7], [58, 9, 6.5], [86, 6, 7.2], [112, 8, 6.4], [140, 6, 7], [166, 9, 6.6], [192, 7, 7.2], [44, 8, 53.2], [72, 6, 53.8], [98, 9, 53], [126, 7, 53.6], [154, 8, 53.1], [180, 6, 53.7], [204, 7, 53.2]]) dash += `M${x} ${y}h${l}`;
  return { w, h, d, deco: [{ d: rings, k: 'l' }, { d: dash, k: 'l' }], tc: [122, 31.5], fit: [190, 190], len: 533.89 };
}
function oakLeaf(): Shape {
  const w = 232, h = 64, cy = 32, x0 = 16, x1 = 228;
  const env = (x: number) => 30 * Math.pow(Math.max(0, Math.sin((Math.PI * (x - x0)) / (x1 - x0))), 0.32);
  const dip = (x: number, list: number[][]) => list.reduce((s, [xi, D, wd]) => s + D * Math.exp(-Math.pow((x - xi) / wd, 2)), 0);
  const topD = [[40, 9, 5], [68, 5.2, 5], [118, 4.6, 5], [166, 5.2, 5], [196, 9, 5]];
  const botD = [[50, 9, 5], [92, 4.6, 5], [138, 4.6, 5], [178, 7, 5], [208, 8, 4.5]];
  const xs: number[] = [];
  for (let x = x0; x <= x1; x += 1) xs.push(x);
  const top = xs.map((x): Pt => [x, cy - env(x) + dip(x, topD)]);
  const bot = xs.slice(1, -1).reverse().map((x): Pt => [x, cy + env(x) - dip(x, botD)]);
  const veins = 'M16 32.5Q30 31.5 44 30M26 32Q34 25 40 21M26 32.4Q35 38 44 43.5M196 31Q205 30.5 214 31.5M200 31Q204 24.5 209 21M202 31.2Q206 37.5 211 41';
  return { w, h, d: poly([...top, ...bot]), deco: [{ d: 'M17 32.5C11 33.5 6 35.5 2.5 39', k: 's' }, { d: veins, k: 'l' }], tc: [116, 33.25], fit: [134, 113], len: 516.61 };
}

// 5 · svitak diplome (namotani krajevi) i vrpca s urezanim krajevima
function scroll(): Shape {
  const d = 'M2 8.5A6.5 6.5 0 0 1 13.98 5H218.02A6.5 6.5 0 0 1 230 8.5V49.5A6.5 6.5 0 0 1 218.02 53H13.98A6.5 6.5 0 0 1 2 49.5Z';
  const curls = circle(8.5, 8.5, 2.4) + circle(8.5, 49.5, 2.4) + circle(223.5, 8.5, 2.4) + circle(223.5, 49.5, 2.4)
    + 'M8.5 6.1C5.4 6.1 4.6 10.4 7.4 11.6M8.5 51.9C5.4 51.9 4.6 47.6 7.4 46.4M223.5 6.1C226.6 6.1 227.4 10.4 224.6 11.6M223.5 51.9C226.6 51.9 227.4 47.6 224.6 46.4';
  return { w: 232, h: 58, d, deco: [{ d: 'M15 8.5V49.5M217 8.5V49.5', k: 'l' }, { d: curls, k: 'l' }], tc: [116, 29.5], fit: [194, 194], len: 557.02 };
}
function ribbon(): Shape {
  const d = 'M30 5Q116 -1 202 5V14H230L220 35L230 56H202V51.5Q116 45.5 30 51.5V56H2L12 35L2 14H30Z';
  return { w: 232, h: 58, d, deco: [{ d: 'M202 51.5L207 56H202ZM30 51.5L25 56H30Z', k: 'ff' }, { d: 'M202 14V51.5L207 56M30 14V51.5L25 56', k: 'l' }], tc: [116, 27.1], fit: [151, 164], len: 576.32 };
}

// 7 · vosak koji curi niz grlo i boca zapečaćena voskom
function wax(): Shape {
  const w = 228, h = 64, y = 49;
  const drips = [[206, 10, 13], [173, 8, 8], [137, 9, 12], [92, 8, 6.5], [50, 10, 13.5], [18, 9, 9.5]]; // x, širina, duljina
  let d = `M2 12Q2 2 12 2H216Q226 2 226 12V${y}`;
  for (const [x, wd, len] of drips) {
    const r = wd / 2, nk = r * 0.78;
    d += `H${F(x + r + 3)}Q${F(x + nk)} ${y} ${F(x + nk)} ${y + 3}L${F(x + r)} ${F(y + len - r)}A${F(r)} ${F(r)} 0 0 1 ${F(x - r)} ${F(y + len - r)}L${F(x - nk)} ${y + 3}Q${F(x - nk)} ${y} ${F(x - r - 3)} ${y}`;
  }
  d += 'H2Z';
  return { w, h, d, deco: [{ d: 'M204.6 53.5V57M48.6 53.5V58.5M136 53.5V56.5M7 9.5Q7.4 6.4 10.6 6', k: 'l' }], tc: [114, 26.75], fit: [200, 216], len: 637.47 };
}
function bottle(): Shape {
  const d = 'M5 2H182C192 2 195 16 204 16H218V14H226V36H223.4L223.4 39.5A1.6 1.6 0 0 1 220.2 39.5L220.2 36H218V34H215.6L215.6 37.6A1.5 1.5 0 0 1 212.6 37.6L212.6 34H209.4L209.4 35.8A1.3 1.3 0 0 1 206.8 35.8L206.8 34H204C195 34 192 48 182 48H5Q2 48 2 45V5Q2 2 5 2Z';
  return { w: 228, h: 50, d, deco: [{ d: 'M44 2V48', k: 'l' }, { d: 'M176 2V48', k: 'l' }, { d: 'M218 16V34', k: 'l' }, { d: 'M196.5 8.5Q199.5 13 198 18.5Q196.6 24 199.2 28.5Q201 33 198 40', k: 'l' }, { d: 'M206 19.5H215', k: 'l' }], tc: [110, 26.5], fit: [124, 124], len: 550.48 };
}

// 10 · natpisna ploča s „ušima” i medalja na vrpci s lovorom
function tablet(): Shape {
  const d = 'M18 1.5H214V17L230 7V51L214 41V56.5H18V41L2 51V7L18 17Z';
  return { w: 232, h: 58, d, deco: [{ d: 'M18 6H214M18 52H214', k: 'l' }, { d: circle(9, 29, 2.2) + circle(223, 29, 2.2), k: 'l' }], tc: [116, 30.5], fit: [188, 188], len: 617.47 };
}
function medal(): Shape {
  const w = 232, h = 62, cx = 116, cy = 31, a = 72, b = 29.5, n = 2.4;
  // vrpca iza medalje: dva kraka s urezanim krajevima; obris je unija medalje i krakova
  const tailR: Pt[] = [[150, 20], [229, 24.5], [220.5, 35], [229, 45.5], [150, 42]];
  const tailL = tailR.map(([x, y]): Pt => [w - x, y]).reverse();
  const cross = (p: Pt, q: Pt): Pt => {
    let lo = 0, hi = 1;
    for (let k = 0; k < 40; k++) {
      const m = (lo + hi) / 2;
      if (superIn(cx, cy, a, b, n, [p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m]) < 1) lo = m;
      else hi = m;
    }
    return [p[0] + (q[0] - p[0]) * lo, p[1] + (q[1] - p[1]) * lo];
  };
  const angle = (p: Pt) => {
    const dx = (p[0] - cx) / a, dy = (p[1] - cy) / b;
    return Math.atan2(Math.sign(dy) * Math.pow(Math.abs(dy), n / 2), Math.sign(dx) * Math.pow(Math.abs(dx), n / 2));
  };
  const arcS = (t0: number, t1: number, steps: number) => {
    const o: Pt[] = [];
    for (let i = 1; i < steps; i++) o.push(superPt(cx, cy, a, b, n, t0 + ((t1 - t0) * i) / steps));
    return o;
  };
  const rTop = cross(tailR[0], tailR[1]), rBot = cross(tailR[4], tailR[3]);
  const lBot = cross(tailL[0], tailL[1]), lTop = cross(tailL[4], tailL[3]);
  const pts = [rTop, tailR[1], tailR[2], tailR[3], rBot, ...arcS(angle(rBot), angle(lBot), 80), lBot, tailL[1], tailL[2], tailL[3], lTop, ...arcS(angle(lTop), angle(rTop) + 2 * Math.PI, 80)];
  // lovorove grančice uz lijevi i desni rub medalje
  let laurel = '';
  for (const sg of [-1, 1]) {
    const bx = cx + sg * 59;
    laurel += `M${F(bx)} 50Q${F(bx + sg * 7)} 31 ${F(bx)} 12`;
    for (let i = 0; i < 4; i++) {
      const y = 44 - i * 9, x = bx + sg * (5.2 - Math.abs(i - 1.5) * 1.6);
      laurel += `M${F(x)} ${F(y)}q${F(sg * 4.5)} -1 ${F(sg * 6)} -5.5q${F(-sg * 4.5)} 0.6 ${F(-sg * 6)} 5.5Z`;
    }
  }
  return { w, h, d: poly(pts), deco: [{ d: laurel, k: 'l' }], tc: [cx, 32.5], fit: [109, 105], len: 867.5 };
}

/** Parovi: a = Vinska akademija (gore), q = Dnevni kviz (dolje); oba oblika iste širine. */
export const PAIRS: Record<ShapeId, { a: Shape; q: Shape }> = {
  label: { a: label(), q: collar() },
  oak: { a: oakLog(), q: oakLeaf() },
  scroll: { a: scroll(), q: ribbon() },
  wax: { a: wax(), q: bottle() },
  tablet: { a: tablet(), q: medal() }
};
const GAP = 10;
/** Stalna visina mjesta za par (najviši par): promjena oblika ne pomiče ništa ispod. */
const PAIR_H = Math.max(...Object.values(PAIRS).map((p) => p.a.h + p.q.h));
const PAIR_W = Math.max(...Object.values(PAIRS).map((p) => Math.max(p.a.w, p.q.w)));
/** Oblici rastu sa slovima (postavka „Veličina slova”), ali nikad preko širine stranice (20 px razmaka sa svake strane). */
function useShapeK(): { k: number; K: number } {
  const K = useK();
  const avail = Math.min(useWindowDimensions().width, MAX_W) - 40;
  return { k: Math.max(1, Math.min(K, avail / PAIR_W)), K };
}

// ukrasi: tanke crte (l), jače crte (s), ispune (ff)
const DECO: Record<Deco['k'], { sw: number; op: number; fill?: number }> = { l: { sw: 1, op: 0.55 }, s: { sw: 1.4, op: 0.9 }, ff: { sw: 0, op: 0.22, fill: 1 } };

// ——— tekst: naslov (DM Serif Display 16 px) i redak ispod (Manrope 11 px, podebljano) ———
const S1 = 16, S2 = 11, LH1 = 17, LH2 = 14, MT2 = 2;
const NOWRAP = (Platform.OS === 'web' ? { whiteSpace: 'nowrap' } : {}) as unknown as TextStyle;
let meter: CanvasRenderingContext2D | null | undefined;
const widths = new Map<string, number>();
/** Širina teksta (px) u zadanom fontu; na webu izmjerena, drugdje procjena. */
function measure(text: string, font: string, size: number, fonts: number, guess: number): number {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return text.length * size * guess;
  const key = `${fonts}|${font}|${text}`;
  const hit = widths.get(key);
  if (hit !== undefined) return hit;
  if (meter === undefined) meter = document.createElement('canvas').getContext('2d');
  if (!meter) return text.length * size * guess;
  meter.font = platnoFont(font);
  const w = meter.measureText(text).width;
  if (widths.size > 200) widths.clear();
  widths.set(key, w);
  return w;
}
// slova se smanje točno koliko treba da redak stane u svoj dio oblika (nikad ne prelazi rub ni ukras)
const fitSize = (size: number, natural: number, room: number) => (natural > room ? Math.max(6, Math.floor(((size * room) / natural) * 10) / 10) : size);

// ——— svjetlucanje kviza koji čeka: obris tiho diše, a odsjaj polako obilazi rub ———
const reduceQuery = () => (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null);
function subReduce(f: () => void) {
  const q = reduceQuery();
  q?.addEventListener?.('change', f);
  return () => q?.removeEventListener?.('change', f);
}
const useReducedMotion = () => useSyncExternalStore(subReduce, () => !!reduceQuery()?.matches, () => false);

/** Faza svjetlucanja (ms od početka) dok je `on`; miruje dok je kartica u pozadini ili uz smanjeno kretanje. */
function useSparkle(on: boolean): number {
  const paused = useContext(LiquidPause);
  const still = useReducedMotion();
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!on || paused || still) return;
    const t0 = Date.now();
    return onFrames(FAST, () => setT(Date.now() - t0));
  }, [on, paused, still]);
  return still ? -1 : t;
}

type Props = { shape: ShapeId; schoolTitle: string; studyLine: string; quizTitle: string; quizLine: string; quizWaiting: boolean };

/** Par oblika: Vinska akademija (otvara /skola) iznad Dnevnog kviza (otvara /kviz), po sredini, iste širine. */
export function StudyPair({ shape, schoolTitle, studyLine, quizTitle, quizLine, quizWaiting }: Props) {
  const p = PAIRS[shape];
  const { k } = useShapeK();
  return (
    <View style={{ alignSelf: 'center', height: PAIR_H * k + GAP, justifyContent: 'center', alignItems: 'center', gap: GAP }}>
      <ShapeButton at="akademija" sh={p.a} title={schoolTitle} line={studyLine} onPress={() => openPage('/skola')} />
      <ShapeButton at="kviz" sh={p.q} title={quizTitle} line={quizLine} lineMuted={!quizWaiting} waiting={quizWaiting} onPress={() => openPage('/kviz')} />
    </View>
  );
}

// sjaj oko obrisa (umjesto zamućenja: tri sve uža poteza)
const GLOW = [{ sw: 9, op: 0.18 }, { sw: 6, op: 0.3 }, { sw: 3.5, op: 0.5 }];
const PAD = 6;

function ShapeButton({ at, sh, title, line, lineMuted, waiting = false, onPress }: { at: string; sh: Shape; title: string; line: string; lineMuted?: boolean; waiting?: boolean; onPress: () => void }) {
  const gold = useGold();
  const pal = usePal();
  const plain = usePlain();
  const fills = useFills();
  const fonts = useFontsTick();
  const { k, K } = useShapeK();
  // pritisak se vidi i pri kratkom dodiru (barem 140 ms)
  const [pressed, setPressed] = useState(false);
  const [downAt, setDownAt] = useState(0);
  useEffect(() => {
    if (pressed || !downAt) return;
    const id = setTimeout(() => setDownAt(0), Math.max(0, 140 - (Date.now() - downAt)));
    return () => clearTimeout(id);
  }, [pressed, downAt]);
  const down = pressed || downAt > 0;
  const t = useSparkle(waiting);
  // disanje 3,2 s (0 → 0,42 → 0); uz smanjeno kretanje stalan blagi sjaj
  const glow = !waiting ? 0 : t < 0 ? 0.3 : 0.21 * (1 - Math.cos((2 * Math.PI * t) / 3200));
  const glint = waiting && t >= 0 ? -((t / 7000) % 1) * sh.len : null;
  const w1 = measure(title, `400 ${S1}px ${String(head.fontFamily)}`, S1, fonts, 0.5);
  const w2 = measure(line, `700 ${S2}px ${String(body(700).fontFamily)}`, S2, fonts, 0.6);
  // (mala rezerva: zaokruživanje širine slova u pregledniku)
  // (oblik je k puta veći, a slova K puta: dio oblika za tekst, preračunat u izvorne jedinice slova, je k / K puta veći)
  const f1 = fitSize(S1, w1, ((sh.fit[0] - 2) * k) / K);
  const f2 = fitSize(S2, w2, ((sh.fit[1] - 2) * k) / K);
  const half = Math.min(sh.tc[0], sh.w - sh.tc[0]);
  const fill = podloga(plain ? (down ? alfa(gold, 0.1) : 'rgba(20,10,16,0.004)') : down ? C.panel2 : C.panel, down ? mix(pal.fill, gold, 0.12) : pal.fill);
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        setPressed(true);
        setDownAt(Date.now());
      }}
      onPressOut={() => setPressed(false)}
      accessibilityRole="button"
      accessibilityLabel={title}
      {...mark(at, { dataSet: { ...(boxed(plain) as { dataSet: object }).dataSet, z: '1' } })}
      style={{ width: sh.w * k, height: sh.h * k, transform: [{ scale: down ? 0.965 : 1 }], ...TRANSITION }}
    >
      {glow > 0 ? (
        <Svg pointerEvents="none" width={(sh.w + 2 * PAD) * k} height={(sh.h + 2 * PAD) * k} viewBox={`${-PAD} ${-PAD} ${sh.w + 2 * PAD} ${sh.h + 2 * PAD}`} style={{ position: 'absolute', left: -PAD * k, top: -PAD * k }}>
          {GLOW.map((g) => <Path key={g.sw} d={sh.d} fill="none" stroke={gold} strokeWidth={g.sw} strokeLinejoin="round" opacity={g.op * glow} />)}
        </Svg>
      ) : null}
      <Svg pointerEvents="none" width={sh.w * k} height={sh.h * k} viewBox={`0 0 ${sh.w} ${sh.h}`}>
        <Path {...({ 'data-o': '1.5' } as object)} d={sh.d} fill={fill} stroke={gold} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
        <G>
          {sh.deco.map((x, i) => {
            const k = DECO[x.k];
            return k.fill ? <Path key={i} d={x.d} fill={gold} opacity={k.op} /> : <Path key={i} d={x.d} fill="none" stroke={gold} strokeWidth={k.sw} opacity={k.op} strokeLinecap="round" strokeLinejoin="round" />;
          })}
        </G>
        {glint !== null ? <Path d={sh.d} fill="none" stroke={mix(gold, '#FFFFFF', 0.55)} strokeWidth={2} strokeLinecap="round" opacity={0.85} strokeDasharray={[sh.len * 0.05, sh.len * 0.95]} strokeDashoffset={glint} /> : null}
      </Svg>
      <View pointerEvents="none" style={{ position: 'absolute', left: (sh.tc[0] - half) * k, width: 2 * half * k, top: sh.tc[1] * k - ((LH1 + LH2) * K + MT2 * k) / 2, alignItems: 'center' }}>
        <Text style={[head, { fontSize: f1, lineHeight: LH1, color: pal.text }, NOWRAP]}>{title}</Text>
        <Text style={[body(700), { fontSize: f2, lineHeight: LH2, marginTop: MT2 * k, color: fills.full && !lineMuted ? readable(gold, pal.fill) : tint(pal, lineMuted ? C.muted : C.gold) }, NOWRAP]}>{line}</Text>
      </View>
    </Pressable>
  );
}
const TRANSITION = (Platform.OS === 'web' ? { transitionProperty: 'transform', transitionDuration: '0.14s', transitionTimingFunction: 'ease' } : {}) as object;

/** Mala sličica para (oba obrisa jedan ispod drugoga) za izbor u postavkama. */
export function ShapeThumb({ shape, width, color }: { shape: ShapeId; width: number; color: string }) {
  const p = PAIRS[shape];
  const W = Math.max(p.a.w, p.q.w), H = p.a.h + 8 + p.q.h;
  const height = Math.round((width * (H + 4)) / (W + 4));
  return (
    <Svg width={width} height={height} viewBox={`-2 -2 ${W + 4} ${H + 4}`}>
      <Path d={p.a.d} transform={`translate(${(W - p.a.w) / 2} 0)`} fill="none" stroke={color} strokeWidth={(1.3 * (W + 4)) / width} strokeLinejoin="round" />
      <Path d={p.q.d} transform={`translate(${(W - p.q.w) / 2} ${p.a.h + 8})`} fill="none" stroke={color} strokeWidth={(1.3 * (W + 4)) / width} strokeLinejoin="round" />
    </Svg>
  );
}
