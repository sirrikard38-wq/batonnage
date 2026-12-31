import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Stop, Text as SvgText, TSpan } from 'react-native-svg';
import { WINE_COLOURS } from '../data/glasses';
import { useApp } from '../store';
import { C, HEAD_FAMILY, mix } from '../theme';
import { StirringIcon } from './AppIcon';

// Uvod pri otvaranju: staklena slova BÂTONNAGE glatko se pojave, napune se vinom nasumične boje
// (do ~80 %, ~2 s, valovita površina), ostanu puna ~1 s, pa se uvod glatko povuče u aplikaciju. Iznad slova je ikona
// aplikacije, ista kao na početnom zaslonu, u kojoj štap cijelo vrijeme miješa vino (vlasnik, 31. 12.).

const WORD = 'BÂTONNAGE';
const T_LETTERS = 900; // pojava slova
const T_FILL0 = 650; // punjenje kreće malo prije nego se pojave sva slova
const T_FILL = 2000; // trajanje punjenja
const T_HOLD = 1000; // puna slova miruju
const T_EXIT = 600; // glatki prijelaz u aplikaciju
const T_END = T_FILL0 + T_FILL + T_HOLD + T_EXIT;

// boja vina: svaki put druga – bijela, rosé, crna, pjenušac ili desertno (pjenušac ima mjehuriće)
const KINDS: { colours: string[]; bubbles: boolean }[] = [
  { colours: [WINE_COLOURS.zelenkastozuta, WINE_COLOURS.slamnatozuta, WINE_COLOURS.zlatnozuta], bubbles: false },
  { colours: [WINE_COLOURS.svijetloruzicasta, WINE_COLOURS.losos, WINE_COLOURS.kozica_luka], bubbles: false },
  { colours: [WINE_COLOURS.tresnja, WINE_COLOURS.ljubicasta, WINE_COLOURS.rubin, WINE_COLOURS.granat, WINE_COLOURS.cigla, WINE_COLOURS.narancastocrvena], bubbles: false },
  { colours: [WINE_COLOURS.slamnatozuta, WINE_COLOURS.zlatnozuta, WINE_COLOURS.svijetloruzicasta], bubbles: true },
  { colours: [WINE_COLOURS.zlatnozuta, WINE_COLOURS.jantarnozuta], bubbles: false }
];
// izbor jednom po pokretanju aplikacije
const KIND = KINDS[Math.floor(Math.random() * KINDS.length)];
const WINE = KIND.colours[Math.floor(Math.random() * KIND.colours.length)];
const BUBBLES = Array.from({ length: 22 }, () => ({ x: Math.random(), d: Math.random(), r: 0.8 + Math.random() * 1.4, v: 0.25 + Math.random() * 0.5 }));

const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const clamp = (x: number) => Math.max(0, Math.min(1, x));

export function Splash({ onDone, gate }: { onDone: () => void; /** Uvod kreće tek kad ovo završi; true = aplikacija se osvježava, uvod se ne pokreće. */ gate?: Promise<boolean> }) {
  const { width, height } = useWindowDimensions();
  const [ms, setMs] = useState(0);
  const [ready, setReady] = useState(Platform.OS !== 'web');
  const skipAt = useRef<number | null>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  // web: pričekaj font naslova (najviše ~1,2 s), da slova odmah imaju pravi oblik
  useEffect(() => {
    if (ready) return;
    let alive = true;
    const go = () => alive && setReady(true);
    const fonts = (typeof document !== 'undefined' ? (document as unknown as { fonts?: { load: (f: string) => Promise<unknown> } }).fonts : undefined);
    // čeka se font naslova i provjera nove verzije (ako se aplikacija osvježava, uvod ne kreće – zaslon ostaje taman)
    const fontP = fonts ? fonts.load(`60px ${HEAD_FAMILY.split(',')[0]}`).then(() => undefined, () => undefined) : Promise.resolve();
    const gateP = gate ? gate.catch(() => false) : Promise.resolve(false);
    let reloading = false;
    gateP.then((r) => { reloading = r; });
    const to = setTimeout(() => { if (!reloading) go(); }, 1500);
    Promise.all([fontP, gateP]).then(([, r]) => { if (!r) go(); });
    return () => {
      alive = false;
      clearTimeout(to);
    };
  }, [ready, gate]);

  useEffect(() => {
    if (!ready) return;
    let raf = 0;
    let start = 0;
    const step = (now: number) => {
      if (!start) start = now;
      let e = now - start;
      // dodir preskače: odmah na izlaz
      if (skipAt.current !== null) e = Math.max(e, T_END - T_EXIT + (now - skipAt.current));
      setMs(e);
      if (e >= T_END) done.current();
      else raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [ready]);

  const iconType = useApp((s) => s.appIcon);
  const W = width;
  const fs = Math.min(76, (W * 0.86) / (WORD.length * 0.66));
  const base = height * 0.5 + fs * 0.34; // osnovna crta slova
  const capH = fs * 0.7;
  const t = ms / 1000;
  // ikona iznad slova (i kvačice na Â): na niskom zaslonu (položen mobitel) toliko manja da stane cijela
  const icon = Math.round(Math.min(fs * 1.7, base - fs * 1.52 - 10));
  const iconK = ease(clamp(ms / 320));

  // razina vina: 0 → 80 % visine slova
  const fillK = ease(clamp((ms - T_FILL0) / T_FILL)) * 0.8;
  const level = base + 3 - fillK * (capH + 3);
  // površina: jače se njiše dok se puni, pa se smiri (ali uvijek malo „živi”)
  const settle = clamp((ms - T_FILL0 - T_FILL) / 900);
  const amp = fillK > 0 ? (2.6 - 1.6 * settle) * (fs / 60) : 0;
  let wave = '';
  for (let x = 0; x <= W + 6; x += 6) {
    const y = level + amp * Math.sin(x * 0.045 + t * 3.4) + amp * 0.5 * Math.sin(x * 0.11 - t * 2.3);
    wave += (wave ? ' L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(2);
  }
  const body = `${wave} L${W + 6} ${height} L0 ${height} Z`;

  const exitK = ease(clamp((ms - (T_END - T_EXIT)) / T_EXIT));
  const letterK = (i: number) => ease(clamp((ms - i * ((T_LETTERS - 400) / (WORD.length - 1))) / 400));
  const deep = mix(WINE, '#000000', 0.35);
  const light = mix(WINE, '#FFFFFF', 0.25);

  const letters = (style: { fill: string; stroke?: string; strokeWidth?: number; op: (i: number) => number; strokeOp?: (i: number) => number }) => (
    <SvgText x={W / 2} y={base} fontSize={fs} fontFamily={HEAD_FAMILY} textAnchor="middle" letterSpacing={fs * 0.04} fill={style.fill} stroke={style.stroke} strokeWidth={style.strokeWidth}>
      {WORD.split('').map((ch, i) => (
        <TSpan key={i} fillOpacity={style.op(i)} strokeOpacity={style.strokeOp ? style.strokeOp(i) : undefined}>
          {ch}
        </TSpan>
      ))}
    </SvgText>
  );

  return (
    <Pressable
      accessibilityLabel="Bâtonnage"
      onPress={() => {
        if (skipAt.current === null) skipAt.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
      }}
      style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: C.page, opacity: 1 - exitK, transform: [{ scale: 1 + exitK * 0.06 }] }}
    >
      {ready ? (
        <Svg width={W} height={height} pointerEvents="none">
          <Defs>
            <ClipPath id="bt-word">
              <SvgText x={W / 2} y={base} fontSize={fs} fontFamily={HEAD_FAMILY} textAnchor="middle" letterSpacing={fs * 0.04}>
                {WORD}
              </SvgText>
            </ClipPath>
            <LinearGradient id="bt-wine" x1="0" y1={String(level - amp * 2)} x2="0" y2={String(base + 4)} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={light} />
              <Stop offset="0.35" stopColor={WINE} />
              <Stop offset="1" stopColor={deep} />
            </LinearGradient>
            <LinearGradient id="bt-sheen" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.32} />
              <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0.04} />
              <Stop offset="0.55" stopColor="#FFFFFF" stopOpacity={0.14} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.02} />
            </LinearGradient>
          </Defs>
          {/* staklo: jedva vidljiva ispuna */}
          {letters({ fill: '#FFFFFF', op: (i) => 0.06 * letterK(i) })}
          {/* vino unutar slova */}
          {fillK > 0 ? (
            <G clipPath="url(#bt-word)">
              <Path d={body} fill="url(#bt-wine)" />
              <Path d={wave} fill="none" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={1.2} />
              {KIND.bubbles
                ? BUBBLES.map((b, i) => {
                    const span = base - level;
                    if (span < 6) return null;
                    const y = base - ((b.d + t * b.v) % 1) * span;
                    return <Circle key={i} cx={W * (0.08 + b.x * 0.84)} cy={y} r={b.r * (fs / 60)} fill="#FFFFFF" fillOpacity={0.55} />;
                  })
                : null}
            </G>
          ) : null}
          {/* odsjaj i rub stakla preko vina */}
          {letters({ fill: 'url(#bt-sheen)', stroke: '#FFFFFF', strokeWidth: 1.1, op: (i) => letterK(i), strokeOp: (i) => 0.6 * letterK(i) })}
        </Svg>
      ) : null}
      {ready && icon > 40 ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: (W - icon) / 2, top: base - fs * 1.47 - icon, opacity: iconK, transform: [{ scale: 0.86 + 0.14 * iconK }] }}>
          <StirringIcon type={iconType} size={icon} />
        </View>
      ) : null}
    </Pressable>
  );
}
