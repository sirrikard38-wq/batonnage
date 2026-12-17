import React, { useEffect, useState } from 'react';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { C } from '../theme';
import { useGold } from './ui';

// Sličica uz upozorenje „Pristup pokretu: Ne”: mobitel se naginje lijevo-desno (strelice pokazuju smjer), a vino
// u čaši na zaslonu ostaje vodoravno – to je ono što pristup pokretu daje pozadinama, i jedino čemu služi.

const BOWL = 'M-15 -26 C-15 -4 -8 7 0 7 C8 7 15 -4 15 -26';
const WINE = '#8B2343';

export function MotionDemo({ width = 220 }: { width?: number }) {
  const [t, setT] = useState(0);
  const gold = useGold();
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const step = (now: number) => {
      raf = requestAnimationFrame(step);
      // (dovoljno je ~30 sličica u sekundi)
      if (now - last < 32) return;
      last = now;
      setT(now / 1000);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);
  // nagib mobitela (stupnjevi): polako lijevo pa desno
  const a = 17 * Math.sin(t * 1.9);
  // strelica na strani na koju se mobitel upravo naginje je jača
  const left = Math.max(0.25, Math.min(1, 0.25 - a / 12));
  const right = Math.max(0.25, Math.min(1, 0.25 + a / 12));
  const arrow = { stroke: gold, strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={width} height={(width * 130) / 220} viewBox="0 0 220 130" accessibilityLabel="">
      <Defs>
        <ClipPath id="md-bowl">
          <Path d={BOWL + ' Z'} />
        </ClipPath>
      </Defs>
      {/* strelice: lijevo i desno */}
      <G opacity={left}>
        <Path d="M52 40 C36 52 34 74 46 90" {...arrow} />
        <Path d="M38 82 L46 90 L55 84" {...arrow} />
      </G>
      <G opacity={right}>
        <Path d="M168 40 C184 52 186 74 174 90" {...arrow} />
        <Path d="M182 82 L174 90 L165 84" {...arrow} />
      </G>
      {/* mobitel se naginje; čaša je nacrtana na njemu, a vino ostaje vodoravno */}
      <G transform={`translate(110 66) rotate(${a.toFixed(2)})`}>
        <Rect x={-30} y={-54} width={60} height={108} rx={11} fill="#140B14" stroke={C.text} strokeWidth={2} />
        <Rect x={-9} y={-49} width={18} height={3.5} rx={1.75} fill={C.text} fillOpacity={0.5} />
        <G transform="translate(0 6)">
          <G clipPath="url(#md-bowl)">
            <G transform={`rotate(${(-a).toFixed(2)} 0 -10)`}>
              <Rect x={-40} y={-10} width={80} height={40} fill={WINE} />
            </G>
          </G>
          <Path d={BOWL} stroke={C.text} strokeWidth={1.8} strokeLinecap="round" fill="none" />
          <Path d="M0 7 V28 M-9 29 H9" stroke={C.text} strokeWidth={1.8} strokeLinecap="round" fill="none" />
        </G>
      </G>
    </Svg>
  );
}
