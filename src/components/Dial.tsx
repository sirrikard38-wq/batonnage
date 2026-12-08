import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import type { GlassShape } from '../data/glasses';
import { body, C } from '../theme';
import { Glass } from './Glass';

const SPANS: [number, number][] = [[-40, 40], [50, 130], [140, 220], [230, 310]];

function arcPath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const rad = (a: number) => ((a - 90) * Math.PI) / 180;
  const x0 = cx + r * Math.cos(rad(a0));
  const y0 = cy + r * Math.sin(rad(a0));
  const x1 = cx + r * Math.cos(rad(a1));
  const y1 = cy + r * Math.sin(rad(a1));
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}

type Props = {
  labels: string[];
  active: number;
  /** Ispunjenost svake kategorije 0–1 (svijetli dio luka). */
  progress: number[];
  dots?: boolean[];
  onPick: (i: number) => void;
  glass: GlassShape;
  colour: string;
  level: number;
};

export const DIAL_H = 224;

/** Kotač: četiri kategorije oko čaše na bijeloj podlozi. */
export function Dial({ labels, active, progress, dots, onPick, glass, colour, level }: Props) {
  const label = (i: number, pos: object) => (
    <Pressable
      key={i}
      onPress={() => onPick(i)}
      accessibilityRole="button"
      accessibilityState={{ selected: active === i }}
      style={[{ position: 'absolute', minHeight: 30, minWidth: 84, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 4 }, pos]}
    >
      <Text style={[body(700), { fontSize: 13, color: active === i ? C.gold : C.muted }]}>{labels[i]}</Text>
      {dots && dots[i] ? <Text style={[body(700), { fontSize: 11, color: C.gold }]}>●</Text> : null}
    </Pressable>
  );
  return (
    <View style={{ height: DIAL_H, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={240} height={240} viewBox="0 0 240 240" style={{ position: 'absolute' }} pointerEvents="none">
        <Defs>
          <RadialGradient id="dialglow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colour} stopOpacity={0.55} />
            <Stop offset="1" stopColor={colour} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={120} cy={120} r={118} fill="url(#dialglow)" />
      </Svg>
      <View style={{ position: 'absolute', width: 148, height: 148, borderRadius: 74, backgroundColor: '#FFFFFF' }} />
      <Svg width={180} height={180} viewBox="0 0 180 180" style={{ position: 'absolute' }} pointerEvents="none">
        {SPANS.map(([a0, a1], i) => (
          <Path key={'b' + i} d={arcPath(90, 90, 80, a0, a1)} fill="none" stroke={active === i ? '#5A3A50' : '#2E1D2A'} strokeWidth={9} strokeLinecap="round" />
        ))}
        {SPANS.map(([a0, a1], i) => {
          const f = Math.max(0, Math.min(1, progress[i] || 0));
          return f > 0 ? <Path key={'p' + i} d={arcPath(90, 90, 80, a0, a0 + Math.max(4, (a1 - a0) * f))} fill="none" stroke={C.gold} strokeWidth={9} strokeLinecap="round" /> : null;
        })}
      </Svg>
      <View style={{ position: 'absolute' }} pointerEvents="none">
        <Glass shape={glass} colour={colour} level={level} width={90} height={150} />
      </View>
      {label(0, { top: 0, alignSelf: 'center' })}
      {label(1, { right: 2, top: DIAL_H / 2 - 22, minHeight: 44 })}
      {label(2, { bottom: 0, alignSelf: 'center' })}
      {label(3, { left: 2, top: DIAL_H / 2 - 22, minHeight: 44 })}
    </View>
  );
}
