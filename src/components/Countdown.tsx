// Odbrojavanje uz „Vrati” kao na kutijama u Crash Bandicootu (vlasnik, 27. 12.): samo cijeli brojevi, debele i malo nakošene
// žute znamenke s tamnim obrisom. Pred svaki otkucaj broj se napuhne, na vrhu se promijeni i elastično se vrati. Nikad se ne
// ugasi: novi je pun prije nego što stari ispod njega nestane. Znamenke su nacrtane za ovu aplikaciju (iz igre nije preuzeto
// ništa). Uz „manje pokreta” i izvan preglednika brojevi se samo mijenjaju.
import React, { memo, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { StyleSheet, View, ViewInstance } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { useK } from '../textScale';
import { still } from './PenCross';
import { play } from './play';

// (svaka stoji u polju 80 × 100)
const DIGITS: Record<string, string> = {
  0: 'M49 50C48 57 46 66 44 71C42 75 39 78 37 78C35 78 33 75 32 71C31 66 30 57 31 50C32 43 34 34 36 29C38 25 41 22 43 22C45 22 47 25 48 29C49 34 50 43 49 50ZM68 18C63 11 53 4 45 4C36 4 25 11 18 18C12 26 6 39 5 50C4 61 7 74 12 82C17 89 27 96 35 96C44 96 55 89 62 82C68 74 74 61 75 50C76 39 73 26 68 18Z',
  1: 'M39 -2C38 3 39 17 37 27C36 37 33 49 31 59C29 70 25 84 24 89L48 91C49 86 49 71 51 61C52 50 55 38 57 29C59 20 63 11 64 8ZM47 8C45 10 37 18 33 20C29 22 23 21 21 21L19 43C23 41 32 35 38 32C44 29 53 25 56 24ZM6 102C9 101 17 96 24 95C31 94 40 94 47 95C54 96 64 100 68 101L68 80C65 80 57 81 49 81C42 81 32 81 24 81C17 81 7 82 4 82Z',
  2: 'M28 36C28 34 27 25 30 22C33 19 40 17 44 18C48 19 52 22 52 26C53 29 51 33 48 38C44 43 37 49 31 55C25 61 15 69 12 75C9 81 13 87 13 90L21 90C22 89 23 89 26 85C30 82 38 75 45 69C51 63 62 59 68 50C73 41 79 25 75 16C72 8 57 1 48 0C39 -1 28 5 21 10C13 15 5 28 2 31ZM5 101C9 100 19 93 27 93C34 93 40 98 48 98C57 98 73 93 78 92L67 69C63 70 54 79 48 80C42 81 36 77 28 77C21 77 7 77 3 77Z',
  3: 'M26 33C27 30 29 20 33 18C36 15 43 16 46 18C50 19 53 23 53 26C54 28 52 30 49 33C45 35 36 39 33 40L36 52C40 51 53 53 59 47C66 42 77 28 76 20C75 13 62 3 54 0C46 -2 35 1 27 4C18 8 7 18 3 20ZM32 51C35 52 45 54 48 57C52 60 53 64 52 67C52 71 49 75 46 78C42 81 37 86 31 84C26 81 18 66 15 63L1 90C5 92 17 99 26 100C35 101 48 101 57 96C66 90 78 76 78 67C79 58 67 46 60 41C53 36 39 39 35 39Z',
  4: 'M49 -4C47 0 41 15 34 25C28 34 15 46 10 52C6 58 8 60 8 62L14 66C15 66 17 67 22 62C28 57 40 43 48 35C55 27 64 18 67 14ZM1 75C6 75 19 75 32 75C44 75 71 75 79 75L75 51C68 52 44 59 33 59C22 59 10 54 6 53ZM54 34C52 38 49 51 46 61C43 70 37 86 35 91L62 99C63 93 64 74 66 63C67 53 70 41 71 36Z',
  5: 'M23 22C27 22 38 22 47 22C57 22 76 20 82 20L73 -3C69 -2 55 5 48 6C40 7 30 2 27 2ZM20 16C19 18 17 24 14 30C12 36 5 46 4 50L28 52C28 49 30 40 31 34C33 28 34 21 35 18ZM22 51C24 50 33 47 38 47C43 48 49 53 51 56C53 59 52 64 49 68C47 72 44 82 38 81C31 81 15 67 11 64L4 93C9 94 27 103 38 101C49 99 66 88 72 78C78 68 77 50 71 42C66 34 49 30 40 31C32 31 22 41 19 43Z',
  6: 'M80 5C75 5 63 -1 54 1C45 3 34 8 26 15C18 22 10 33 6 43C2 53 -1 68 3 77C7 86 19 97 28 100C38 102 53 99 60 93C68 87 75 72 74 64C73 55 61 44 54 41C46 39 35 45 29 49C22 52 19 60 17 63L24 69C26 68 31 63 34 61C38 59 44 57 46 59C49 60 50 66 50 68C51 71 49 73 47 75C45 77 39 82 36 80C32 79 28 72 27 67C26 62 27 55 29 49C31 43 35 34 40 29C44 23 51 17 54 17C58 17 59 25 60 27Z',
  7: 'M18 36C21 34 28 26 37 23C47 21 69 23 75 23L86 1C78 2 49 5 36 7C22 8 10 10 5 10ZM63 14C60 17 50 27 44 35C38 43 32 53 27 63C23 72 18 87 16 92L45 96C45 92 45 78 48 69C50 61 56 53 60 45C65 37 71 24 73 20Z',
  8: 'M53 27C53 29 52 32 50 34C49 35 46 37 44 37C42 37 40 35 39 34C38 32 38 29 38 27C38 25 39 22 40 20C42 19 44 17 46 17C48 17 51 19 52 20C53 22 53 25 53 27ZM66 8C62 4 54 1 48 1C42 1 34 4 29 8C24 13 19 21 19 27C18 33 21 41 25 46C29 50 37 53 43 53C49 53 57 50 62 46C67 41 71 33 72 27C72 21 70 13 66 8ZM47 70C47 72 46 75 45 77C43 79 39 82 36 82C33 82 29 79 28 77C27 75 27 72 27 70C27 68 28 65 29 63C31 61 35 58 38 58C41 58 45 61 46 63C47 65 47 68 47 70ZM62 48C57 43 48 40 40 40C32 40 23 43 16 48C10 53 4 63 3 70C2 77 7 87 12 92C17 97 26 100 34 100C42 100 51 97 58 92C64 87 70 77 71 70C72 63 67 53 62 48Z',
  9: 'M0 95C5 95 17 101 26 99C35 97 46 92 54 85C62 78 70 67 74 57C78 47 81 32 77 23C73 14 61 3 52 0C42 -2 27 1 20 7C12 13 5 28 6 36C7 45 19 56 26 59C34 61 45 55 51 51C58 48 61 40 63 37L56 31C54 32 49 37 46 39C42 41 36 43 34 41C31 40 30 34 30 32C29 29 31 27 33 25C35 23 41 18 44 20C48 21 52 28 53 33C54 38 53 45 51 51C49 57 45 66 40 71C36 77 29 83 26 83C22 83 21 75 20 73Z',
};
const PAD = 10; // mjesto za obris
const TALL = 100 + 2 * PAD;
// „10” stane u gotovo isto mjesto: znamenke su mu uže i bliže
const THIN = 0.8;
const NEXT = 62 * THIN;
const wide = (n: number) => 2 * PAD + (n > 9 ? NEXT + 80 * THIN : 80);

/** Samo obris ili samo ispuna: obrisi svih brojeva stoje ispod ispuna, pa se pri promjeni žuta nijednom ne zatamni. */
const Face = memo(function Face({ n, h, rim }: { n: number; h: number; rim: boolean }) {
  const id = 'n' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width={(h * wide(n)) / TALL} height={h} viewBox={`${-PAD} ${-PAD} ${wide(n)} ${TALL}`}>
      {rim ? null : (
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFEF3A" />
            <Stop offset=".55" stopColor="#FFDE00" />
            <Stop offset="1" stopColor="#F5B800" />
          </LinearGradient>
        </Defs>
      )}
      {Array.from(String(n), (d, i) => (
        <G key={d} transform={n > 9 ? `translate(${i * NEXT} 0) scale(${THIN} 1)` : undefined}>
          {rim ? <Path d={DIGITS[d]} fill="none" stroke="#120308" strokeWidth={14} strokeLinejoin="round" /> : <Path d={DIGITS[d]} fill={`url(#${id})`} />}
        </G>
      ))}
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
    <View {...({ dataSet: { odbrojava: from } } as object)} aria-hidden style={{ width: (h * wide(from)) / TALL, height: h, marginVertical: -k }}>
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
