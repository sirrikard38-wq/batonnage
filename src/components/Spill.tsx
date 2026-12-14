import React, { useId, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';
import { head, mix } from '../theme';
import { useLit } from './ui';

// Naziv stavke s čašom: dodir (na čašu ili naziv) otvori objašnjenje – čaša se prevrne prema nazivu i vino se
// prolije preko zadnjeg i pol slova (slova se „razliju”, kapljice poprskaju). Ponovni dodir podigne čašu,
// slova se poprave, a čaša ostane prazna: prazna čaša znači da je stavka već otvarana.

const BOWL = 'M6 3 H18 C18 10 15.5 13 12 13 C8.5 13 6 10 6 3Z';
const STEM = 'M12 13 V20 M8.5 21 H15.5';
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

type Props = {
  label: string;
  open: boolean;
  /** Je li stavka već bila otvorena (čaša je tada prazna). */
  seen: boolean;
  ink: string;
  wine: string;
  size?: number;
  onPress: () => void;
};

export function SpillTitle({ label, open, seen, ink, wine, size = 21, onPress }: Props) {
  const p = useLit(open, 1300);
  const id = 'spill' + useId().replace(/[^a-zA-Z0-9]/g, '');
  // vino u čaši: pola čaše dok stavka nije otvarana; pri prvom otvaranju se prolije i čaša ostaje prazna
  const [full, setFull] = useState(!seen);
  // ovo otvaranje je prolilo vino (mrlja na slovima stoji dok je stavka otvorena)
  const [wet, setWet] = useState(false);
  if (open && full && !wet) setWet(true);
  if (wet && full && p > 0.7) setFull(false);
  if (!open && wet && p < 0.01) setWet(false);
  // čaša pada (0 – 0,45), vino istječe (0,3 – 0,65), mrlja i kapljice (0,4 – 1); zatvaranje ide unatrag
  const tilt = -98 * ease(clamp(p / 0.45));
  const drain = clamp((p - 0.3) / 0.35);
  const stain = wet ? ease(clamp((p - 0.4) / 0.6)) : 0;
  const level = full ? 8 + 5.5 * (wet ? drain : 0) : 13.5; // 8 = pola čaše, 13.5 = prazno
  const tail = label.length > 3 ? 2 : 1;
  const headTxt = label.slice(0, label.length - tail);
  const tailTxt = label.slice(label.length - tail);
  const letter = size * 0.56;
  const stainW = letter * 1.6;
  // zadnja slova se „razliju”: poprime boju vina i razmažu se
  const tailColor = mix(ink, wine, 0.85 * stain);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ justifyContent: 'center', minHeight: 36, maxWidth: '76%' }}>
      <View>
        <Text style={[head, { fontSize: size, lineHeight: Math.round(size * 1.12), color: ink, textAlign: 'center' }]}>
          {headTxt}
          <Text style={{ color: tailColor, textShadowColor: wine, textShadowRadius: 3.5 * stain, textShadowOffset: { width: 0, height: 1.5 * stain } }}>{tailTxt}</Text>
        </Text>
        {/* mrlja vina preko zadnjeg i pol slova, s curcima i kapljicama */}
        {stain > 0 ? (
          <Svg pointerEvents="none" width={stainW + 10} height={size * 1.9} style={{ position: 'absolute', right: -6, top: size * 0.05, overflow: 'visible' }}>
            <G opacity={0.82 * stain}>
              <Path
                d={`M4 ${size * 0.62} C ${stainW * 0.25} ${size * 0.42}, ${stainW * 0.55} ${size * 0.5}, ${stainW * 0.7} ${size * 0.38} C ${stainW * 0.9} ${size * 0.3}, ${stainW + 8} ${size * 0.5}, ${stainW + 6} ${size * 0.78} C ${stainW + 4} ${size * 0.98}, ${stainW * 0.5} ${size * 1.02}, ${stainW * 0.3} ${size * 0.96} C ${stainW * 0.12} ${size * 0.92}, 2 ${size * 0.86}, 4 ${size * 0.62} Z`}
                fill={wine}
                fillOpacity={0.55}
              />
              {/* curci niz slova */}
              <Path d={`M ${stainW * 0.42} ${size * 0.95} q 0 ${size * 0.5 * stain} 1.6 ${size * 0.62 * stain}`} stroke={wine} strokeWidth={2.4} strokeLinecap="round" fill="none" />
              <Circle cx={stainW * 0.42 + 1.6} cy={size * 0.95 + size * 0.62 * stain} r={2.1 * stain} fill={wine} />
              <Path d={`M ${stainW * 0.86} ${size * 0.9} q 0.5 ${size * 0.3 * stain} 0 ${size * 0.4 * stain}`} stroke={wine} strokeWidth={1.8} strokeLinecap="round" fill="none" />
              {/* poprskane kapljice */}
              <Circle cx={-2} cy={size * 0.55} r={1.6 * stain} fill={wine} />
              <Circle cx={stainW * 0.15} cy={size * 0.25} r={1.2 * stain} fill={wine} />
              <Circle cx={stainW * 0.6} cy={size * 0.18} r={1.4 * stain} fill={wine} />
              <Circle cx={stainW + 9} cy={size * 0.35} r={1.1 * stain} fill={wine} />
            </G>
          </Svg>
        ) : null}
        {/* čaša desno od naziva: pada ulijevo (prema slovima), oko donjeg lijevog ruba podnožja */}
        <View pointerEvents="none" style={{ position: 'absolute', left: '100%', top: 0, bottom: 0, marginLeft: 6, justifyContent: 'center' }}>
          <Svg width={22} height={28} viewBox="0 0 24 24" style={{ overflow: 'visible' }}>
            <Defs>
              <ClipPath id={id}>
                <Path d={BOWL} />
              </ClipPath>
            </Defs>
            <G transform={`rotate(${tilt.toFixed(1)} 8.5 21)`}>
              {level < 13.4 ? (
                <G clipPath={`url(#${id})`}>
                  <Path d={`M3 ${level} Q7.5 ${level - 1} 12 ${level} T21 ${level} V16 H3Z`} fill={wine} />
                </G>
              ) : null}
              <Path d={BOWL} fill="none" stroke={ink} strokeWidth={1.5} />
              <Path d={STEM} stroke={ink} strokeWidth={1.5} strokeLinecap="round" />
            </G>
            {/* mlaz iz čaše dok vino istječe */}
            {wet && full && drain > 0 && drain < 1 ? <Path d={`M ${1 - 3 * drain} 8 q -4 2 -7 ${2 + 6 * drain}`} stroke={wine} strokeWidth={2} strokeLinecap="round" fill="none" opacity={1 - drain * 0.6} /> : null}
          </Svg>
        </View>
      </View>
    </Pressable>
  );
}
