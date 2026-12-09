import React, { useEffect, useRef, useState } from 'react';
import { Animated, NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollViewInstance, View, ViewStyle } from 'react-native';
import { body } from '../theme';

// Kotačić za odabir (kao na budilici): vrijednost pod sredinom je odabrana.

export const WHEEL_ITEM_H = 30;
const VISIBLE = 5;
const PAD = ((VISIBLE - 1) / 2) * WHEEL_ITEM_H;

// web: preglednik sam „uskoči” na najbližu vrijednost
const snapWeb = (Platform.OS === 'web' ? { scrollSnapType: 'y mandatory', overscrollBehavior: 'contain' } : {}) as unknown as ViewStyle;
const snapItem = (Platform.OS === 'web' ? { scrollSnapAlign: 'center' } : {}) as unknown as ViewStyle;

export type WheelItem = { value: string; label: string; small?: boolean };

type Props = {
  items: WheelItem[];
  /** Indeks odabrane vrijednosti ili -1 ako još nije odabrana. */
  index: number;
  /** Gdje kotač stoji dok vrijednost nije odabrana. */
  start: number;
  /** tapped = vrijednost je odabrana dodirom (ne vrtnjom). */
  onPick: (i: number, tapped: boolean) => void;
  width: number;
  label: string;
  color: string;
  fontSize?: number;
};

export function Wheel({ items, index, start, onPick, width, label, color, fontSize = 18 }: Props) {
  const ref = useRef<ScrollViewInstance>(null);
  const [y] = useState(() => new Animated.Value(0));
  const lastY = useRef(0);
  const shown = useRef(-1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const target = index >= 0 ? index : start;

  // postavi kotač na vrijednost (na početku i kad se vrijednost promijeni izvana)
  useEffect(() => {
    if (shown.current === target) return;
    shown.current = target;
    const go = () => ref.current?.scrollTo({ y: target * WHEEL_ITEM_H, animated: false });
    go();
    const raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const settle = () => {
    const i = Math.max(0, Math.min(items.length - 1, Math.round(lastY.current / WHEEL_ITEM_H)));
    if (i !== shown.current) {
      shown.current = i;
      onPick(i, false);
    }
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const off = e.nativeEvent.contentOffset.y;
    y.setValue(off);
    lastY.current = off;
    // kad se kotač zaustavi, vrijednost pod sredinom postaje odabrana
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(settle, 160);
  };
  const tap = (i: number) => {
    shown.current = i;
    ref.current?.scrollTo({ y: i * WHEEL_ITEM_H, animated: true });
    onPick(i, true);
  };

  return (
    <View
      accessible={false}
      style={{ width, height: VISIBLE * WHEEL_ITEM_H, opacity: index >= 0 ? 1 : 0.5 }}
    >
      <Animated.ScrollView
        ref={ref}
        accessibilityLabel={label}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM_H}
        decelerationRate="fast"
        onScroll={onScroll}
        onMomentumScrollEnd={settle}
        scrollEventThrottle={16}
        nestedScrollEnabled
        style={[{ flex: 1 }, snapWeb]}
        contentContainerStyle={{ paddingVertical: PAD }}
      >
        {items.map((it, i) => {
          const r = [(i - 2) * WHEEL_ITEM_H, (i - 1) * WHEEL_ITEM_H, i * WHEEL_ITEM_H, (i + 1) * WHEEL_ITEM_H, (i + 2) * WHEEL_ITEM_H];
          const opacity = y.interpolate({ inputRange: r, outputRange: [0.15, 0.4, 1, 0.4, 0.15], extrapolate: 'clamp' });
          const rotateX = y.interpolate({ inputRange: r, outputRange: ['56deg', '30deg', '0deg', '-30deg', '-56deg'], extrapolate: 'clamp' });
          const scale = y.interpolate({ inputRange: r, outputRange: [0.84, 0.93, 1, 0.93, 0.84], extrapolate: 'clamp' });
          return (
            <Pressable
              key={it.value}
              onPress={() => tap(i)}
              accessibilityRole="button"
              accessibilityLabel={`${label}: ${it.label}`}
              accessibilityState={{ selected: i === index }}
              style={[{ height: WHEEL_ITEM_H, alignItems: 'center', justifyContent: 'center' }, snapItem]}
            >
              <Animated.Text
                numberOfLines={1}
                style={[body(700), { fontSize: it.small ? Math.round(fontSize * 0.72) : fontSize, color, opacity, transform: [{ perspective: 260 }, { rotateX }, { scale }] }]}
              >
                {it.label}
              </Animated.Text>
            </Pressable>
          );
        })}
      </Animated.ScrollView>
    </View>
  );
}
