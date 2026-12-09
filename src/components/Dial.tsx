import React, { useId } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop, Text as SvgText, TextPath } from 'react-native-svg';
import type { GlassShape } from '../data/glasses';
import { C, HEAD_FAMILY } from '../theme';
import { Glass } from './Glass';
import { usePalAt } from './ui';

const SPANS: [number, number][] = [[-40, 40], [50, 130], [140, 220], [230, 310]];

const pt = (cx: number, cy: number, r: number, a: number) => {
  const rad = ((a - 90) * Math.PI) / 180;
  return `${(cx + r * Math.cos(rad)).toFixed(1)} ${(cy + r * Math.sin(rad)).toFixed(1)}`;
};
/** Luk u smjeru kazaljke (0° = vrh). */
const arcCW = (cx: number, cy: number, r: number, a0: number, a1: number) => `M${pt(cx, cy, r, a0)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(cx, cy, r, a1)}`;
/** Luk suprotno od kazaljke – da natpis na dnu stoji uspravno. */
const arcCCW = (cx: number, cy: number, r: number, a0: number, a1: number) => `M${pt(cx, cy, r, a0)} A${r} ${r} 0 ${a0 - a1 > 180 ? 1 : 0} 0 ${pt(cx, cy, r, a1)}`;

type Props = {
  labels: string[];
  active: number;
  /** Ispunjenost svake kategorije 0–1 (svijetli dio luka). */
  progress: number[];
  dots?: boolean[];
  onPick: (i: number) => void;
  glass: GlassShape;
  colour: string;
  /** Udio volumena čaše (0–1). */
  level: number;
  sparkling?: boolean;
};

export const DIAL_H = 236;
const W = 240;
const CX = W / 2;
const CY = DIAL_H / 2;

/** Kotač: četiri kategorije oko čaše na bijeloj podlozi, natpisi idu po luku. */
export function Dial({ labels, active, progress, dots, onPick, glass, colour, level, sparkling }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  // natpisi su uz kotač (najslabija nijansa), odabrano je u boji odabranih elemenata
  const pal = usePalAt(0);
  const paths = [arcCW(CX, CY, 95, -70, 70), arcCW(CX, CY, 95, 20, 160), arcCCW(CX, CY, 104, 250, 110), arcCW(CX, CY, 95, 200, 340)];
  const hit = [
    { top: 0, left: W / 2 - 60, width: 120, height: 38 },
    { top: CY - 50, left: W - 40, width: 40, height: 100 },
    { top: DIAL_H - 38, left: W / 2 - 60, width: 120, height: 38 },
    { top: CY - 50, left: 0, width: 40, height: 100 }
  ];
  return (
    <View style={{ height: DIAL_H, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: W, height: DIAL_H, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={W} height={DIAL_H} viewBox={`0 0 ${W} ${DIAL_H}`} style={{ position: 'absolute' }} pointerEvents="none">
          <Defs>
            <RadialGradient id={'glow' + uid} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={colour} stopOpacity={0.55} />
              <Stop offset="1" stopColor={colour} stopOpacity={0} />
            </RadialGradient>
            {paths.map((d, i) => <Path key={i} id={`lp${i}${uid}`} d={d} />)}
          </Defs>
          <Circle cx={CX} cy={CY} r={116} fill={`url(#glow${uid})`} />
          <Circle cx={CX} cy={CY} r={74} fill="#FFFFFF" />
          {SPANS.map(([a0, a1], i) => (
            <Path key={'b' + i} d={arcCW(CX, CY, 80, a0, a1)} fill="none" stroke={active === i ? '#5A3A50' : '#2E1D2A'} strokeWidth={9} strokeLinecap="round" />
          ))}
          {SPANS.map(([a0, a1], i) => {
            const f = Math.max(0, Math.min(1, progress[i] || 0));
            return f > 0 ? <Path key={'p' + i} d={arcCW(CX, CY, 80, a0, a0 + Math.max(4, (a1 - a0) * f))} fill="none" stroke={pal.sel} strokeWidth={9} strokeLinecap="round" /> : null;
          })}
          {[45, 135, 225, 315].map((a) => {
            const [x, y] = pt(CX, CY, 95, a).split(' ').map(Number);
            return <Circle key={a} cx={x} cy={y} r={1.6} fill={C.dim} />;
          })}
          {labels.map((l, i) => (
            <SvgText key={i} fill={active === i ? pal.selText : pal.wine ? pal.text : C.muted} fontSize={12.5} letterSpacing={2.6} fontFamily={HEAD_FAMILY} textAnchor="middle">
              <TextPath href={`#lp${i}${uid}`} startOffset="50%">
                {l.toUpperCase() + (dots && dots[i] ? '  •' : '')}
              </TextPath>
            </SvgText>
          ))}
        </Svg>
        <View style={{ position: 'absolute' }} pointerEvents="none">
          <Glass shape={glass} colour={colour} level={level} width={90} height={150} sparkling={sparkling} />
        </View>
        {hit.map((r, i) => (
          <Pressable
            key={i}
            onPress={() => onPick(i)}
            accessibilityRole="button"
            accessibilityLabel={labels[i]}
            accessibilityState={{ selected: active === i }}
            style={{ position: 'absolute', ...r }}
          />
        ))}
      </View>
    </View>
  );
}
