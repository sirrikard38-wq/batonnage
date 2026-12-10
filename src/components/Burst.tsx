import React, { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import Svg, { Circle, Ellipse, G } from 'react-native-svg';
import { WINE_COLOURS } from '../data/glasses';
import { mix } from '../theme';

// „Poseban trenutak”: kapljice vina prsnu iz dodirnutog mjesta po cijelom zaslonu i padnu preko ekrana.
// Crta se iznad cijele aplikacije, pa kapljice padaju i preko ekrana koji se upravo otvorio.

type P = { x: number; y: number; vx: number; vy: number; r: number; c: string; age: number; life: number };
const subs = new Set<(x: number, y: number, colour: string) => void>();

/** Pokreni prskanje kapljica iz točke (koordinate zaslona) u boji gumba (blage nijanse, ne šareno). */
export function burst(x: number, y: number, colour = WINE_COLOURS.zlatnozuta) {
  subs.forEach((f) => f(x, y, colour));
}

// jedna boja u nekoliko blagih nijansi (svjetlija / tamnija)
const shade = (c: string, r: number) => (r < 0.5 ? mix(c, '#FFFFFF', (0.5 - r) * 0.4) : mix(c, '#000000', (r - 0.5) * 0.3));

export function BurstLayer() {
  const { width: W, height: H } = useWindowDimensions();
  const [parts, setParts] = useState<P[]>([]);
  useEffect(() => {
    let list: P[] = [];
    let raf = 0;
    let last = 0;
    const step = (now: number) => {
      const dt = last ? Math.min(0.033, (now - last) / 1000) : 0.016;
      last = now;
      list = list
        .map((p) => (p.age < 0 ? { ...p, age: p.age + dt } : { ...p, vy: p.vy + 1500 * dt, vx: p.vx * (1 - 0.6 * dt), x: p.x + p.vx * dt, y: p.y + p.vy * dt, age: p.age + dt }))
        .filter((p) => p.age < p.life && p.y < H + 30);
      setParts(list);
      raf = list.length ? requestAnimationFrame(step) : 0;
      if (!list.length) last = 0;
    };
    const fire = (x: number, y: number, colour: string) => {
      const R = Math.random;
      // prasak iz dodirnutog mjesta: na sve strane, više prema gore
      const fromTouch: P[] = Array.from({ length: 30 }, () => {
        const a = -Math.PI / 2 + (R() - 0.5) * Math.PI * 1.9;
        const sp = 280 + R() * 760;
        return { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, r: 2.2 + R() * 4.2, c: shade(colour, R()), age: -R() * 0.08, life: 1.1 + R() * 0.7 };
      });
      // kiša s vrha zaslona – kapljice posvuda
      const rain: P[] = Array.from({ length: 20 }, () => ({ x: R() * W, y: -10 - R() * 60, vx: (R() - 0.5) * 60, vy: 120 + R() * 260, r: 1.8 + R() * 3.4, c: shade(colour, R()), age: -0.12 - R() * 0.5, life: 1.6 + R() * 0.6 }));
      list = list.concat(fromTouch, rain);
      if (!raf) raf = requestAnimationFrame(step);
    };
    subs.add(fire);
    return () => {
      subs.delete(fire);
      cancelAnimationFrame(raf);
    };
  }, [W, H]);
  if (!parts.length) return null;
  return (
    <Svg pointerEvents="none" width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
      {parts.map((p, i) => {
        if (p.age < 0) return null;
        const fade = Math.min(1, (p.life - p.age) / 0.35);
        const v = Math.hypot(p.vx, p.vy);
        const stretch = 1 + Math.min(1.3, v / 900); // brže kapljice se izdužuju u smjeru leta
        const ang = (Math.atan2(p.vy, p.vx) * 180) / Math.PI;
        return (
          <G key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${ang.toFixed(0)})`} opacity={fade}>
            <Ellipse rx={p.r * stretch} ry={p.r} fill={p.c} />
            <Circle cx={-p.r * 0.3} cy={-p.r * 0.35} r={p.r * 0.32} fill={mix(p.c, '#FFFFFF', 0.7)} opacity={0.7} />
          </G>
        );
      })}
    </Svg>
  );
}
