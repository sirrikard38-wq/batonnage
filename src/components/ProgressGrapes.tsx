import React, { useId, useRef } from 'react';
import { Platform, View } from 'react-native';
import Svg, { Circle, Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { grapeCluster } from '../logic/grapes';

const WEB = Platform.OS === 'web';
const FADE = 500;
const ease = (what: string) => (WEB ? ({ transitionProperty: what, transitionDuration: `${FADE}ms`, transitionTimingFunction: 'ease' } as object) : null);
const ENTER = WEB ? ({ animationKeyframes: [{ '0%': { opacity: 0 }, '100%': { opacity: 1 } }], animationDuration: `${FADE}ms`, animationTimingFunction: 'ease' } as object) : null;
const LEAF = 'M0 0C-3-1.5-7-2-8.5-6C-6.5-6.2-6.6-8.4-7.4-10.4C-4.6-9.6-3.4-11.4-2.2-13.6C-1-11.6 1-11.6 2.2-13.6C3.4-11.4 4.6-9.6 7.4-10.4C6.6-8.4 6.5-6.2 8.5-6C7-2 3-1.5 0 0Z';
const VEINS = 'M0 0V-10.5M0-4.6L-5-8M0-4.6L5-8';
const WOOD = '#B79B6C';

/**
 * Ispunjenost kategorije kao grozd: svaka bobica je jedna podkategorija, ispunjene su u boji vina, a pun grozd dobije
 * list. Kad se broj podkategorija promijeni (razina, vrsta vina), stari grozd se pretopi u novi – ništa ne iskoči.
 */
export const ProgressGrapes = React.memo(function ProgressGrapes({ n, done, color, seed, side, up, scale = 1 }: { n: number; done: number; color: string; seed: number; side: -1 | 1; /** stoji na svom mjestu i raste uvis (inače visi) */ up?: boolean; scale?: number }) {
  // (grozdovi koji su već viđeni ostaju, prozirni – prijelaz je gladak u oba smjera)
  const seen = useRef<number[]>([]);
  const first = useRef(n);
  if (n > 0 && !seen.current.includes(n)) seen.current = [...seen.current, n];
  return (
    <View pointerEvents="none" aria-hidden style={{ width: 0, height: 0, alignItems: !up ? 'center' : side < 0 ? 'flex-start' : 'flex-end' }}>
      {seen.current.map((m) => (
        <View key={m} style={[{ position: 'absolute', opacity: m === n ? 1 : 0 }, up ? { bottom: 0 } : { top: 0 }, ease('opacity'), m !== first.current ? ENTER : null]}>
          <Bunch n={m} done={m === n ? done : 0} color={color} seed={seed} side={side} scale={scale} />
        </View>
      ))}
    </View>
  );
});

const Bunch = React.memo(function Bunch({ n, done, color, seed, side, scale }: { n: number; done: number; color: string; seed: number; side: -1 | 1; scale: number }) {
  const id = 'pg' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const c = grapeCluster(n, seed, side);
  return (
    <Svg width={c.w * scale} height={c.h * scale} viewBox={`0 0 ${c.w} ${c.h}`} style={{ overflow: 'visible' }}>
      <Defs>
        {/* svjetlo dolazi odozgo slijeva: isto na svakoj bobici, preko bilo koje boje */}
        <RadialGradient id={id} cx="0.34" cy="0.3" r="0.78">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.5} />
          <Stop offset="0.38" stopColor="#FFFFFF" stopOpacity={0.06} />
          <Stop offset="0.62" stopColor="#000000" stopOpacity={0.08} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0.5} />
        </RadialGradient>
      </Defs>
      <Path d={c.stem} stroke={WOOD} strokeWidth={2} strokeLinecap="round" fill="none" />
      {c.berries.map((b, i) => (
        <Path key={i} d={b.stalk} stroke={WOOD} strokeWidth={1} fill="none" />
      ))}
      <G style={[{ opacity: done >= n ? 1 : 0 }, ease('opacity')] as object}>
        <G transform={`translate(${c.leaf.x} ${c.leaf.y}) rotate(${side * -68}) scale(0.86)`}>
          <Path d={LEAF} fill="#7B9A54" />
          <Path d={VEINS} stroke="rgba(214,230,170,0.7)" strokeWidth={0.7} fill="none" />
        </G>
      </G>
      {c.berries.map((b, i) => (
        <G key={i}>
          <Path d={b.d} fill="rgba(38,24,30,0.9)" />
          <G style={[{ opacity: i < done ? 1 : 0 }, ease('opacity')] as object}>
            <Path d={b.d} fill={color} {...({ style: ease('fill') } as object)} />
            <Path d={b.d} fill={`url(#${id})`} />
            <Circle cx={b.x - b.r * 0.34} cy={b.y - b.r * 0.38} r={b.r * 0.17} fill="rgba(255,255,255,0.75)" />
          </G>
          <Path d={b.d} fill="none" stroke="#F5EDE6" strokeOpacity={0.7} strokeWidth={1.1} />
        </G>
      ))}
    </Svg>
  );
});
