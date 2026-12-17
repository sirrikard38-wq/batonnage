import React, { useState } from 'react';
import { Animated, NativeScrollEvent, NativeSyntheticEvent, LayoutChangeEvent, ScrollView, ScrollViewInstance, ScrollViewProps, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useGold } from './ui';

// Okomito pomicanje s „bâtonnage štapom” umjesto obične trake: štap (okrugla glava gore, lopatica za miješanje
// dolje) stoji uz desni rub cijelo vrijeme i klizi kako se stranica pomiče; duljina mu pokazuje koliki je dio vidljiv.

const W = 10;

function Stick({ h, colour }: { h: number; colour: string }) {
  const paddle = Math.min(16, Math.max(9, h * 0.18));
  return (
    <Svg width={W} height={h} viewBox={`0 0 ${W} ${h}`}>
      {/* glava */}
      <Circle cx={W / 2} cy={3.2} r={3} fill={colour} />
      {/* drška */}
      <Rect x={W / 2 - 1.1} y={5} width={2.2} height={h - paddle - 5} rx={1.1} fill={colour} />
      {/* lopatica kojom se miješa talog */}
      <Path d={`M${W / 2 - 1.1} ${h - paddle} L1 ${h - paddle + 4} Q0.6 ${h - 1} ${W / 2} ${h - 0.4} Q${W - 0.6} ${h - 1} ${W - 1} ${h - paddle + 4} L${W / 2 + 1.1} ${h - paddle} Z`} fill={colour} />
    </Svg>
  );
}

export function BatonScroll({ ref, children, onScroll, onLayout, onContentSizeChange, scrollEventThrottle, style, ...rest }: ScrollViewProps & { ref?: React.Ref<ScrollViewInstance>; children?: React.ReactNode }) {
  const [y] = useState(() => new Animated.Value(0));
  const gold = useGold();
  const [vh, setVh] = useState(0);
  const [ch, setCh] = useState(0);
  const scrollable = vh > 0 && ch > vh + 1;
  const len = scrollable ? Math.max(44, Math.min(vh - 16, (vh * vh) / ch)) : 0;
  const track = Math.max(0, vh - 16 - len);
  return (
    <View style={[{ flex: 1 }, style]}>
      <ScrollView
        ref={ref}
        {...rest}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={scrollEventThrottle ?? 16}
        onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
          y.setValue(e.nativeEvent.contentOffset.y);
          onScroll?.(e);
        }}
        onLayout={(e: LayoutChangeEvent) => {
          setVh(e.nativeEvent.layout.height);
          onLayout?.(e);
        }}
        onContentSizeChange={(w: number, h: number) => {
          setCh(h);
          onContentSizeChange?.(w, h);
        }}
      >
        {children}
      </ScrollView>
      {scrollable ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            right: 3,
            top: 8,
            opacity: 0.55,
            transform: [{ translateY: y.interpolate({ inputRange: [0, Math.max(1, ch - vh)], outputRange: [0, track], extrapolate: 'clamp' }) }]
          }}
        >
          <Stick h={len} colour={gold} />
        </Animated.View>
      ) : null}
    </View>
  );
}
