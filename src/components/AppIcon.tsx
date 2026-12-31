import React, { useEffect, useId, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { WineType } from '../data/form';

// Ikona aplikacije (vino s valom i sjajem, zlatni bâtonnage štap s vrtlogom) u boji odabranog vina: isti crtež kao
// datoteke u public/icons/<vrsta>/, ali živ – štap miješa (uvod pri otvaranju, `Splash.tsx`).

export const ICON_TYPES: WineType[] = ['crno', 'bijelo', 'rose', 'pjenusavo', 'desertno'];
const PAL: Record<WineType, [string, string, string]> = {
  crno: ['#5b0f22', '#8B2343', '#b0405c'],
  bijelo: ['#5e4511', '#8f6b1e', '#b8913a'],
  rose: ['#7a2234', '#a8434f', '#c96a70'],
  pjenusavo: ['#6b5418', '#9c7d2c', '#c4a552'],
  desertno: ['#5a2a08', '#8f4a12', '#c0782c']
};
const GOLD = '#F0C27B';
/** Četiri luka vrtloga, okrenuta za `turn` stupnjeva. */
const arcs = (turn: number) =>
  ([[31, 13, 200], [42, 18.5, 260], [53, 18.5, 320], [64, 13, 20]] as const)
    .map(([yc, rx, a0]) => {
      let d = '';
      for (let k = 0; k <= 40; k++) {
        const a = ((a0 + turn + (300 * k) / 40) * Math.PI) / 180;
        d += (k ? ' L' : 'M') + (50 + rx * Math.cos(a)).toFixed(2) + ' ' + (10 + yc + 3.8 * Math.sin(a)).toFixed(2);
      }
      return d;
    })
    .join(' ');
const wave = (y: number, amp: number, t: number, close = true) => {
  let d = `M0 ${y}`;
  for (let x = 0; x <= 100; x += 4) d += ` L${x} ${(y + Math.sin(x / 9 + t * 2.2) * amp + Math.sin(x / 5 - t * 3.1) * amp * 0.4).toFixed(2)}`;
  return close ? d + ' L100 100 L0 100Z' : d;
};
const BUBBLES: [number, number, number][] = [[18, 86, 1.4], [30, 74, 1.0], [70, 90, 1.6], [82, 70, 1.1], [62, 80, 0.9]];

// Izbor vlasnika (31. 12.): kretanje 2 iz prijedloga („Miješanje”), 60 % sporije nego na toj stranici (2,5 × 3 → 2,5 × 1,2);
// štap tako napravi krug za ~1,3 s.
const SPEED = 2.5 * 1.2;

// tko je u sustavu tražio manje kretanja, ikona mu stoji
const CALM = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Sve što se u ikoni miče, u trenutku `t`: vrh štapa opisuje položenu elipsu oko točke (50, 36) u kojoj štap ulazi u vrtlog,
 * a za svaki krug štapa vrtlog se jednom okrene.
 */
function pose(t: number) {
  const a = t * 1.6;
  const kx = 50 + 8.5 * Math.cos(a);
  const ky = 16.2 + 2.4 * Math.sin(a);
  const l = Math.hypot(kx - 50, ky - 36);
  return {
    // (redom kao u crtežu: vino, sjaj na površini, štap – završava malo ispod kugle –, vrtlog)
    paths: [
      wave(54, 2.5, t),
      wave(57, 1.2, t + 1, false),
      `M${(kx - (2 * (kx - 50)) / l).toFixed(2)} ${(ky - (2 * (ky - 36)) / l).toFixed(2)} L50 36`,
      arcs((a * 180) / Math.PI)
    ],
    knob: [kx.toFixed(2), ky.toFixed(2)],
    bubbles: BUBBLES.map(([, y], k) => {
      const ph = (t * 0.35 + k * 0.23) % 1;
      return [(y - ph * 30).toFixed(2), (0.7 * (1 - ph)).toFixed(3)];
    })
  };
}

/**
 * Ikona u boji vina `type`: vrh štapa kruži kao pri pravom bâtonnageu, vrtlog se okreće s njim, a površina vina teče. Na webu se
 * pokret upisuje izravno u crtež (ništa se ne slaže iznova), pa uvod zbog nje ne gubi sličice.
 */
export const StirringIcon = React.memo(function StirringIcon({ type, size, radius = 22 }: { type: WineType; size: number; radius?: number }) {
  const box = useRef<React.ComponentRef<typeof View>>(null);
  const [now, setNow] = useState(CALM ? 0.6 : 0);
  useEffect(() => {
    if (CALM) return;
    const el = Platform.OS === 'web' ? (box.current as unknown as HTMLElement | null) : null;
    const lines = el ? [...el.querySelectorAll('path')] : [];
    const dots = el ? [...el.querySelectorAll('circle')] : [];
    let raf = 0;
    let start = 0;
    const step = (ms: number) => {
      if (!start) start = ms;
      const t = ((ms - start) / 1000) * SPEED;
      if (el) {
        const q = pose(t);
        lines.forEach((x, i) => x.setAttribute('d', q.paths[i]));
        const knob = dots[dots.length - 1];
        knob?.setAttribute('cx', q.knob[0]);
        knob?.setAttribute('cy', q.knob[1]);
        dots.slice(0, -1).forEach((x, i) => {
          x.setAttribute('cy', q.bubbles[i][0]);
          x.setAttribute('stroke-opacity', q.bubbles[i][1]);
        });
      } else setNow(t);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [type]);
  const c = PAL[type] || PAL.crno;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gid = 'ai-' + type + uid;
  const cid = 'aic' + uid;
  const q = pose(now);
  return (
    <View ref={box}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={c[2]} />
            <Stop offset="0.6" stopColor={c[1]} />
            <Stop offset="1" stopColor={c[0]} />
          </LinearGradient>
          <ClipPath id={cid}>
            <Rect width={100} height={100} rx={radius} />
          </ClipPath>
        </Defs>
        {/* tanak rub: na tamnoj podlozi aplikacije vidi se cijeli oblik ikone */}
        <Rect width={100} height={100} rx={radius} fill="#140B14" />
        <G clipPath={`url(#${cid})`}>
          <Path d={q.paths[0]} fill={`url(#${gid})`} />
          <Path d={q.paths[1]} fill="none" stroke={GOLD} strokeOpacity={0.32} strokeWidth={3} />
          {type === 'pjenusavo'
            ? BUBBLES.map(([x, , r], k) => <Circle key={k} cx={x} cy={q.bubbles[k][0]} r={r} fill="none" stroke={GOLD} strokeOpacity={q.bubbles[k][1]} strokeWidth={0.8} />)
            : null}
          <Path d={q.paths[2]} stroke={GOLD} strokeWidth={3} strokeLinecap="round" />
          <Path d={q.paths[3]} fill="none" stroke={GOLD} strokeWidth={3} strokeLinecap="round" />
          <Circle cx={q.knob[0]} cy={q.knob[1]} r={3.2} fill={GOLD} />
        </G>
        <Rect x={0.75} y={0.75} width={98.5} height={98.5} rx={radius} fill="none" stroke="#5A4152" strokeWidth={1.5} />
      </Svg>
    </View>
  );
});

/**
 * Web: ikona kartice preglednika, ikona za dodavanje na početni zaslon i manifest prate odabir.
 * (Već dodana ikona na početnom zaslonu promijeni se tek kad se aplikacija ponovno doda.)
 */
export function useAppIconLinks(type: WineType) {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const swap = (sel: string, file: string) => {
      const el = document.querySelector(sel) as HTMLLinkElement | null;
      if (!el) return;
      const href = el.getAttribute('href') || '';
      const root = href.replace(/(icons\/.*|manifest[^/]*\.webmanifest)$/, '');
      el.setAttribute('href', root + file);
    };
    swap('link[rel="icon"]', `icons/${type}/favicon.png`);
    swap('link[rel="apple-touch-icon"]', `icons/${type}/apple-touch-icon.png`);
    swap('link[rel="manifest"]', `manifest-${type}.webmanifest`);
  }, [type]);
}
