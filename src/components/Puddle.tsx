import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { ST } from '../studio';
import { surface, tint } from './WineLayer';

// Lokvica vina: nepravilan zaobljen oblik (započete analize na kartici Analiza) u boji tog vina – ista površina i obris kao
// slojevi vina u Traži i Podrumu. Obris se jako sporo giba kao tekućina, a cijela lokvica lagano pluta.

/** Koliko različitih lokvica postoji (oblik pripada analizi, ne mjestu u popisu). */
const SHAPES = 12;
const N = 30;
const TAU = Math.PI * 2;
// osnovni oblik: oblutak, lijevo i desno različito zaobljen
const leftRound = (k: number) => 2.6 + 0.45 * Math.sin(k * 1.9 + 1);
const rightRound = (k: number) => 2.6 + 0.45 * Math.sin(k * 2.7 + 1);
const BASE = Array.from({ length: SHAPES }, (_, k) => {
  const left = 2 / leftRound(k);
  const right = 2 / rightRound(k);
  return Array.from({ length: N }, (_, i) => {
    const a = (i / N) * TAU;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return [a, c, s, c < 0 ? left : right] as const;
  });
});
const n1 = (v: number) => Math.round(v * 10) / 10;

/**
 * Točka obrisa pod kutom `a` (c, s = njegov kosinus i sinus), kad ju val uvuče `q` (0–1).
 * Samo za primjer (na zadanom je sve točno kao u aplikaciji): „Zaobljenost” ide od uglatog do ovalnog, a „Nepravilnost” neke
 * kutove izvuče i uglate oblike malo nakrivi.
 */
function point(k: number, a: number, c: number, s: number, e0: number, q: number): [number, number] {
  const box = 1 - 0.7 * (1 - ST.z1);
  const oval = ST.z2 / 26;
  const tilt = ST.n * (1 - ST.z1);
  const calm = 1 - 0.5 * oval;
  const pull = Math.max(0, Math.min(1, 0.45 + 0.45 * Math.sin(a + k * 2.4) + 0.35 * Math.sin(2 * a + k * 1.1)));
  const e = (e0 * box + Math.max(0, 0.88 - e0) * oval) * (1 - 0.72 * ST.n * pull);
  const x = Math.sign(c) * Math.abs(c) ** e;
  const y = Math.sign(s) * Math.abs(s) ** e;
  return [50 + (50 - 2.6 * tilt - 3.4 * calm * q) * x + 2.6 * tilt * Math.sin(k * 1.7 + 1) * y, 50 + (50 - 5 * tilt - 11 * calm * q) * y + 5 * tilt * Math.sin(k * 2.3 + 2) * x];
}

/** Obris lokvice `k` u trenutku t (s), u okviru 0–100 × 0–100 – nikad ne izađe iz okvira. */
function outline(k: number, t: number): string {
  const pts = BASE[k].map(([a, c, s, e0]) => {
    // dva velika vala koji se njišu tamo i natrag i jedan sitni koji polako putuje
    const w = 0.5 * Math.sin(2 * a + k * 1.3 + 1.1 * Math.sin((t * TAU) / 19 + k)) + 0.35 * Math.sin(3 * a + k * 2.1 + 0.9 * Math.sin((t * TAU) / 23 + k * 1.7)) + 0.15 * Math.sin(5 * a + k * 0.7 - (t * TAU) / 31);
    return point(k, a, c, s, e0, 0.5 + 0.5 * w);
  });
  const mid = (i: number) => {
    const p = pts[i % N];
    const q = pts[(i + 1) % N];
    return `${n1((p[0] + q[0]) / 2)} ${n1((p[1] + q[1]) / 2)}`;
  };
  let d = `M${mid(0)}`;
  for (let i = 1; i <= N; i++) d += `Q${n1(pts[i % N][0])} ${n1(pts[i % N][1])} ${mid(i)}`;
  return d + 'Z';
}
const START = Array.from({ length: SHAPES }, (_, k) => outline(k, 0));

/**
 * Koliko je lijevi (ili desni) rub lokvice `k` najviše uvučen (dio širine) na visini do `reach` od sredine (dio visine), u
 * bilo kojem trenutku gibanja (najmanja lokvica iz `outline`) – da tekst i kanta nikad ne dotaknu obris.
 */
export function puddleInset(k: number, reach: number, side: 'left' | 'right' = 'left'): number {
  // (samo za primjer: oblik se može namjestiti, pa se rub traži po točkama najmanje lokvice)
  const left = side === 'left';
  const e0 = 2 / (left ? leftRound(k) : rightRound(k));
  let most = 0;
  for (let i = 0; i <= 80; i++) {
    const a = (left ? Math.PI / 2 : -Math.PI / 2) + (i / 80) * Math.PI;
    const [x, y] = point(k, a, Math.cos(a), Math.sin(a), e0, 1);
    if (Math.abs(y - 50) <= reach * 100 + 1) most = Math.max(most, left ? x : 100 - x);
  }
  return most / 100;
}

/** Lokvica za `useSlowWater`: upiši oblik ovog trenutka. */
export function paintPuddle(h: HTMLElement, t: number) {
  h.querySelector('path')?.setAttribute('d', outline(Number(h.dataset.wave), t));
}

/** Oblik lokvice: stalan za istu analizu. */
export function puddleOf(id: string): number {
  let h = 11;
  for (let i = 0; i < id.length; i++) h = (h * 33 + id.charCodeAt(i)) >>> 0;
  return h % SHAPES;
}

/** Lokvica preko cijelog roditelja: u prozirnoj temi dašak boje vina, u punoj neprozirna; obris je površina vina. */
export const Puddle = React.memo(function Puddle({ k, colour, plain }: { k: number; colour: string; plain: boolean }) {
  const f = tint(colour, plain);
  return (
    <View pointerEvents="none" {...({ dataSet: { wave: k } } as object)} style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden style={{ overflow: 'visible' }}>
        <Path d={START[k]} fill={f.fill} fillOpacity={f.o} stroke={surface(colour)} strokeWidth={1.8} {...({ 'data-o': '1.8' } as object)} vectorEffect="non-scaling-stroke" />
      </Svg>
    </View>
  );
});

/**
 * Lagano plutanje: svaki element svojim nasumičnim zatvorenim putem, najviše `dx` × `dy` px od svog mjesta i polako
 * (cijeli krug 24–38 s). Dok se dio ne gleda, stoji i poslije nastavi odakle je stao.
 */
export function Floating({ children }: { children: React.ReactNode }) {
  return <View {...({ dataSet: { p: '1', z: '1' } } as object)}>{children}</View>;
}
