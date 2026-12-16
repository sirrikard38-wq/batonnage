import React, { memo, useEffect, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, Pressable, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { body, mix } from '../theme';
import { T } from './ui';

// Polegnuta vinova loza (kordonac): grozdovi rastu na mjestima odgovora, veličina prati udio recenzija.

const WOOD = '#7B5A3C';
const WOOD_HI = '#A67F57';
const LEAF = '#4E6B3D';
const LEAF_VEIN = '#7C9A62';

export type VineSlot = {
  id: string;
  label: string;
  n: number;
  pct: number;
  /** Istaknut grozd (medijan ili najčešći odgovor). */
  on: boolean;
  /** Vlastita boja grozda (npr. za stavku Boja). */
  colour?: string;
};

function lum(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Bobice grozda (pune veličine), vrh grozda je u (0, 0). */
const BERRIES: [number, number][] = (() => {
  const rows = [3, 4, 4, 3, 2, 1];
  const jit = [0.4, -0.5, 0.3, -0.2, 0.5, -0.3, 0.2, -0.4, 0.1, 0.4, -0.3, 0.3, -0.1, 0.2, 0, 0.3, -0.2];
  const out: [number, number][] = [];
  let k = 0;
  rows.forEach((c, ri) => {
    for (let j = 0; j < c; j++) {
      out.push([(j - (c - 1) / 2) * 5.2 + jit[k % jit.length], 5 + ri * 4.6 + jit[(k + 5) % jit.length] * 0.6]);
      k++;
    }
  });
  return out;
})();
const BUNCH_H = 5 + 5 * 4.6 + 3;
// Sjaj svih bobica kao jedan oblik: sjajevi se ne dodiruju ni međusobno ni s kasnijim bobicama
// (razmak ≥ 1 px), pa izgled ostaje isti, a grozd ima trostruko manje dijelova za crtanje.
const SHINE = BERRIES.map(([x, y]) => {
  const r = 0.85;
  return `M${(x - 0.9 - r).toFixed(2)} ${(y - 0.9).toFixed(2)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
}).join('');

const Bunch = memo(function Bunch({ colour }: { colour: string }) {
  const dark = lum(colour) < 0.3;
  const rim = dark ? mix(colour, '#FFFFFF', 0.42) : mix(colour, '#000000', 0.32);
  return (
    <G>
      <Path d="M0 -5 C1.4 -2.5 -1.2 -0.5 0 2.5" stroke={WOOD_HI} strokeWidth={1.3} fill="none" strokeLinecap="round" />
      {BERRIES.map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={2.9} fill={colour} stroke={rim} strokeWidth={0.7} />
      ))}
      <Path d={SHINE} fill="#FFFFFF" fillOpacity={dark ? 0.55 : 0.6} />
    </G>
  );
});

const LEAF_D = 'M0 0 C-3 -1.5 -7 -2 -8.5 -6 C-6.5 -6.2 -6.6 -8.4 -7.4 -10.4 C-4.6 -9.6 -3.4 -11.4 -2.2 -13.6 C-1 -11.6 1 -11.6 2.2 -13.6 C3.4 -11.4 4.6 -9.6 7.4 -10.4 C6.6 -8.4 6.5 -6.2 8.5 -6 C7 -2 3 -1.5 0 0 Z';

const Leaf = memo(function Leaf({ x, y, rot, s = 1 }: { x: number; y: number; rot: number; s?: number }) {
  return (
    <G transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot}) scale(${s})`}>
      <Path d={LEAF_D} fill={LEAF} fillOpacity={0.92} />
      <Path d="M0 0 L0 -10 M0 -5 L-5 -8 M0 -5 L5 -8" stroke={LEAF_VEIN} strokeWidth={0.6} fill="none" />
    </G>
  );
});

/** Je li element (barem dijelom) na zaslonu; gdje se to ne može saznati, računa se da jest. */
function onScreen(el: unknown): boolean {
  const node = el as { getBoundingClientRect?: () => { top: number; bottom: number; left: number; right: number } } | null;
  if (!node?.getBoundingClientRect || typeof window === 'undefined') return true;
  const r = node.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
}

/**
 * Veličine grozdova rastu/padaju glatko kad se odgovori promijene.
 * Raste samo loza koja se vidi: ona ispod ruba zaslona ili na susjednoj stranici kategorija odmah je pune
 * veličine – ne troši se crtanje na nešto što nitko ne gleda.
 */
function useGrow(targets: number[], host: React.RefObject<unknown>): number[] {
  const key = targets.map((x) => x.toFixed(3)).join(',');
  const [shown, setShown] = useState<number[]>(() => targets.map(() => 0));
  const shownRef = useRef(shown);
  useEffect(() => {
    shownRef.current = shown;
  });
  useEffect(() => {
    const goal = key ? key.split(',').map(Number) : [];
    const from = goal.map((_, i) => shownRef.current[i] ?? 0);
    if (shownRef.current.length === goal.length && from.every((f, i) => Math.abs(f - goal[i]) < 0.0005)) return;
    let raf = 0;
    if (!onScreen(host.current)) {
      raf = requestAnimationFrame(() => setShown(goal));
      return () => cancelAnimationFrame(raf);
    }
    let start = 0;
    let last = 0;
    const step = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / 650);
      if (t === 1 || now - last > 32) {
        last = now;
        const e = 1 - Math.pow(1 - t, 3);
        setShown(goal.map((g, i) => from[i] + (g - from[i]) * e));
      }
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [key, host]);
  return shown;
}

// više mjesta: grozdovi slobodno vise, postoci su ispod njih (ne preko)
const Y0 = 18;
const H = 76;

/** Loza s grozdovima ispod stavke na stranici vina. Dodir (ili prelazak mišem) na grozd pokaže što je. */
export const Vine = memo(function Vine({ slots, colour, sel, selText, muted, total, unit, width }: { slots: VineSlot[]; colour: string; sel: string; selText: string; muted: string; total: number; unit: (n: number) => string; /** poznata širina (bez mjerenja nakon slaganja) */ width?: number }) {
  const [measured, setW] = useState(0);
  const w = width ?? measured;
  const host = useRef<React.ComponentRef<typeof View>>(null);
  // dodir na grozd: natpis se glatko pojavi na 3 s pa nestane (u već rezerviranom prostoru – ništa se ne pomiče)
  const [label, setLabel] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [fade] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const hide = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    Animated.timing(fade, { toValue: 0, duration: 450, useNativeDriver: false }).start(({ finished }) => {
      if (finished) setLabel(null);
    });
  };
  const show = (i: number, auto: boolean) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = auto ? setTimeout(hide, 3000) : null;
    setLabel(i);
    Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: false }).start();
  };
  const max = Math.max(1, ...slots.map((s) => s.n));
  const sizes = useGrow(slots.map((s) => (s.n > 0 ? 0.36 + 0.64 * (s.n / max) : 0)), host);
  const onLayout = (e: LayoutChangeEvent) => setW(Math.round(e.nativeEvent.layout.width));
  const x0 = 30;
  const x1 = Math.max(x0 + 10, w - 12);
  const step = slots.length ? (x1 - x0) / slots.length : 0;
  const yAt = (x: number) => Y0 + 1.6 * Math.sin((x / 86) * Math.PI * 2);
  const xs = slots.map((_, i) => x0 + step * (i + 0.5));
  let cane = '';
  for (let x = 6; x <= w - 4; x += 6) cane += (cane ? ' L' : 'M') + x.toFixed(1) + ' ' + yAt(x).toFixed(2);
  const end = w - 4;
  const shownIdx = hover ?? label;
  const shownSlot = label !== null ? slots[label] : null;
  return (
    <View ref={host} style={{ width: '100%', alignItems: 'center', zIndex: 1 }}>
      <View onLayout={width === undefined ? onLayout : undefined} style={{ width: '100%', height: H }}>
        {w > 0 ? (
          <Svg width={w} height={H} pointerEvents="none">
            {/* trs (deblo) i polegnuta loza */}
            <Path d={`M8 ${H - 2} C6 ${H - 14} 11 ${H - 24} 7 ${Y0 + 12} C5 ${Y0 + 6} 6 ${Y0 + 1} 10 ${yAt(10).toFixed(1)}`} stroke={WOOD} strokeWidth={4.2} fill="none" strokeLinecap="round" />
            <Path d={cane} stroke={WOOD} strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <Path d={cane} stroke={WOOD_HI} strokeWidth={0.8} fill="none" strokeOpacity={0.7} transform="translate(0 -0.9)" />
            <Path d={`M${end} ${yAt(end).toFixed(1)} c3 -1 5 -4 3 -6.5 c-2 -2.2 -4.4 0 -2.4 2`} stroke={WOOD_HI} strokeWidth={1} fill="none" strokeLinecap="round" />
            <Leaf x={18} y={yAt(18) - 1} rot={-28} s={0.95} />
            {xs.slice(0, -1).map((x, i) => (i % 2 === 0 ? <Leaf key={'l' + i} x={x + step / 2} y={yAt(x + step / 2) - 1} rot={i % 4 === 0 ? 22 : -18} s={0.8} /> : null))}
            {slots.map((s, i) => {
              const x = xs[i];
              const y = yAt(x);
              const sz = sizes[i] ?? 0;
              const lit = s.on || shownIdx === i;
              return (
                <G key={s.id}>
                  {lit && sz > 0 ? <Circle cx={x} cy={y + 4 + (BUNCH_H * sz) / 2} r={(BUNCH_H * sz) / 2 + 5} fill={sel} fillOpacity={shownIdx === i ? 0.26 : 0.16} /> : null}
                  <Circle cx={x} cy={y} r={2.3} fill={lit ? sel : WOOD_HI} />
                  {sz > 0.01 ? (
                    <G transform={`translate(${x.toFixed(1)} ${(y + 3).toFixed(1)}) scale(${sz.toFixed(3)})`} opacity={lit ? undefined : 0.82}>
                      <Bunch colour={s.colour || colour} />
                    </G>
                  ) : null}
                  {s.n > 0 ? (
                    <SvgText x={x} y={H - 3} fill={lit ? selText : muted} fontSize={10} fontFamily={body(700).fontFamily as string} fontWeight={lit ? '700' : '500'} textAnchor="middle">
                      {s.pct + ' %'}
                    </SvgText>
                  ) : null}
                </G>
              );
            })}
          </Svg>
        ) : null}
        {w > 0
          ? slots.map((s, i) => (
              <Pressable
                key={s.id}
                onPress={() => show(i, true)}
                onHoverIn={() => {
                  setHover(i);
                  show(i, false);
                }}
                onHoverOut={() => {
                  setHover(null);
                  if (!timer.current) hide();
                }}
                accessibilityRole="button"
                accessibilityLabel={`${s.label}: ${s.n}, ${s.pct} %`}
                style={{ position: 'absolute', left: xs[i] - step / 2, width: step, top: 0, height: H }}
              />
            ))
          : null}
      </View>
      {/* stalni prostor za natpis grozda: natpis se pojavi u njemu, a ništa ispod (npr. otvorena statistika) ga ne prekriva */}
      <View style={{ width: '100%', height: 26 }}>
      {shownSlot ? (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 4, left: 0, right: 0, opacity: fade }}>
          <T size={12} color={selText} w={600} center>
          {shownSlot.label} · {shownSlot.n} {unit(shownSlot.n)}{total ? ` · ${Math.round((shownSlot.n / total) * 100)} %` : ''}
        </T>
        </Animated.View>
      ) : null}
      </View>
    </View>
  );
});

/** Tanka loza s bobicama za raspodjelu u otvorenoj stavci (umjesto crte). */
export function GrapeBar({ pct, colour, on, sel }: { pct: number; colour: string; on: boolean; sel: string }) {
  const [w, setW] = useState(0);
  const n = Math.floor(Math.max(0, w - 6) / 7);
  const k = Math.round((n * Math.max(0, Math.min(100, pct))) / 100);
  const dark = lum(colour) < 0.3;
  const rim = dark ? mix(colour, '#FFFFFF', 0.42) : mix(colour, '#000000', 0.32);
  return (
    <View onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))} style={{ flex: 1, height: 14 }}>
      {w > 0 ? (
        <Svg width={w} height={14}>
          <Path d={`M1 4 L${w - 1} 4`} stroke={on ? WOOD_HI : WOOD} strokeWidth={1.6} strokeLinecap="round" />
          {Array.from({ length: k }).map((_, i) => (
            <Circle key={i} cx={5 + i * 7} cy={i % 2 ? 9.2 : 8.4} r={3} fill={colour} stroke={on ? sel : rim} strokeWidth={on ? 0.8 : 0.6} opacity={on ? 1 : 0.6} />
          ))}
        </Svg>
      ) : null}
    </View>
  );
}
