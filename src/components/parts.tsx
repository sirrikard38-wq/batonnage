import React, { useEffect, useRef, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, ScrollViewInstance, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { GLASSES } from '../data/glasses';
import type { Lang } from '../data/form';
import { body, C } from '../theme';
import { MiniGlass } from './Glass';

/** Traka s čašama – korisnik bira čašu iz koje pije. */
export function GlassPicker({ value, onPick, lang, title, placeholder }: { value: string | null; onPick: (id: string | null) => void; lang: Lang; title: string; placeholder: string }) {
  const sel = GLASSES.find((g) => g.id === value);
  return (
    <View style={{ paddingTop: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, paddingHorizontal: 20, paddingBottom: 6 }}>
        <Text style={[body(700), { fontSize: 11, letterSpacing: 1.8, color: C.gold }]}>{title}</Text>
        <Text style={[body(600), { fontSize: 12, color: sel ? C.text2 : C.muted }]}>{sel ? sel.name[lang] : placeholder}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingBottom: 4 }}>
        {GLASSES.map((g) => {
          const on = g.id === value;
          return (
            <Pressable
              key={g.id}
              onPress={() => onPick(on ? null : g.id)}
              accessibilityRole="button"
              accessibilityLabel={g.name[lang]}
              accessibilityState={{ selected: on }}
              style={{ width: 44, height: 52, borderRadius: 12, borderWidth: 1, borderColor: on ? C.gold : C.line2, backgroundColor: on ? C.line : 'transparent', alignItems: 'center', justifyContent: 'center' }}
            >
              <MiniGlass shape={g} width={24} height={40} ink={on ? C.gold : C.muted} />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Logo Bâtonnage – lukovi vrtloga u obliku bačve i štap iznad. */
export function LogoMark({ size = 40, ink = C.text, accent = C.gold }: { size?: number; ink?: string; accent?: string }) {
  const rows: [number, number, number][] = [[31, 13, 200], [42, 18.5, 260], [53, 18.5, 320], [64, 13, 20]];
  const arcs = rows.map(([yc, rx, a0]) => {
    let d = '';
    for (let k = 0; k <= 40; k++) {
      const a = ((a0 + (300 * k) / 40) * Math.PI) / 180;
      d += (k ? ' L' : 'M') + (32 + rx * Math.cos(a)).toFixed(1) + ' ' + (yc + 3.8 * Math.sin(a)).toFixed(1);
    }
    return d;
  }).join(' ');
  return (
    <Svg width={size} height={size * 1.125} viewBox="0 0 64 72">
      <Path d="M32 7 V26" stroke={ink} strokeWidth={3} strokeLinecap="round" />
      <Circle cx={32} cy={5} r={3.2} fill={ink} />
      <Path d={arcs} fill="none" stroke={accent} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

/** Vodoravno listanje stranica (kategorija) prstom; visina prati aktivnu stranicu. */
export function Pager({ width, index, onIndex, pages }: { width: number; index: number; onIndex: (i: number) => void; pages: React.ReactNode[] }) {
  const ref = useRef<ScrollViewInstance>(null);
  const [heights, setHeights] = useState<number[]>([]);
  const shown = useRef(index);
  useEffect(() => {
    if (shown.current !== index) {
      shown.current = index;
      ref.current?.scrollTo({ x: index * width, animated: true });
    }
  }, [index, width]);
  useEffect(() => {
    if (width > 0) ref.current?.scrollTo({ x: shown.current * width, animated: false });
  }, [width]);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i >= 0 && i < pages.length && i !== shown.current) {
      shown.current = i;
      onIndex(i);
    }
  };
  if (!width) return null;
  return (
    <ScrollView
      ref={ref}
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
      onScroll={onScroll}
      scrollEventThrottle={32}
      style={{ width, height: heights[index] || undefined }}
      contentContainerStyle={{ alignItems: 'flex-start' }}
    >
      {pages.map((p, i) => (
        <View
          key={i}
          style={{ width }}
          onLayout={(e) => {
            const h = Math.ceil(e.nativeEvent.layout.height);
            setHeights((hs) => (hs[i] === h ? hs : Object.assign([...hs], { [i]: h })));
          }}
        >
          {p}
        </View>
      ))}
    </ScrollView>
  );
}

/** Ikone donje trake. */
export function TabIcon({ name, color }: { name: string; color: string }) {
  const p = { stroke: color, strokeWidth: 1.6, strokeLinecap: 'round' as const, fill: 'none' };
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      {name === 'index' ? <><Path d="M8 3h8l-1 7a3 3 0 0 1-6 0z" {...p} /><Path d="M12 13v6M8 21h8" {...p} /></> : null}
      {name === 'pronadji' ? <Path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 12h8" {...p} /> : null}
      {name === 'trazi' ? <><Circle cx={11} cy={11} r={7} {...p} /><Path d="M20 20l-3.5-3.5" {...p} /></> : null}
      {name === 'podrum' ? <><Path d="M6 4 C3 9 3 15 6 20 H18 C21 15 21 9 18 4 Z" {...p} /><Path d="M4.6 9 H19.4 M4.6 15 H19.4" {...p} /></> : null}
    </Svg>
  );
}
