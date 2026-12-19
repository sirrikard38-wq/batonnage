import React, { useContext, useEffect, useId, useRef, useState } from 'react';
import { Platform, Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { body, C, HEAD_FAMILY, mix } from '../theme';
import { AndersenInitial, pickAndersen, type AndersenStyle } from './Andersen';
import { glassCardScene } from './bg/trazi';
import { FAST, onFrames } from './frameClock';
import { LiquidPause, useLiquidClock } from './liquid';
import { usePal } from './ui';

// Kartica Analiza: naslov (Andersenovo gravirano prvo slovo, a ostatak staklenim slovima u kojima je vino) i „karta”
// s dvije čaše – gore naopaka (samo obrub) za skeniranje etikete, dolje uspravna s vinom za novu analizu.

/**
 * Naslov staklenim slovima; u slovima je vino u boji teme, s površinom koja se lagano njiše.
 * `style` se dodaje stilu omotača (npr. mjesto u retku). `hidden`: naslov je samo dio većeg naslova (AnalizaTitle) –
 * nema svoju ulogu ni natpis i skriven je od čitača zaslona, da se naslov ne pročita dvaput (i to bez prvog slova).
 */
export function GlassTitle({ text, size = 54, style, hidden = false }: { text: string; size?: number; style?: StyleProp<ViewStyle>; hidden?: boolean }) {
  const pal = usePal();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [w, setW] = useState(0);
  const t = useLiquidClock(true);
  const base = size * 0.92; // osnovna crta slova
  const capH = size * 0.7;
  const H = Math.round(size * 1.22);
  // razina vina: oko 58 % visine slova
  const level = base - capH * 0.58;
  const amp = size / 34;
  let wave = '';
  for (let x = 0; x <= w + 6; x += 6) {
    const y = level + amp * Math.sin(x * 0.045 + t * 1.6) + amp * 0.5 * Math.sin(x * 0.11 - t * 1.1);
    wave += (wave ? ' L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(2);
  }
  const wine = pal.sel;
  const letters = (extra: object) => (
    <SvgText x={0} y={base} fontSize={size} fontFamily={HEAD_FAMILY} {...extra}>
      {text}
    </SvgText>
  );
  return (
    <View
      accessibilityRole={hidden ? undefined : 'header'}
      accessibilityLabel={hidden ? undefined : text}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      aria-hidden={hidden}
      onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))}
      style={[{ height: H, alignSelf: 'stretch' }, style]}
    >
      {w ? (
        <Svg width={w} height={H} pointerEvents="none">
          <Defs>
            <ClipPath id={`gt${id}`}>{letters({})}</ClipPath>
            <LinearGradient id={`gw${id}`} x1="0" y1={String(level - amp * 2)} x2="0" y2={String(base + 4)} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={mix(wine, '#FFFFFF', 0.25)} />
              <Stop offset="0.35" stopColor={wine} />
              <Stop offset="1" stopColor={mix(wine, '#000000', 0.35)} />
            </LinearGradient>
            <LinearGradient id={`gs${id}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.32} />
              <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0.04} />
              <Stop offset="0.55" stopColor="#FFFFFF" stopOpacity={0.14} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.02} />
            </LinearGradient>
          </Defs>
          {/* staklo: jedva vidljiva ispuna */}
          {letters({ fill: '#FFFFFF', fillOpacity: 0.07 })}
          {/* vino unutar slova */}
          <G clipPath={`url(#gt${id})`}>
            <Path d={`${wave} L${w + 6} ${H} L0 ${H} Z`} fill={`url(#gw${id})`} />
            <Path d={wave} fill="none" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={1.1} />
          </G>
          {/* odsjaj i rub stakla preko vina */}
          {letters({ fill: `url(#gs${id})`, stroke: '#FFFFFF', strokeWidth: 1.1, strokeOpacity: 0.6 })}
        </Svg>
      ) : null}
    </View>
  );
}

// Naslov kartice: gravirano prvo slovo je veće od ostatka (kao inicijal u knjizi) i stoji malo ispod vrha retka.
const INITIAL = 56;
const REST = 46;
const INITIAL_TOP = 4;
// Ukras se diže iznad slova do ~42 px (loza i hrast; ostali stilovi manje), a iznad naslova je samo 18 px do vrha
// zaslona (na iPhoneu s početnog zaslona sadržaj kreće odmah ispod trake sa satom) – bez ovog mjesta vrh bi ga odrezao.
const ORNAMENT_ROOM = 24;

/**
 * Je li font Andersenova stila spreman (web). Naslov se slaže odmah pri pokretanju aplikacije, dok popis fontova
 * (stylesheet s Google Fontsa) možda još nije stigao: tada `document.fonts.load` ne nađe ništa i vrati se odmah,
 * pa bi slovo bilo izmjereno zamjenskim fontom (kućica manja od pravog slova, ukras i osnovna crta krivo).
 * Zato se pita iznova dok font ne stigne (najviše nekoliko sekundi, pa se slovo složi s onim što ima).
 */
function useInitialFont(st: AndersenStyle, letter: string): boolean {
  const [ready, setReady] = useState(() => Platform.OS !== 'web' || typeof document === 'undefined' || !document.fonts);
  useEffect(() => {
    if (ready) return;
    let gone = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const font = `${st.cw} ${INITIAL}px ${st.cap}`;
    const done = () => {
      if (!gone) setReady(true);
    };
    // najdulje se čeka toliko – i kad preuzimanje fonta zapne (obećanje tada dugo ne javi ništa)
    const limit = setTimeout(done, 4000);
    const ask = () => {
      document.fonts.load(font, letter).then((faces) => {
        if (gone) return;
        if (faces.length) done();
        else timer = setTimeout(ask, 120);
      }, done);
    };
    ask();
    return () => {
      gone = true;
      clearTimeout(limit);
      if (timer) clearTimeout(timer);
    };
  }, [ready, st, letter]);
  return ready;
}

/**
 * Naslov kartice Analiza: prvo slovo je Andersenovo gravirano slovo s ukrasom, ostatak stakleno slovo s vinom.
 * Slovo se iscrta kad se naslov postavi i opet pri svakoj promjeni `replay` (npr. pri povratku na karticu).
 * Za čitač zaslona cijeli je naslov jedan zapis (`text`); oba dijela su skrivena od njega.
 */
export function AnalizaTitle({ text, replay }: { text: string; replay: number }) {
  // stil slova (font i ukras) bira se jednom, nasumično – ne mijenja se pri svakom iscrtavanju naslova
  const [st] = useState(pickAndersen);
  // visina graviranog slova (bez ukrasa); javi se tek kad se slovo složi, tj. kad se učita njegov font
  const [initialH, setInitialH] = useState(0);
  const first = Array.from(text)[0] || '';
  const rest = text.slice(first.length);
  const fontReady = useInitialFont(st, first);
  // Ostatak sjedne osnovnom crtom na dno graviranog slova (kao naziv vina u analizi), pa se oboje čita kao jedna
  // riječ: GlassTitle crta osnovnu crtu na REST * 0.92 od svog vrha, a dno slova je na INITIAL_TOP + initialH.
  // (dok se slovo ne složi, ostatak stoji približno)
  const marginTop = initialH ? Math.max(0, Math.round(initialH + INITIAL_TOP - REST * 0.92)) : 8;
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={text} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 3, paddingTop: ORNAMENT_ROOM }}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ paddingTop: INITIAL_TOP }}>
        {fontReady ? (
          // (boja vrijedi samo izvan weba, gdje je slovo običan tekst; na webu je gravirano zlatom)
          <AndersenInitial letter={first} st={st} size={INITIAL} big replay={replay} color={C.gold} onHeight={setInitialH} />
        ) : (
          // dok font ne stigne: mjesto otprilike veličine slova (kao i u samom AndersenInitial)
          <View style={{ width: INITIAL * 0.7, height: INITIAL * 0.7 }} />
        )}
      </View>
      <GlassTitle text={rest} size={REST} hidden style={{ flex: 1, marginTop }} />
    </View>
  );
}

const LABEL = 30;

/**
 * Dvije čaše zrcalno kao na igraćoj karti: gornja (naopaka, samo obrub) skenira etiketu, donja (uspravna, s
 * vinom koje se njiše) otvara novu analizu. Oblik čaše i vino svaki su put drugi.
 */
export function GlassCard({ scanLabel, newLabel, onScan, onNew, busy = false, width = 132, glass = 158, gap = 16 }: { scanLabel: string; newLabel: string; onScan: () => void; onNew: () => void; busy?: boolean; width?: number; glass?: number; gap?: number }) {
  const pal = usePal();
  const host = useRef<React.ComponentRef<typeof View>>(null);
  const paused = useContext(LiquidPause);
  // (zadnje znano stanje pauze: kad se platno složi iznova – npr. promijeni se veličina čaše – čaša odmah
  // nastavi živjeti, bez čekanja na promjenu pauze)
  const pausedRef = useRef(paused);
  const run = useRef<{ start: () => void; stop: () => void } | null>(null);
  const h = glass * 2 + gap;
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const el = host.current as unknown as HTMLElement | null;
    if (!el) return;
    const cv = document.createElement('canvas');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(width * dpr);
    cv.height = Math.round(h * dpr);
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    cv.setAttribute('aria-hidden', 'true');
    el.appendChild(cv);
    const g = cv.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const scene = glassCardScene(width, glass, gap);
    el.setAttribute('data-glass', scene.kind + '/' + scene.wine);
    let drawn = 0;
    const paint = (now: number) => {
      const step = drawn ? Math.min(0.08, (now - drawn) / 1000) : 0.016;
      drawn = now;
      scene.draw(g, width, h, now / 1000, 0, step);
    };
    paint(performance.now());
    let off: (() => void) | null = null;
    run.current = {
      start: () => {
        if (off) return;
        drawn = 0;
        off = onFrames(FAST, paint);
      },
      stop: () => {
        off?.();
        off = null;
      },
    };
    if (!pausedRef.current) run.current.start();
    return () => {
      run.current?.stop();
      run.current = null;
      cv.remove();
    };
  }, [width, glass, gap, h]);
  // čaša živi samo dok se kartica gleda
  useEffect(() => {
    pausedRef.current = paused;
    if (paused) run.current?.stop();
    else run.current?.start();
  }, [paused]);
  const word = (s: string, strong: boolean) => (
    <View style={{ height: LABEL, justifyContent: 'center' }}>
      <Text style={[body(700), { fontSize: 15, letterSpacing: 0.2, color: strong ? pal.selText : C.text2, textAlign: 'center' }]}>{s}</Text>
    </View>
  );
  return (
    <View style={{ alignSelf: 'center', alignItems: 'center', width: width + 80 }}>
      <Pressable onPress={onScan} accessibilityRole="button" accessibilityLabel={scanLabel} accessibilityState={{ busy }} aria-busy={busy} aria-disabled={busy} style={({ pressed }) => ({ alignSelf: 'stretch', alignItems: 'center', opacity: busy ? 0.5 : pressed ? 0.7 : 1 })}>
        {word(scanLabel, true)}
        <View style={{ height: glass + gap / 2 }} />
      </Pressable>
      <Pressable onPress={onNew} accessibilityRole="button" accessibilityLabel={newLabel} style={({ pressed }) => ({ alignSelf: 'stretch', alignItems: 'center', opacity: pressed ? 0.7 : 1 })}>
        <View style={{ height: glass + gap / 2 }} />
        {word(newLabel, true)}
      </Pressable>
      <View ref={host} pointerEvents="none" style={{ position: 'absolute', top: LABEL, width, height: h }} />
    </View>
  );
}
