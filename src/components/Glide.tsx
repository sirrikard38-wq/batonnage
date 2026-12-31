// Dio stranice koji se mijenja na svojem mjestu, a ništa ne skoči ni u njemu ni ispod njega: djeca kliznu na novo mjesto,
// nova se upale, a visina se glatko promijeni. Dok miruje, visina je prirodna (za razliku od `Swap`), pa je smiju mijenjati i
// djeca sama – npr. redak koji se skuplja dok se briše.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Platform, StyleProp, View, ViewInstance, ViewStyle } from 'react-native';
import { GLIDE_MS } from './BatonScroll';
import { fadeIn, still } from './PenCross';
import { play } from './play';

const WEB = Platform.OS === 'web';
const MOVE = { duration: GLIDE_MS, easing: 'cubic-bezier(.35,0,.2,1)' };
/** Dug popis otvara se i zatvara malo dulje, da ono ispod njega ne projuri. */
const long = (d: number) => GLIDE_MS + Math.min(280, Math.max(0, Math.abs(d) - 300) * 0.25);
/** Manji pomaci (zaokruživanje) ostaju kakvi jesu (px). */
const MIN = 1;

/** Što se zadnje vidjelo: visina i mjesta djece. */
type Seen = { h: number; at: Map<HTMLElement, { x: number; y: number }> };
const kidsOf = (box: HTMLElement) => [...box.children].filter((x): x is HTMLElement => x instanceof HTMLElement);
const look = (el: HTMLElement, box: HTMLElement): Seen => ({ h: el.offsetHeight, at: new Map(kidsOf(box).map((x) => [x, { x: x.offsetLeft, y: x.offsetTop }])) });

export function Glide({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const outer = useRef<ViewInstance>(null);
  const inner = useRef<ViewInstance>(null);
  const seen = useRef<Seen | null>(null);
  const eye = useRef<ResizeObserver | null>(null);
  const run = useRef<{ to: number; a: Animation } | null>(null);
  // (nakon svakog slaganja, prije iscrtavanja: novi raspored se nikad ne vidi kao skok)
  useLayoutEffect(() => {
    const el = outer.current as unknown as HTMLElement | null;
    const box = inner.current as unknown as HTMLElement | null;
    if (!WEB || !el || !box || typeof ResizeObserver === 'undefined') return;
    const was = seen.current;
    const to = box.offsetHeight;
    if (was && !still()) {
      for (const [x, p] of look(el, box).at) {
        const old = was.at.get(x);
        if (!old) fadeIn(x);
        // (zbrajaju se: ako se raspored promijeni još jednom usred pomaka, gibanje se nastavi bez trzaja)
        else if (Math.abs(old.x - p.x) >= MIN || Math.abs(old.y - p.y) >= MIN) play(x, [{ transform: `translate(${old.x - p.x}px, ${old.y - p.y}px)` }, { transform: 'translate(0px, 0px)' }], { ...MOVE, composite: 'add' });
      }
      if (Math.abs(was.h - to) >= MIN && run.current?.to !== to) {
        run.current?.a.cancel();
        const now = { to, a: play(el, [{ height: `${was.h}px` }, { height: `${to}px` }], { ...MOVE, duration: long(to - was.h) }) };
        run.current = now;
        el.style.overflow = 'hidden';
        const end = () => {
          if (run.current !== now) return;
          run.current = null;
          el.style.overflow = '';
        };
        now.a.finished.then(end, end);
      }
    }
    seen.current = look(el, box);
    // raspored se mijenja i sam (veća slova, brisanje retka): uvijek se zna gdje je što zadnje bilo
    eye.current ??= new ResizeObserver(() => {
      if (outer.current && inner.current) seen.current = look(outer.current as unknown as HTMLElement, inner.current as unknown as HTMLElement);
    });
    eye.current.disconnect();
    [el, ...kidsOf(box)].forEach((x) => eye.current?.observe(x));
  });
  useEffect(() => () => eye.current?.disconnect(), []);
  return (
    <View ref={outer}>
      <View ref={inner} style={style}>{children}</View>
    </View>
  );
}

const OUT = 180;
const fade = (ms: number) => (WEB ? { transitionProperty: 'opacity', transitionDuration: `${ms}ms`, transitionTimingFunction: 'ease' } : {}) as ViewStyle;

/**
 * Sadržaj koji se zamijeni drugim: stari se ugasi, mjesto klizne na novu visinu i novi se upali. `children` dobije ono što se
 * upravo vidi (za prazno vrati null), a `onSwap` se javi čim je novi sadržaj složen.
 */
export function Change<T>({ value, children, onSwap }: { value: T; children: (shown: T) => React.ReactNode; onSwap?: (box: HTMLElement) => void }) {
  const [shown, setShown] = useState(value);
  const box = useRef<ViewInstance>(null);
  const last = useRef(shown);
  const body = children(shown);
  // (prazno se nema što gasiti: novo dolazi odmah)
  const wait = body ? OUT : 0;
  useEffect(() => {
    if (value === shown) return;
    const id = setTimeout(() => setShown(value), wait);
    return () => clearTimeout(id);
  }, [value, shown, wait]);
  useLayoutEffect(() => {
    if (last.current === shown) return;
    last.current = shown;
    if (WEB && box.current) onSwap?.(box.current as unknown as HTMLElement);
  });
  const on = value === shown && !!body;
  return (
    <Glide>
      <View ref={box} style={[{ opacity: on ? 1 : 0 }, fade(on ? 400 : OUT)]}>{body}</View>
    </Glide>
  );
}
