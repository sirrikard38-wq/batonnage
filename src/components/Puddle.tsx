import React, { useContext, useLayoutEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LiquidPause } from './liquid';
import { surface, tint } from './WineLayer';

// Lokvica vina: nepravilan zaobljen oblik (započete analize na kartici Analiza) u boji tog vina – ista površina i obris kao
// slojevi vina u Traži i Podrumu. Obris se jako sporo giba kao tekućina, a cijela lokvica lagano pluta.

const WEB = Platform.OS === 'web';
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
    const e = c < 0 ? left : right;
    return [a, Math.sign(c) * Math.abs(c) ** e, Math.sign(s) * Math.abs(s) ** e] as const;
  });
});
const n1 = (v: number) => Math.round(v * 10) / 10;

/** Obris lokvice `k` u trenutku t (s), u okviru 0–100 × 0–100 – nikad ne izađe iz okvira. */
function outline(k: number, t: number): string {
  const pts = BASE[k].map(([a, x, y]) => {
    // dva velika vala koji se njišu tamo i natrag i jedan sitni koji polako putuje
    const w = 0.5 * Math.sin(2 * a + k * 1.3 + 1.1 * Math.sin((t * TAU) / 19 + k)) + 0.35 * Math.sin(3 * a + k * 2.1 + 0.9 * Math.sin((t * TAU) / 23 + k * 1.7)) + 0.15 * Math.sin(5 * a + k * 0.7 - (t * TAU) / 31);
    const q = 0.5 + 0.5 * w;
    return [50 + (50 - 3.4 * q) * x, 50 + (50 - 11 * q) * y];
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
 * bilo kojem trenutku gibanja (najmanja lokvica iz `outline`) – da tekst i križić nikad ne dotaknu obris.
 */
export function puddleInset(k: number, reach: number, side: 'left' | 'right' = 'left'): number {
  const p = side === 'left' ? leftRound(k) : rightRound(k);
  return 0.5 - 0.466 * (1 - Math.min(1, reach / 0.39) ** p) ** (1 / p);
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
        <Path d={START[k]} fill={f.fill} fillOpacity={f.o} stroke={surface(colour)} strokeWidth={1.8} vectorEffect="non-scaling-stroke" />
      </Svg>
    </View>
  );
});

/**
 * Lagano plutanje: svaki element svojim nasumičnim zatvorenim putem, najviše `dx` × `dy` px od svog mjesta i polako
 * (cijeli krug 24–38 s). Dok se dio ne gleda, stoji i poslije nastavi odakle je stao.
 */
export function Floating({ dx = 2.5, dy = 3, children }: { dx?: number; dy?: number; children: React.ReactNode }) {
  const box = useRef<React.ComponentRef<typeof View>>(null);
  const anim = useRef<Animation | null>(null);
  const paused = useContext(LiquidPause);
  useLayoutEffect(() => {
    const el = box.current as unknown as HTMLElement | null;
    if (!WEB || !el || typeof el.animate !== 'function' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const r = () => Math.random() * TAU;
    const [a, b, c, d] = [r(), r(), r(), r()];
    const way = Math.random() < 0.5 ? 1 : -1;
    const steps = 32;
    const frames = Array.from({ length: steps + 1 }, (_, i) => {
      const u = (way * i * TAU) / steps;
      const x = dx * (0.6 * Math.sin(u + a) + 0.4 * Math.sin(2 * u + b));
      const y = dy * (0.55 * Math.sin(2 * u + c) + 0.45 * Math.sin(3 * u + d));
      return { transform: `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)` };
    });
    const run = el.animate(frames, { duration: 24000 + Math.random() * 14000, iterations: Infinity });
    anim.current = run;
    return () => run.cancel();
  }, [dx, dy]);
  useLayoutEffect(() => {
    if (paused) anim.current?.pause();
    else anim.current?.play();
  }, [paused]);
  return <View ref={box}>{children}</View>;
}
