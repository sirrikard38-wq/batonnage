// Odbrojavanje uz „Vrati”: cijeli brojevi istim slovima i bojom kao nazivi vina oko njega (vlasnik, 2. 1. 2027.: žuti brojevi i
// narančasta riječ „uzas pa kako je to imalo uklapa u aplikaciju”). S utrka je samo način na koji se broj pojavi: pred svaki
// otkucaj se napuhne, na vrhu se promijeni i elastično se vrati. Nikad se ne ugasi: novi je pun prije nego što stari ispod njega
// nestane. Uz „manje pokreta” i izvan preglednika brojevi se samo mijenjaju.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { StyleProp, TextStyle, View, ViewInstance } from 'react-native';
import { useK } from '../textScale';
import { still } from './PenCross';
import { play } from './play';
import { H } from './ui';

const WIDE = 0.54; // najšira znamenka tog fonta (u mjeri veličine slova)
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

/** Od `start` (performance.now) traje `ms`: brojevi do 1, svi jednako dugo. `size` je veličina slova (bez postavke slova). */
export function Countdown({ start, ms, size, style }: { start: number; ms: number; size: number; style?: StyleProp<TextStyle> }) {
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
    Array.from(el.children).forEach((face, i) => {
      const [on, off] = [i * beat, (i + 1) * beat];
      const seen: Keyframe[] = i ? [{ opacity: 0, offset: 0 }, { opacity: 0, offset: at(on - SWAP) }, { opacity: 1, offset: at(on) }] : [{ opacity: 1, offset: 0 }];
      if (i < from - 1) seen.push({ opacity: 1, offset: at(off) }, { opacity: 0, offset: at(off + SWAP) }, { opacity: 0, offset: 1 });
      else seen.push({ opacity: 1, offset: 1 });
      runs.push(play(face as HTMLElement, seen, timing));
    });
    return () => runs.forEach((x) => x.cancel());
  }, [calm, start, ms, from, beat]);
  const shown = calm ? [n] : Array.from({ length: from }, (_, i) => from - i);
  return (
    <View {...({ dataSet: { odbrojava: from } } as object)} aria-hidden>
      {/* (napuhuje se više udesno, dalje od riječi) */}
      <View ref={box} style={{ transformOrigin: '30% 55%' }}>
        {shown.map((x, i) => (
          <H key={x} size={size} style={[style, { width: WIDE * size * k, opacity: i ? 0 : 1 }, i ? { position: 'absolute', left: 0, top: 0 } : null]}>{x}</H>
        ))}
      </View>
    </View>
  );
}
