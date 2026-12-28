// Odbrojavanje uz „Vrati” (vlasnik, 27. i 28. 12.): cijeli brojevi u fontu aplikacije, žuti s tamnim obrisom, a mijenjaju se kao
// na kutiji u Crash Bandicootu: pred svaki otkucaj broj se napuhne, na vrhu se promijeni i elastično se vrati. Nikad se ne
// ugasi: novi je pun prije nego što stari ispod njega nestane. Uz „manje pokreta” i izvan preglednika brojevi se samo mijenjaju.
import React, { memo, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { StyleSheet, View, ViewInstance } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { useK } from '../textScale';
import { body } from '../theme';
import { still } from './PenCross';
import { play } from './play';

// Znamenka stoji u polju 80 × 100, a oko njega je mjesto za obris.
const PAD = 10;
const WIDE = 80 + 2 * PAD;
const TALL = 100 + 2 * PAD;
const SIZE = 136; // (znamenke su visoke 0,735 veličine slova)
const RIM = '#120308';

/** Samo obris ili samo ispuna: obrisi svih brojeva stoje ispod ispuna, pa se pri promjeni žuta nijednom ne zatamni. */
const Face = memo(function Face({ n, h, rim }: { n: number; h: number; rim: boolean }) {
  const id = 'n' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const paint = rim ? { fill: RIM, stroke: RIM, strokeWidth: 14, strokeLinejoin: 'round' as const } : { fill: `url(#${id})` };
  return (
    <Svg width={(h * WIDE) / TALL} height={h} viewBox={`${-PAD} ${-PAD} ${WIDE} ${TALL}`}>
      {rim ? null : (
        <Defs>
          <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
            <Stop offset="0" stopColor="#FFEF3A" />
            <Stop offset=".55" stopColor="#FFDE00" />
            <Stop offset="1" stopColor="#F5B800" />
          </LinearGradient>
        </Defs>
      )}
      <SvgText {...(body(800) as { fontFamily: string })} {...paint} x={40} y={99} fontSize={SIZE} textAnchor="middle">{String(n)}</SvgText>
    </Svg>
  );
});

const SWELL = 180; // ms pred otkucaj u kojima se broj napuhne
const SWAP = 45; // ms u kojima se novi pojavi preko starog, i zatim stari ispod njega nestane
type Beat = { after: number; x: number; y: number; easing: string };
const BOUNCE: Beat[] = [
  { after: 0, x: 1.32, y: 1.18, easing: 'cubic-bezier(.3,.6,.5,1)' },
  { after: 140, x: 0.9, y: 1.05, easing: 'ease-in-out' },
  { after: 270, x: 1.06, y: 0.96, easing: 'ease-in-out' },
  { after: 400, x: 1, y: 1, easing: 'linear' },
];
const scaled = (x: number, y: number) => ({ transform: `scale(${x}, ${y})` });

/** Od `start` (performance.now) traje `ms`: brojevi do 1, svi jednako dugo. */
export function Countdown({ start, ms }: { start: number; ms: number }) {
  const k = useK();
  const [calm] = useState(still);
  const from = Math.round(ms / 1000);
  const beat = ms / from;
  const [n, setN] = useState(from);
  const box = useRef<ViewInstance>(null);
  useEffect(() => {
    if (!calm) return;
    let id: ReturnType<typeof setTimeout>;
    const next = () => {
      const left = start + ms - performance.now();
      const now = Math.min(from, Math.max(1, Math.ceil(left / beat)));
      setN(now);
      if (now > 1) id = setTimeout(next, Math.max(30, left - (now - 1) * beat + 10));
    };
    next();
    return () => clearTimeout(id);
  }, [calm, start, ms, from, beat]);
  useLayoutEffect(() => {
    if (calm) return;
    const el = box.current as unknown as HTMLElement;
    const timing: KeyframeAnimationOptions = { duration: ms, delay: start - performance.now(), fill: 'both' };
    const at = (t: number) => Math.min(1, Math.max(0, t / ms));
    const bounce: Keyframe[] = [];
    for (let i = 0; i < from; i++) {
      for (const b of BOUNCE) bounce.push({ ...scaled(b.x, b.y), offset: at(i * beat + b.after), easing: b.easing });
      if (i < from - 1) bounce.push({ ...scaled(1, 1), offset: at((i + 1) * beat - SWELL), easing: 'ease-in' });
    }
    bounce.push({ ...scaled(1, 1), offset: 1 });
    const runs = [play(el, bounce, timing)];
    Array.from(el.children).forEach((face, j) => {
      const i = j % from; // (prvo svi obrisi, pa sve ispune)
      const [on, off] = [i * beat, (i + 1) * beat];
      const seen: Keyframe[] = i ? [{ opacity: 0, offset: 0 }, { opacity: 0, offset: at(on - SWAP) }, { opacity: 1, offset: at(on) }] : [{ opacity: 1, offset: 0 }];
      if (i < from - 1) seen.push({ opacity: 1, offset: at(off) }, { opacity: 0, offset: at(off + SWAP) }, { opacity: 0, offset: 1 });
      else seen.push({ opacity: 1, offset: 1 });
      runs.push(play(face as HTMLElement, seen, timing));
    });
    return () => runs.forEach((x) => x.cancel());
  }, [calm, start, ms, from, beat]);
  const h = 22 * k;
  const shown = calm ? [n] : Array.from({ length: from }, (_, i) => from - i);
  return (
    <View {...({ dataSet: { odbrojava: from } } as object)} aria-hidden style={{ width: (h * WIDE) / TALL, height: h, marginVertical: -k }}>
      {/* (napuhuje se više udesno, dalje od riječi) */}
      <View ref={box} style={[StyleSheet.absoluteFill, { transformOrigin: '30% 45%' }]}>
        {[true, false].map((rim) => shown.map((x) => (
          <View key={`${rim}${x}`} style={[StyleSheet.absoluteFill, { alignItems: 'center', opacity: x === shown[0] ? 1 : 0 }]}>
            <Face n={x} h={h} rim={rim} />
          </View>
        )))}
      </View>
    </View>
  );
}
