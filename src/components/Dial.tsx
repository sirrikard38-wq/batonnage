import React, { useId } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Line, Path, RadialGradient, Stop, Text as SvgText, TextPath } from 'react-native-svg';
import type { GlassShape } from '../data/glasses';
import { C, HEAD_FAMILY, MAX_W } from '../theme';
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
const CY = DIAL_H / 2;
const R_OUT = 118;

/** Kriška (prsten između r0 i r1) od kuta a0 do a1. */
const wedge = (cx: number, cy: number, r0: number, r1: number, a0: number, a1: number) =>
  `M${pt(cx, cy, r0, a0)} A${r0} ${r0} 0 0 1 ${pt(cx, cy, r0, a1)} L${pt(cx, cy, r1, a1)} A${r1} ${r1} 0 0 0 ${pt(cx, cy, r1, a0)} Z`;

/** Kotač: četiri kategorije oko čaše na bijeloj podlozi; odabrana svijetli kao kriška. */
export function Dial({ labels, active, progress, dots, onPick, glass, colour, level, sparkling }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  // natpisi su uz kotač (najslabija nijansa), odabrano je u boji odabranih elemenata
  const pal = usePalAt(0);
  const W = Math.min(useWindowDimensions().width, MAX_W);
  const CX = W / 2;
  // gore i dolje natpis ide po luku, lijevo i desno vodoravno (da se lako čita)
  const paths = [arcCW(CX, CY, 95, -70, 70), arcCCW(CX, CY, 104, 250, 110)];
  const text = (i: number) => labels[i].toUpperCase() + (dots && dots[i] ? ' •' : '');
  const sideAvail = CX - 94 - 12;
  const sideSize = (i: number) => Math.max(9, Math.min(12.5, (sideAvail / text(i).length - 1.4) / 0.72));
  const hit = [
    { top: 0, left: CX - 60, width: 120, height: 40 },
    { top: CY - 40, left: CX + 70, width: W - CX - 70, height: 80 },
    { top: DIAL_H - 40, left: CX - 60, width: 120, height: 40 },
    { top: CY - 40, left: 0, width: CX - 70, height: 80 }
  ];
  const [s0, s1] = SPANS[active] || SPANS[0];
  const rays = Array.from({ length: 7 }, (_, k) => s0 - 4 + ((s1 - s0 + 8) * (k + 0.5)) / 7);
  const labelFill = (i: number) => (active === i ? pal.selText : pal.wine ? pal.text : C.muted);
  return (
    <View style={{ height: DIAL_H, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: W, height: DIAL_H, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={W} height={DIAL_H} viewBox={`0 0 ${W} ${DIAL_H}`} style={{ position: 'absolute' }} pointerEvents="none">
          <Defs>
            <RadialGradient id={'glow' + uid} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={colour} stopOpacity={0.55} />
              <Stop offset="1" stopColor={colour} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id={'slice' + uid} cx={CX} cy={CY} r={R_OUT} gradientUnits="userSpaceOnUse">
              <Stop offset="0.6" stopColor={pal.sel} stopOpacity={0.75} />
              <Stop offset="0.84" stopColor={pal.sel} stopOpacity={0.32} />
              <Stop offset="1" stopColor={pal.sel} stopOpacity={0} />
            </RadialGradient>
            {paths.map((d, i) => <Path key={i} id={`lp${i}${uid}`} d={d} />)}
          </Defs>
          <Circle cx={CX} cy={CY} r={116} fill={`url(#glow${uid})`} />
          {/* odabrana kategorija zasvijetli kao kriška sa zrakama iz kruga */}
          <Path d={wedge(CX, CY, 66, R_OUT, s0 - 8, s1 + 8)} fill={`url(#slice${uid})`} />
          {rays.map((a, k) => {
            const [x1, y1] = pt(CX, CY, 86, a).split(' ').map(Number);
            const [x2, y2] = pt(CX, CY, R_OUT - 2, a).split(' ').map(Number);
            return <Line key={'r' + k} x1={x1} y1={y1} x2={x2} y2={y2} stroke={`url(#slice${uid})`} strokeWidth={1.4} strokeLinecap="round" />;
          })}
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
          {[0, 2].map((i, k) => (
            <SvgText key={i} fill={labelFill(i)} fontSize={active === i ? 14 : 12.5} letterSpacing={2.6} fontFamily={HEAD_FAMILY} textAnchor="middle">
              <TextPath href={`#lp${k}${uid}`} startOffset="50%">
                {text(i)}
              </TextPath>
            </SvgText>
          ))}
          <SvgText x={CX + 94} y={CY + 4} fill={labelFill(1)} fontSize={sideSize(1) + (active === 1 ? 1 : 0)} letterSpacing={1.4} fontFamily={HEAD_FAMILY} textAnchor="start">{text(1)}</SvgText>
          <SvgText x={CX - 94} y={CY + 4} fill={labelFill(3)} fontSize={sideSize(3) + (active === 3 ? 1 : 0)} letterSpacing={1.4} fontFamily={HEAD_FAMILY} textAnchor="end">{text(3)}</SvgText>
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
