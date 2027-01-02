import React, { memo, useContext, useId } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Txt';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';
import { mark } from '../data/savjeti';
import { head, mix } from '../theme';
import { Bocica } from './Bocica';
import { useLiquidClock } from './liquid';
import { PenCtx } from './pera';
import { penMark } from './pero';
import { useLit } from './ui';

// Naziv stavke s bocom i čašom – četiri dodira u krug:
//  0 → 1: boca se nagne i toči (mlaz teče dok je opis otvoren), čaša se puni; opis se otvori
//  1 → 2: boca se uspravi, vino ostaje u čaši; opis se zatvori
//  2 → 3: čaša se lagano prevrne prema nazivu, zadnje slovo se malo zamrlja (≈60 %); opis se otvori
//  3 → 0: čaša se uspravi prazna, boca stoji pored; opis se zatvori
// U analizi (`penned`) ikona je `Bocica`: prije točenja izleti i čep, svaki put drukčije.

export type PourStage = 0 | 1 | 2 | 3;
export const nextStage = (s: PourStage): PourStage => ((s + 1) % 4) as PourStage;
export const stageOpen = (s: PourStage) => s === 1 || s === 3;

const BOWL = 'M6 3 H18 C18 10 15.5 13 12 13 C8.5 13 6 10 6 3Z';
const STEM = 'M12 13 V20 M8.5 21 H15.5';
const clamp = (x: number) => Math.max(0, Math.min(1, x));

/** Mlaz iz boce u čašu: crtice teku dok je boca nagnuta. Zaseban dio – samo se on osvježava dok teče. */
const Stream = memo(function Stream({ wine, strength, run }: { wine: string; strength: number; run: boolean }) {
  const t = useLiquidClock(run);
  return <Path d="M10.6 1.5 C10.2 4 10 6 10 9" stroke={wine} strokeWidth={1.3} fill="none" strokeLinecap="round" strokeOpacity={strength} strokeDasharray="2.2 1.4" strokeDashoffset={-t * 9} />;
});

/** Čaša i boca uz naziv (stranica vina, akademija). */
function PourIcon({ stage, ink, wine }: { stage: PourStage; ink: string; wine: string }) {
  const id = 'pt' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const pour = useLit(stage === 1, 600); // boca nagnuta
  const full = useLit(stage === 1 || stage === 2, 1400); // vino u čaši
  const tip = useLit(stage === 3, 700); // čaša prevrnuta
  // čaša se puni tek kad mlaz krene; pri prevrtanju vino istječe
  const level = 13.5 - 5.5 * clamp(full * 1.3 - 0.3) * (1 - tip); // 13.5 prazno, 8 pola čaše
  const stream = clamp((pour - 0.55) / 0.3);
  return (
    <Svg width={30} height={31} viewBox="-3 -10.5 30 34" style={{ overflow: 'visible' }}>
      <Defs>
        <ClipPath id={id}>
          <Path d={BOWL} />
        </ClipPath>
      </Defs>
      {/* čaša (lijevo): pri prevrtanju se nagne prema nazivu oko lijevog ruba podnožja */}
      <G transform={`translate(-3 3) scale(0.85) rotate(${(-62 * tip).toFixed(1)} 8.5 21)`}>
        {level < 13.4 ? (
          <G clipPath={`url(#${id})`}>
            <Path d={`M3 ${level} Q7.5 ${level - 1.2} 12 ${level} T21 ${level} V16 H3Z`} fill={wine} />
          </G>
        ) : null}
        <Path d={BOWL} fill="none" stroke={ink} strokeWidth={1.4} />
        <Path d={STEM} stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
      </G>
      {/* mlaz iz boce u čašu – teče dok je boca nagnuta */}
      {stream > 0 ? <Stream wine={wine} strength={stream} run={stage === 1} /> : null}
      {/* boca desno; nagne se nad čašu i toči */}
      <G transform={`rotate(${(-58 * pour).toFixed(1)} 17 4)`}>
        <Path d="M15 -6 H19 V0 C21 1.2 21 2.4 21 4 V12 H13 V4 C13 2.4 13 1.2 15 0Z" fill="#2B4A2E" stroke={ink} strokeWidth={1} />
        <Rect x={15} y={-8} width={4} height={2.4} rx={0.6} fill="#F0C27B" />
      </G>
    </Svg>
  );
}

type Props = { label: string; stage: PourStage; ink: string; wine: string; size?: number; onPress: () => void; /** bez ikone (npr. kad nema što otvoriti) */ icon?: boolean; /** poravnanje retka naziva (ako se prelomi); zadano sredina */ align?: 'left' | 'center' | 'right'; /** ispisan perom (analiza), inače font naslova */ penned?: boolean };

export function PourTitle({ label, stage, ink, wine, size = 21, onPress, icon = true, align = 'center', penned }: Props) {
  const pen = useContext(PenCtx);
  const smudge = useLit(stage === 3, 900);
  const last = label.slice(-1);
  const rest = label.slice(0, -1);
  return (
    <Pressable {...mark('naziv')} onPress={onPress} accessibilityRole="button" aria-expanded={stageOpen(stage)} accessibilityState={{ expanded: stageOpen(stage) }} style={{ justifyContent: 'center', minHeight: 36, maxWidth: '72%' }}>
      <View>
        <Text {...(penned ? penMark('naslov') : null)} style={[penned ? pen.row : head, { fontSize: penned ? size * pen.k : size, lineHeight: Math.round(size * 1.12), color: ink, textAlign: align }]}>
          {rest}
          {/* zadnje slovo: malo zamrljano vinom (boja ~60 %, lagano razmazano), bez velikih mrlja */}
          <Text style={{ color: mix(ink, wine, 0.6 * smudge), textShadowColor: wine, textShadowRadius: 2.5 * smudge, textShadowOffset: { width: 0.6 * smudge, height: 1.2 * smudge } }}>{last}</Text>
        </Text>
        {/* čaša i boca desno od naziva (ne prelaze preko slova) */}
        {icon ? (
        <>
        {/* ikona je dio istog gumba: dodir na bocu/čašu radi isto što i dodir na naziv (veće područje za prst) */}
        <View style={{ position: 'absolute', left: '100%', top: -6, bottom: -6, marginLeft: 3, paddingHorizontal: 6, justifyContent: 'center', cursor: 'pointer' } as object}>
          {penned ? <Bocica stage={stage} ink={ink} wine={wine} /> : <PourIcon stage={stage} ink={ink} wine={wine} />}
        </View>
        </>
        ) : null}
      </View>
    </Pressable>
  );
}

/** Mala mirna ikona čaše i boce (kao uz naziv stavke); `full` = vino u čaši. */
export function GlassBottleMark({ ink, wine, full = true, size = 26 }: { ink: string; wine: string; full?: boolean; size?: number }) {
  const id = 'gb' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width={size} height={size * (31 / 30)} viewBox="-3 -10.5 30 34">
      <Defs>
        <ClipPath id={id}>
          <Path d={BOWL} />
        </ClipPath>
      </Defs>
      <G transform="translate(-3 3) scale(0.85)">
        {full ? (
          <G clipPath={`url(#${id})`}>
            <Path d="M3 8 Q7.5 6.8 12 8 T21 8 V16 H3Z" fill={wine} />
          </G>
        ) : null}
        <Path d={BOWL} fill="none" stroke={ink} strokeWidth={1.4} />
        <Path d={STEM} stroke={ink} strokeWidth={1.4} strokeLinecap="round" />
      </G>
      <Path d="M15 -6 H19 V0 C21 1.2 21 2.4 21 4 V12 H13 V4 C13 2.4 13 1.2 15 0Z" fill="#2B4A2E" stroke={ink} strokeWidth={1} />
      <Rect x={15} y={-8} width={4} height={2.4} rx={0.6} fill="#F0C27B" />
    </Svg>
  );
}
