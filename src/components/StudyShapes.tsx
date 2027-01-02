// Vinska akademija i Dnevni kviz u Podrumu: akademija je simbol sa sekundama učenja (AcademyMark.tsx), a kviz gumb u jednom od
// pet oblika (prijedlog „Akademija i kviz”: donji oblici parova 1, 4, 5, 7 i 10).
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
import { body, C, head, MAX_W, mix, readable } from '../theme';
import { AcademyMark } from './AcademyMark';
import { FAST, onFrames } from './frameClock';
import { LiquidPause } from './liquid';
import { boxed, useFontsTick, useFills, useGold, usePal, usePlain, tint } from './ui';
import { usePress } from './usePress';

type Deco = { d: string; k: 'l' | 's' | 'ff' };
type Shape = { w: number; h: number; d: string; deco: Deco[]; tc: [number, number]; fit: [number, number]; len: number };

// ——— pomagala za crtanje (kao u prijedlogu) ———
type Pt = [number, number];
const F = (n: number) => String(Math.round(n * 100) / 100);
const P = (p: Pt) => F(p[0]) + ' ' + F(p[1]);
const poly = (pts: Pt[]) => 'M' + pts.map(P).join('L') + 'Z';
// superelipsa |x/a|^n + |y/b|^n = 1
const superPt = (cx: number, cy: number, a: number, b: number, n: number, t: number): Pt => {
  const c = Math.cos(t), s = Math.sin(t);
  return [cx + a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), cy + b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)];
};
const superIn = (cx: number, cy: number, a: number, b: number, n: number, p: Pt) => Math.pow(Math.abs((p[0] - cx) / a), n) + Math.pow(Math.abs((p[1] - cy) / b), n);

// 1 · ogrlica s grla boce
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

// 4 · hrastov list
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

// 5 · vrpca s urezanim krajevima
function ribbon(): Shape {
  const d = 'M30 5Q116 -1 202 5V14H230L220 35L230 56H202V51.5Q116 45.5 30 51.5V56H2L12 35L2 14H30Z';
  return { w: 232, h: 58, d, deco: [{ d: 'M202 51.5L207 56H202ZM30 51.5L25 56H30Z', k: 'ff' }, { d: 'M202 14V51.5L207 56M30 14V51.5L25 56', k: 'l' }], tc: [116, 27.1], fit: [151, 164], len: 576.32 };
}

// 7 · boca zapečaćena voskom
function bottle(): Shape {
  const d = 'M5 2H182C192 2 195 16 204 16H218V14H226V36H223.4L223.4 39.5A1.6 1.6 0 0 1 220.2 39.5L220.2 36H218V34H215.6L215.6 37.6A1.5 1.5 0 0 1 212.6 37.6L212.6 34H209.4L209.4 35.8A1.3 1.3 0 0 1 206.8 35.8L206.8 34H204C195 34 192 48 182 48H5Q2 48 2 45V5Q2 2 5 2Z';
  return { w: 228, h: 50, d, deco: [{ d: 'M44 2V48', k: 'l' }, { d: 'M176 2V48', k: 'l' }, { d: 'M218 16V34', k: 'l' }, { d: 'M196.5 8.5Q199.5 13 198 18.5Q196.6 24 199.2 28.5Q201 33 198 40', k: 'l' }, { d: 'M206 19.5H215', k: 'l' }], tc: [110, 26.5], fit: [124, 124], len: 550.48 };
}

// 10 · medalja na vrpci s lovorom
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

/** Oblik gumba za Dnevni kviz. */
const QUIZ: Record<ShapeId, Shape> = { label: collar(), oak: oakLeaf(), scroll: ribbon(), wax: bottle(), tablet: medal() };
const GAP = 18;
/** Stalna visina mjesta za kviz (najviši oblik): promjena oblika ne pomiče ništa ispod. */
const QUIZ_H = Math.max(...Object.values(QUIZ).map((q) => q.h));
const QUIZ_W = Math.max(...Object.values(QUIZ).map((q) => q.w));
/** Oblici rastu sa slovima (postavka „Veličina slova”), ali nikad preko širine stranice (20 px razmaka sa svake strane). */
function useShapeK(): { k: number; K: number } {
  const K = useK();
  const avail = Math.min(useWindowDimensions().width, MAX_W) - 40;
  return { k: Math.max(1, Math.min(K, avail / QUIZ_W)), K };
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
  meter.font = font;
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

type Props = { shape: ShapeId; schoolTitle: string; quizTitle: string; quizLine: string; quizWaiting: boolean };

/** Simbol Vinske akademije (otvara /skola) iznad Dnevnog kviza (otvara /kviz), po sredini. */
export function StudyPair({ shape, schoolTitle, quizTitle, quizLine, quizWaiting }: Props) {
  const { k } = useShapeK();
  return (
    <View style={{ alignSelf: 'center', alignItems: 'center', gap: GAP }}>
      <AcademyMark title={schoolTitle} />
      <View style={{ height: QUIZ_H * k, justifyContent: 'center' }}>
        <QuizButton sh={QUIZ[shape]} title={quizTitle} line={quizLine} waiting={quizWaiting} />
      </View>
    </View>
  );
}

// sjaj oko obrisa (umjesto zamućenja: tri sve uža poteza)
const GLOW = [{ sw: 9, op: 0.18 }, { sw: 6, op: 0.3 }, { sw: 3.5, op: 0.5 }];
const PAD = 6;

function QuizButton({ sh, title, line, waiting }: { sh: Shape; title: string; line: string; waiting: boolean }) {
  const gold = useGold();
  const pal = usePal();
  const plain = usePlain();
  const fills = useFills();
  const fonts = useFontsTick();
  const { k, K } = useShapeK();
  const { down, ...press } = usePress();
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
  const fill = fills.full ? (down ? mix(pal.fill, gold, 0.12) : pal.fill) : plain ? (down ? gold + '1A' : 'rgba(20,10,16,0.004)') : down ? C.panel2 : C.panel;
  return (
    <Pressable
      {...press}
      onPress={() => openPage('/kviz')}
      accessibilityRole="button"
      accessibilityLabel={title}
      {...mark('kviz', boxed(plain))}
      style={{ width: sh.w * k, height: sh.h * k, transform: [{ scale: down ? 0.965 : 1 }], ...TRANSITION }}
    >
      {glow > 0 ? (
        <Svg pointerEvents="none" width={(sh.w + 2 * PAD) * k} height={(sh.h + 2 * PAD) * k} viewBox={`${-PAD} ${-PAD} ${sh.w + 2 * PAD} ${sh.h + 2 * PAD}`} style={{ position: 'absolute', left: -PAD * k, top: -PAD * k }}>
          {GLOW.map((g) => <Path key={g.sw} d={sh.d} fill="none" stroke={gold} strokeWidth={g.sw} strokeLinejoin="round" opacity={g.op * glow} />)}
        </Svg>
      ) : null}
      <Svg pointerEvents="none" width={sh.w * k} height={sh.h * k} viewBox={`0 0 ${sh.w} ${sh.h}`}>
        <Path d={sh.d} fill={fill} stroke={gold} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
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
        <Text style={[body(700), { fontSize: f2, lineHeight: LH2, marginTop: MT2 * k, color: fills.full && waiting ? readable(gold, pal.fill) : tint(pal, waiting ? C.gold : C.muted) }, NOWRAP]}>{line}</Text>
      </View>
    </Pressable>
  );
}
const TRANSITION = (Platform.OS === 'web' ? { transitionProperty: 'transform', transitionDuration: '0.14s', transitionTimingFunction: 'ease' } : {}) as object;

/** Mala sličica oblika (samo obris) za izbor u postavkama. */
export function ShapeThumb({ shape, width, color }: { shape: ShapeId; width: number; color: string }) {
  const { w, h, d } = QUIZ[shape];
  return (
    <Svg width={width} height={Math.round((width * (h + 4)) / (QUIZ_W + 4))} viewBox={`${(w - QUIZ_W) / 2 - 2} -2 ${QUIZ_W + 4} ${h + 4}`}>
      <Path d={d} fill="none" stroke={color} strokeWidth={(1.3 * (QUIZ_W + 4)) / width} strokeLinejoin="round" />
    </Svg>
  );
}
