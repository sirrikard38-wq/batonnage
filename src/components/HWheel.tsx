import React, { useEffect, useRef, useState } from 'react';
import { Animated, NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollViewInstance, Text, View, ViewStyle } from 'react-native';
import { body, C } from '../theme';

// Vodoravni kotačić (kao na budilici, samo lijevo-desno): vrijednost u sredini je odabrana.

const IW0 = 86;
const snapWeb = (Platform.OS === 'web' ? { scrollSnapType: 'x mandatory', overscrollBehavior: 'contain' } : {}) as unknown as ViewStyle;
const snapItem = (Platform.OS === 'web' ? { scrollSnapAlign: 'center' } : {}) as unknown as ViewStyle;

export type HItem = { value: string; big: string; small: string; /** Kako se vrijednost čita (zadano: mali natpis). */ spoken?: string };

export function HWheel({ items, value, onPick, width, color, accent, label, itemWidth, fontSize = 20 }: { items: HItem[]; value: string; onPick: (v: string) => void; width: number; color: string; accent: string; label: string; itemWidth?: number; fontSize?: number }) {
  const IW = itemWidth || IW0;
  const ref = useRef<ScrollViewInstance>(null);
  const [x] = useState(() => new Animated.Value(0));
  const lastX = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idx = Math.max(0, items.findIndex((i) => i.value === value));
  const shown = useRef(-1);
  const pad = (width - IW) / 2;

  useEffect(() => {
    if (shown.current === idx) return;
    shown.current = idx;
    const go = () => ref.current?.scrollTo({ x: idx * IW, animated: false });
    go();
    const raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [idx, IW]);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const settle = () => {
    const i = Math.max(0, Math.min(items.length - 1, Math.round(lastX.current / IW)));
    if (i !== shown.current) {
      shown.current = i;
      onPick(items[i].value);
    }
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const off = e.nativeEvent.contentOffset.x;
    x.setValue(off);
    lastX.current = off;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(settle, 160);
  };
  return (
    <View style={{ width, height: 64, alignSelf: 'center' }} accessibilityLabel={label}>
      {/* istaknuti srednji okvir */}
      <View pointerEvents="none" style={{ position: 'absolute', left: pad + 4, width: IW - 8, top: 4, bottom: 4, borderRadius: 14, borderWidth: 1.5, borderColor: accent, backgroundColor: accent + '18' }} />
      <Animated.ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={IW}
        decelerationRate="fast"
        onScroll={onScroll}
        onMomentumScrollEnd={settle}
        scrollEventThrottle={16}
        style={[{ flex: 1 }, snapWeb]}
        contentContainerStyle={{ paddingHorizontal: pad }}
      >
        {items.map((it, i) => {
          const r = [(i - 2) * IW, (i - 1) * IW, i * IW, (i + 1) * IW, (i + 2) * IW];
          const opacity = x.interpolate({ inputRange: r, outputRange: [0.2, 0.45, 1, 0.45, 0.2], extrapolate: 'clamp' });
          const scale = x.interpolate({ inputRange: r, outputRange: [0.78, 0.88, 1, 0.88, 0.78], extrapolate: 'clamp' });
          const rotateY = x.interpolate({ inputRange: r, outputRange: ['50deg', '28deg', '0deg', '-28deg', '-50deg'], extrapolate: 'clamp' });
          return (
            <Pressable
              key={it.value}
              onPress={() => {
                shown.current = i;
                ref.current?.scrollTo({ x: i * IW, animated: true });
                onPick(it.value);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: it.value === value }}
              accessibilityLabel={`${label}: ${it.spoken ?? it.small}`}
              style={[{ width: IW, height: 64, alignItems: 'center', justifyContent: 'center' }, snapItem]}
            >
              <Animated.View style={{ alignItems: 'center', opacity, transform: [{ perspective: 300 }, { rotateY }, { scale }] }}>
                <Text numberOfLines={1} style={[body(700), { fontSize, color: it.value === value ? accent : color }]}>{it.big}</Text>
                {it.small ? <Text style={[body(600), { fontSize: 10, color: C.muted }]}>{it.small}</Text> : null}
              </Animated.View>
            </Pressable>
          );
        })}
      </Animated.ScrollView>
    </View>
  );
}
