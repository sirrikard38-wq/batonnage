import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleProp, View, ViewStyle } from 'react-native';
import { Text } from './Txt';
import { mark } from '../data/savjeti';
import { body, C, head, HEAD_FAMILY, mix } from '../theme';
import { glassCardScene } from './bg/trazi';
import { onFrames } from './frameClock';
import { LiquidPause } from './liquid';
import { usePal } from './ui';

// Kartica Analiza: naslov staklenim slovima u kojima je vino i „karta” s dvije čaše – gore naopaka za skeniranje
// etikete, dolje uspravna s vinom za novu analizu.

/**
 * Naslov staklenim slovima; u slovima je vino u boji teme, s površinom koja se lagano njiše.
 * Na webu se crtež složi jednom, a val vina se pomiče izravno (30 puta u sekundi, bez ponovnog slaganja), pa
 * teče glatko. Slova su jasna: čvrst svijetli rub stakla, odsjaj samo pri vrhu (bez izmaglice preko vina).
 * `style` se dodaje stilu omotača (npr. mjesto u retku). `hidden`: naslov je samo dio većeg naslova – nema svoju
 * ulogu ni natpis i skriven je od čitača zaslona, da se naslov ne pročita dvaput.
 */
export function GlassTitle({ text, size = 54, style, hidden = false }: { text: string; size?: number; style?: StyleProp<ViewStyle>; hidden?: boolean }) {
  const pal = usePal();
  const host = useRef<React.ComponentRef<typeof View>>(null);
  const paused = useContext(LiquidPause);
  const pausedRef = useRef(paused);
  const run = useRef<{ start: () => void; stop: () => void } | null>(null);
  const [w, setW] = useState(0);
  const H = Math.round(size * 1.22);
  const wine = pal.sel;
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || !w) return;
    const el = host.current as unknown as HTMLElement | null;
    if (!el) return;
    const NS = 'http://www.w3.org/2000/svg';
    const uid = 'gt' + Math.random().toString(36).slice(2, 9);
    const mk = (tag: string, attrs: Record<string, string | number>, parent?: Element) => {
      const e = document.createElementNS(NS, tag);
      for (const k of Object.keys(attrs)) e.setAttribute(k, String(attrs[k]));
      if (parent) parent.appendChild(e);
      return e;
    };
    const base = size * 0.92; // osnovna crta slova
    const capH = size * 0.7;
    const level = base - capH * 0.58; // razina vina: oko 58 % visine slova
    const amp = size / 34;
    const svg = mk('svg', { width: w, height: H, viewBox: `0 0 ${w} ${H}`, 'aria-hidden': 'true' });
    (svg as SVGSVGElement).style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;overflow:visible';
    const defs = mk('defs', {}, svg);
    const letters = (parent: Element, attrs: Record<string, string | number>) => {
      const t = mk('text', { x: 0, y: base, 'font-size': size, 'font-family': HEAD_FAMILY, 'text-rendering': 'geometricPrecision', ...attrs }, parent);
      t.textContent = text;
      return t;
    };
    letters(mk('clipPath', { id: uid + 'c' }, defs), {});
    const gw = mk('linearGradient', { id: uid + 'w', x1: 0, y1: level - amp * 2, x2: 0, y2: base + 4, gradientUnits: 'userSpaceOnUse' }, defs);
    mk('stop', { offset: 0, 'stop-color': mix(wine, '#FFFFFF', 0.12) }, gw);
    mk('stop', { offset: 0.4, 'stop-color': wine }, gw);
    mk('stop', { offset: 1, 'stop-color': mix(wine, '#000000', 0.28) }, gw);
    const gs = mk('linearGradient', { id: uid + 's', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    mk('stop', { offset: 0, 'stop-color': '#FFFFFF', 'stop-opacity': 0.26 }, gs);
    mk('stop', { offset: 0.42, 'stop-color': '#FFFFFF', 'stop-opacity': 0 }, gs);
    // staklo: lagana ispuna, da se vidi oblik slova i iznad vina
    letters(svg, { fill: '#FFFFFF', 'fill-opacity': 0.1 });
    // vino unutar slova, s tankom svijetlom crtom površine
    const inside = mk('g', { 'clip-path': `url(#${uid}c)` }, svg);
    const body = mk('path', { fill: `url(#${uid}w)` }, inside);
    const line = mk('path', { fill: 'none', stroke: '#FFFFFF', 'stroke-opacity': 0.5, 'stroke-width': 1 }, inside);
    // odsjaj pri vrhu i čvrst rub stakla
    letters(svg, { fill: `url(#${uid}s)`, stroke: '#F7EEDF', 'stroke-width': 1.15, 'stroke-opacity': 0.92, 'stroke-linejoin': 'round' });
    el.appendChild(svg);
    const paint = (now: number) => {
      const t = now / 1000;
      let d = '';
      for (let x = 0; x <= w + 6; x += 4) {
        const y = level + amp * Math.sin(x * 0.045 + t * 1.6) + amp * 0.5 * Math.sin(x * 0.11 - t * 1.1);
        d += (d ? 'L' : 'M') + x + ' ' + y.toFixed(2);
      }
      line.setAttribute('d', d);
      body.setAttribute('d', `${d}L${w + 6} ${H}L0 ${H}Z`);
    };
    paint(performance.now());
    let off: (() => void) | null = null;
    run.current = {
      start: () => {
        // val u slovima je spor i blag: 30 puta u sekundi je dovoljno glatko
        if (!off) off = onFrames(33, paint);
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
      svg.remove();
    };
  }, [w, H, size, text, wine]);
  // val se miče samo dok se kartica gleda
  useEffect(() => {
    pausedRef.current = paused;
    if (paused) run.current?.stop();
    else run.current?.start();
  }, [paused]);
  return (
    <View
      ref={host}
      accessibilityRole={hidden ? undefined : 'header'}
      accessibilityLabel={hidden ? undefined : text}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      aria-hidden={hidden}
      onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))}
      style={[{ height: H, alignSelf: 'stretch' }, style]}
    >
      {Platform.OS !== 'web' ? <Text style={[head, { fontSize: size, color: C.text }]}>{text}</Text> : null}
    </View>
  );
}

const LABEL = 30;

/**
 * Dvije čaše zrcalno kao na igraćoj karti: gornja (naopaka, samo obrub) skenira etiketu, donja (uspravna, s
 * vinom koje se njiše) otvara novu analizu. Oblik čaše i vino svaki su put drugi.
 */
export function GlassCard({ scanLabel, newLabel, onScan, onNew, width = 132, glass = 158, gap = 16 }: { scanLabel: string; newLabel: string; onScan: () => void; onNew: () => void; width?: number; glass?: number; gap?: number }) {
  const pal = usePal();
  const host = useRef<React.ComponentRef<typeof View>>(null);
  const paused = useContext(LiquidPause);
  // (zadnje znano stanje pauze: kad se platno složi iznova – npr. promijeni se veličina čaše – čaša odmah
  // nastavi živjeti, bez čekanja na promjenu pauze)
  const pausedRef = useRef(paused);
  const run = useRef<{ start: () => void; stop: () => void } | null>(null);
  const h = glass * 2 + gap;
  // Iste čaše s istim vinom i kad im se promijeni veličina (nestane zadnja započeta analiza): crtež se samo poveća, a za novu
  // se veličinu složi tek dok se kartica ne gleda.
  const kept = useRef<{ s: ReturnType<typeof glassCardScene>; w: number; h: number } | null>(null);
  const [fresh, setFresh] = useState(0);
  useLayoutEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const el = host.current as unknown as HTMLElement | null;
    if (!el) return;
    const cv = document.createElement('canvas');
    // (dvostruka gustoća: oštro i na iPhoneu, a platno ostaje malo)
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(width * dpr);
    cv.height = Math.round(h * dpr);
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    cv.setAttribute('aria-hidden', 'true');
    el.appendChild(cv);
    const g = cv.getContext('2d');
    if (!g) return;
    if (!kept.current || pausedRef.current) kept.current = { s: glassCardScene(width, glass, gap), w: width, h };
    const { s: scene, w: w0, h: h0 } = kept.current;
    const k = h / h0;
    g.setTransform(dpr * k, 0, 0, dpr * k, (dpr * (width - w0 * k)) / 2, 0);
    el.setAttribute('data-glass', scene.kind + '/' + scene.wine);
    // (loza u pozadini ne prolazi ni iza čaša ni iza natpisa: vidi `solids` u LiveBackground.tsx)
    el.setAttribute('data-smeta', scene.wide.toFixed(2));
    let drawn = 0;
    const paint = (now: number) => {
      const step = drawn ? Math.min(0.08, (now - drawn) / 1000) : 0.016;
      drawn = now;
      scene.draw(g, w0, h0, now / 1000, 0, step);
    };
    paint(performance.now());
    let off: (() => void) | null = null;
    run.current = {
      start: () => {
        if (off) return;
        drawn = 0;
        // ~60 puta u sekundi (vino je tekuće, mora teći glatko – 30 trza; na zaslonima od 120 Hz svaka druga sličica)
        off = onFrames(16, paint);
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
  }, [width, glass, gap, h, fresh]);
  // čaša živi samo dok se kartica gleda
  useEffect(() => {
    pausedRef.current = paused;
    if (paused) {
      run.current?.stop();
      if (kept.current && kept.current.h !== h) setFresh((n) => n + 1);
    } else run.current?.start();
  }, [paused, h]);
  const word = (s: string, strong: boolean) => (
    <View {...({ dataSet: { glide: '1', smeta: '1' } } as object)} style={{ height: LABEL, justifyContent: 'center' }}>
      <Text style={[body(700), { fontSize: 15, letterSpacing: 0.2, color: strong ? pal.selText : C.text2, textAlign: 'center' }, { whiteSpace: 'nowrap' } as object]}>{s}</Text>
    </View>
  );
  return (
    <View {...mark('case', { dataSet: { p: '1' } })} style={{ alignSelf: 'center', alignItems: 'center', width: width + 80 }}>
      <Pressable {...mark('sken-casa')} onPress={onScan} accessibilityRole="button" accessibilityLabel={scanLabel} style={({ pressed }) => ({ alignSelf: 'stretch', alignItems: 'center', opacity: pressed ? 0.7 : 1 })}>
        {word(scanLabel, true)}
        <View style={{ height: glass + gap / 2 }} />
      </Pressable>
      <Pressable {...mark('nova-casa')} onPress={onNew} accessibilityRole="button" accessibilityLabel={newLabel} style={({ pressed }) => ({ alignSelf: 'stretch', alignItems: 'center', opacity: pressed ? 0.7 : 1 })}>
        <View style={{ height: glass + gap / 2 }} />
        {word(newLabel, true)}
      </Pressable>
      <View ref={host} {...({ dataSet: { glide: '2' } } as object)} pointerEvents="none" style={{ position: 'absolute', top: LABEL, left: 40, width, height: h }} />
    </View>
  );
}
