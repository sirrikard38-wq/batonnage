import React, { useRef } from 'react';
import { Platform, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { grapeCluster } from '../logic/grapes';

const WEB = Platform.OS === 'web';
const FADE = 500;
const ease = (what: string) => (WEB ? ({ transitionProperty: what, transitionDuration: `${FADE}ms`, transitionTimingFunction: 'ease' } as object) : null);
const ENTER = WEB ? ({ animationKeyframes: [{ '0%': { opacity: 0 }, '100%': { opacity: 1 } }], animationDuration: `${FADE}ms`, animationTimingFunction: 'ease' } as object) : null;
const LINE = 'rgba(245,237,230,0.6)';
/** Širina mjesta za donje grozdove (najširi, 9–11 bobica). */
const SLOT = 74;

/**
 * Ispunjenost kategorije kao jednostavan, nakošen grozd: svaka bobica je jedna podkategorija – prazna je
 * samo obris, ispunjena je jednobojna, u boji vina (bez sjena i odsjaja – vlasnik, 22. 12.). Kad se broj podkategorija promijeni (razina, vrsta vina), stari grozd se pretopi u novi – ništa ne iskoči.
 */
export const ProgressGrapes = React.memo(function ProgressGrapes({ n, done, color, side, up, scale = 1 }: { n: number; done: number; color: string; /** strana na koju visi */ side: -1 | 1; /** stoji na svom mjestu i raste uvis (inače visi) */ up?: boolean; scale?: number }) {
  // (grozdovi koji su već viđeni ostaju, prozirni – prijelaz je gladak u oba smjera)
  const seen = useRef<number[]>([]);
  const first = useRef(n);
  if (n > 0 && !seen.current.includes(n)) seen.current = [...seen.current, n];
  return (
    <View pointerEvents="none" aria-hidden style={{ width: up ? SLOT * scale : 0, height: 0, alignItems: 'center' }}>
      {/* (dolje je mjesto uvijek jednako široko, pa je svaki grozd, i najmanji, po istoj sredini) */}
      {seen.current.map((m) => (
        <View key={m} style={[{ position: 'absolute', opacity: m === n ? 1 : 0 }, up ? { bottom: 0 } : { top: 0 }, ease('opacity'), m !== first.current ? ENTER : null]}>
          <Bunch n={m} done={m === n ? done : 0} color={color} side={side} scale={scale} />
        </View>
      ))}
    </View>
  );
});

const Bunch = React.memo(function Bunch({ n, done, color, side, scale }: { n: number; done: number; color: string; side: -1 | 1; scale: number }) {
  const c = grapeCluster(n, side);
  return (
    <Svg width={c.w * scale} height={c.h * scale} viewBox={`0 0 ${c.w} ${c.h}`} style={{ overflow: 'visible' }}>
      <G transform={c.turn}>
        <Path d={c.stem} stroke={LINE} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </G>
      {c.berries.map((b, i) => (
        <G key={i}>
          <Circle cx={b.x} cy={b.y} r={c.r} fill="none" stroke={LINE} strokeWidth={1.4} />
          <G style={[{ opacity: i < done ? 1 : 0 }, ease('opacity')] as object}>
            <Circle cx={b.x} cy={b.y} r={c.r + 0.7} fill={color} {...({ style: ease('fill') } as object)} />
          </G>
        </G>
      ))}
    </Svg>
  );
});
