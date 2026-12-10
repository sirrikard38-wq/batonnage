import React from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { useLit } from './ui';

/** Znak da se stavka može otvoriti: grlo boce s čepom; otvoreno – čep iskoči uz par kapljica. */
export function Cork({ open, ink, wine }: { open: boolean; ink: string; wine: string }) {
  const p = useLit(open, 380);
  // lagani „prebačaj” čepa pri iskakanju
  const q = p < 1 ? p + Math.sin(p * Math.PI) * 0.25 : 1;
  return (
    <Svg width={24} height={34} viewBox="0 -2.5 26 36" pointerEvents="none" style={{ overflow: 'visible' }}>
      <Path d="M8 29 V16 C8 13 9 12 9 9 H15 C15 12 16 13 16 16 V29" fill="none" stroke={ink} strokeWidth={1.4} />
      <G transform={`translate(${(4 * q).toFixed(2)} ${(-7 * q).toFixed(2)}) rotate(${(28 * q).toFixed(1)} 12 8)`}>
        <Rect x={9} y={2} width={6} height={9} rx={1.5} fill="#C9A47A" />
        <Path d="M10 4 H14 M10 7 H14" stroke="#9C7A54" strokeWidth={0.8} />
      </G>
      <G opacity={p} fill={wine}>
        <Circle cx={6} cy={6 - 3 * p} r={1.2} />
        <Circle cx={19} cy={3 - 3 * p} r={1} />
        <Circle cx={20} cy={9 - 2 * p} r={0.9} />
      </G>
    </Svg>
  );
}

