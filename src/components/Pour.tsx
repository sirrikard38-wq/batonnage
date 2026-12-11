import React, { useId, useState } from 'react';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { useLit } from './ui';

// Znak „saznaj više”: mala boca uz čašu; kad se stavka otvori, boca se nagne i natoči kratki mlaz, a razina vina u čaši se digne.
const BOWL = 'M6 3 H18 C18 10 15.5 13 12 13 C8.5 13 6 10 6 3Z';
const STEM = 'M12 13 V20 M8.5 21 H15.5';

const clamp = (x: number) => Math.max(0, Math.min(1, x));

export function Pour({ open, ink, wine }: { open: boolean; ink: string; wine: string }) {
  const p = useLit(open, 600);
  const id = 'pour' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const tilt = -58 * p;
  const stream = clamp((p - 0.5) / 0.25);
  const rise = clamp((p - 0.6) / 0.4);
  // čaša je prazna dok se stavka prvi put ne otvori; prvim točenjem se napuni i vino u njoj ostaje
  const [ever, setEver] = useState(open);
  if (open && !ever) setEver(true);
  const [full, setFull] = useState(false);
  if (ever && !full && rise >= 1) setFull(true);
  const level = full ? 7 : ever ? 13.5 - 6.5 * rise : 13.5;
  return (
    <Svg width={24} height={31} viewBox="-1 -10.5 26 34" pointerEvents="none" style={{ overflow: 'visible' }}>
      <Defs>
        <ClipPath id={id}>
          <Path d={BOWL} />
        </ClipPath>
      </Defs>
      {/* čaša (lijevo, malo manja) */}
      <G transform="translate(-3 3) scale(0.85)">
        {level < 13.4 ? (
          <G clipPath={`url(#${id})`}>
            <Path d={`M3 ${level} Q7.5 ${level - 1.2} 12 ${level} T21 ${level} V16 H3Z`} fill={wine} />
          </G>
        ) : null}
        <Path d={BOWL} fill="none" stroke={ink} strokeWidth={1.4} />
        <Path d={STEM} stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
      </G>
      {/* mlaz iz grla boce u čašu */}
      <Path d="M10.6 1.5 C10.2 4 10 6 10 9" stroke={wine} strokeWidth={1.2} fill="none" strokeLinecap="round" opacity={stream} />
      {/* boca: uspravno desno od čaše, pri otvaranju se nagne nad čašu */}
      <G transform={`rotate(${tilt.toFixed(1)} 17 4)`}>
        <Path d="M15 -6 H19 V0 C21 1.2 21 2.4 21 4 V12 H13 V4 C13 2.4 13 1.2 15 0Z" fill="#2B4A2E" stroke={ink} strokeWidth={1} />
        <Rect x={15} y={-8} width={4} height={2.4} rx={0.6} fill="#F0C27B" />
      </G>
    </Svg>
  );
}
