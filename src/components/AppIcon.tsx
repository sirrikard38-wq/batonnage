import { useEffect, useId, useState } from 'react';
import { Platform } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { WineType } from '../data/form';

// Ikona aplikacije (vino s valom i sjajem, zlatni bâtonnage štap s vrtlogom) u boji odabranog vina.
// Isti crtež kao datoteke u public/icons/<vrsta>/ – ovdje može biti i animiran (pregled u Postavkama).

export const ICON_TYPES: WineType[] = ['crno', 'bijelo', 'rose', 'pjenusavo', 'desertno'];
const PAL: Record<WineType, [string, string, string]> = {
  crno: ['#5b0f22', '#8B2343', '#b0405c'],
  bijelo: ['#5e4511', '#8f6b1e', '#b8913a'],
  rose: ['#7a2234', '#a8434f', '#c96a70'],
  pjenusavo: ['#6b5418', '#9c7d2c', '#c4a552'],
  desertno: ['#5a2a08', '#8f4a12', '#c0782c']
};
const GOLD = '#F0C27B';
const ARCS = ([[31, 13, 200], [42, 18.5, 260], [53, 18.5, 320], [64, 13, 20]] as const)
  .map(([yc, rx, a0]) => {
    let d = '';
    for (let k = 0; k <= 40; k++) {
      const a = ((a0 + (300 * k) / 40) * Math.PI) / 180;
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

// brzina animacije ikone (štap i val) – 2,5 × brže od laganog njihanja gumba
const SPEED = 2.5;

/** Glatki sat (≈60 sličica u sekundi) samo dok je animacija uključena. */
function useFastClock(on: boolean): number {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!on) return;
    let raf = 0;
    const step = (now: number) => {
      setT((now / 1000) * SPEED);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [on]);
  return t;
}

/** Ikona u zadanoj boji vina; `animate` = val i štap se polako miču (inače zamrznuti trenutak kao na početnom zaslonu). */
export function AppIconArt({ type, size, animate, radius = 22 }: { type: WineType; size: number; animate?: boolean; radius?: number }) {
  const clock = useFastClock(!!animate);
  const t = animate ? clock : 0.6;
  const c = PAL[type];
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gid = 'ai-' + type + uid;
  const cid = 'aic' + uid;
  // štap se njiše oko točke ispod površine; u animaciji s većim zamahom
  const r = Math.sin(t * 1.6) * (animate ? 10 : 6);
  return (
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
      <Path d={wave(54, 2, t)} fill={`url(#${gid})`} />
      <Path d={wave(57, 1.2, t + 1, false)} fill="none" stroke={GOLD} strokeOpacity={0.32} strokeWidth={3} />
      {type === 'pjenusavo'
        ? BUBBLES.map(([x, y, br], k) => {
            const ph = animate ? (t * 0.35 + k * 0.23) % 1 : 0;
            return <Circle key={k} cx={x} cy={y - ph * 30} r={br} fill="none" stroke={GOLD} strokeOpacity={0.7 * (1 - ph)} strokeWidth={0.8} />;
          })
        : null}
      <G transform={`rotate(${r.toFixed(1)} 50 36)`}>
        <Path d="M50 17 V36" stroke={GOLD} strokeWidth={3} strokeLinecap="round" />
        <Circle cx={50} cy={15} r={3.2} fill={GOLD} />
      </G>
      <Path d={ARCS} fill="none" stroke={GOLD} strokeWidth={3} strokeLinecap="round" />
      </G>
      <Rect x={0.75} y={0.75} width={98.5} height={98.5} rx={radius} fill="none" stroke="#5A4152" strokeWidth={1.5} />
    </Svg>
  );
}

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
