// Križić povučen perom u dva poteza: „obriši”, isti svuda gdje se nešto briše ili miče (vlasnik, 26. i 27. 12.). Boja je
// nijansa pozadine Analize (~346°), samo toliko svjetlija da se vidi („više boja pozadine, ne toliko jako crveno”).
// Na dodir odmah nestane i onda se jednom brzo povuče, potez za potezom (vlasnik, 27. 12.); tek se onda ono što se briše
// glatko ugasi i skupi, pa ostatak zaslona ne skoči. Bez pokreta („manje pokreta” na uređaju, izvan preglednika) briše se odmah.
import React from 'react';
import { Platform, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { play } from './play';

const MARK = { dataSet: { krizic: '1' } } as object;
/** Prigušena vinska. (Na ispunama pune teme malo svjetlija, `useFills().cross`: inače se na njima dvostruko slabije vidi.) */
export const CROSS = '#954256';

/** `color` je za križić na ispuni: u odabranom polju tražilice taman kao slova, na gumbu pune teme `useFills().cross`. */
export function PenCross({ size = 21, color = CROSS }: { size?: number; color?: string }) {
  const p = { fill: 'none', stroke: color, strokeWidth: 2.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <View {...MARK} pointerEvents="none">
      <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
        <Path d="M5.2 5.1c4.3 3.6 9 8.9 13.4 14.1" {...p} />
        <Path d="M19 4.7C13.9 9 9 13.9 5.3 19.4" {...p} />
      </Svg>
    </View>
  );
}

const WEB = Platform.OS === 'web';
const EASE = 'ease-in-out';
// (svaki se potez povlači od–do, u ms od dodira)
const DRAW_MS = 340;
const STROKES = [
  [50, 180],
  [170, 300],
];
/** Bez pokreta: izvan preglednika, u pregledniku bez `el.animate` i uz „manje pokreta”. */
export const still = () => !WEB || typeof Element.prototype.animate !== 'function' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const strokesIn = (where: unknown): SVGPathElement[] => {
  const el = where as HTMLElement | null;
  return WEB && el?.querySelectorAll ? [...el.querySelectorAll<SVGPathElement>('[data-krizic] path')] : [];
};
const dash = (path: SVGPathElement) => {
  const len = path.getTotalLength();
  const line = { strokeDasharray: `${len} ${2 * len}`, strokeDashoffset: 0 };
  return { line, none: { ...line, strokeDashoffset: 1.04 * len } };
};

/** Povuci križić u tom gumbu iznova; vrati koliko traje (0 = bez pokreta). */
export function redraw(button: unknown): number {
  const paths = strokesIn(button);
  if (!paths.length || still()) return 0;
  paths.forEach((path, i) => {
    const { line, none } = dash(path);
    const [start, end] = STROKES[i].map((ms) => ms / DRAW_MS);
    play(path as unknown as HTMLElement, [none, { ...none, offset: start, easing: EASE }, { ...line, offset: end }, line], { duration: DRAW_MS });
  });
  return DRAW_MS;
}

/** Potezi samo nestanu, jedan za drugim (polje tražilice gasi se zajedno s križićem); `whole` ih vrati. */
export function wipe(button: unknown) {
  if (still()) return;
  strokesIn(button).forEach((path, i) => {
    const { line, none } = dash(path);
    play(path as unknown as HTMLElement, [line, none], { duration: 190, delay: 60 * i, easing: EASE, fill: 'both' });
  });
}
export function whole(where: unknown) {
  strokesIn(where).forEach((path) => path.getAnimations?.().forEach((a) => a.cancel()));
}

/** Glatko pojavi ono što je došlo na mjesto obrisanoga (može i kao `ref`). */
export function fadeIn(where: unknown) {
  const el = where as HTMLElement | null;
  if (el && typeof el.animate === 'function' && !still()) play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 340, easing: 'ease' });
}

/** Glatko ugasi ono što se nakon `GONE` ms makne sa stranice. */
export const GONE = 170;
export function fadeOut(where: unknown) {
  const el = where as HTMLElement | null | undefined;
  if (el && typeof el.animate === 'function' && !still()) play(el, [{ opacity: 1 }, { opacity: 0 }], { duration: GONE, easing: 'ease', fill: 'forwards' });
}

type Going = {
  /** Što se ugasi i skupi, zajedno sa svojim razmakom do susjeda (px); `across`: u retku, pa se skupi po širini. */
  blocks?: { el: unknown; gap?: number; across?: boolean }[];
  /** Što se samo ugasi (mjesto mu ostaje). */
  fades?: unknown[];
};
const busy = new WeakSet<object>();
/**
 * Dodir na križić: povuče se iznova, zatim se `blocks` glatko ugase i skupe, a `fades` samo ugase; tek onda dođe `done`.
 * Dodiri na isti križić dok to traje ne rade ništa. Što se ne smije izgubiti ni vratiti (slika) obriše se prije poziva,
 * a `done` samo makne ono što se na zaslonu još gasilo.
 */
export function erase(button: unknown, done: () => void, { blocks = [], fades = [] }: Going = {}) {
  const b = button as HTMLElement | null;
  if (b && busy.has(b)) return;
  const ms = redraw(b);
  if (!b || !ms) return done();
  busy.add(b);
  const end = () => void (busy.delete(b) && done());
  setTimeout(() => {
    const on = (els: unknown[]) => els.filter((x): x is HTMLElement => !!(x as HTMLElement | null)?.isConnected);
    const slow = blocks.length > 0;
    const going = on(fades).map((x) => play(x, [{ opacity: 1 }, { opacity: 0 }], { duration: slow ? 320 : 200, easing: 'ease-out', fill: 'forwards' }));
    for (const { el, gap = 0, across } of blocks) {
      for (const x of on([el])) {
        const full = across ? { width: `${x.offsetWidth}px`, marginLeft: '0px' } : { height: `${x.offsetHeight}px`, marginBottom: '0px' };
        const none = across ? { width: '0px', marginLeft: `${-gap}px` } : { height: '0px', marginBottom: `${-gap}px` };
        Object.assign(x.style, { pointerEvents: 'none', minHeight: '0px' });
        // (dok se još vidi, sjaj oko odabranog se ne smije odrezati)
        setTimeout(() => (x.style.overflow = 'hidden'), 200);
        going.push(play(x, [{ ...full, opacity: 1, easing: 'ease-out' }, { ...full, opacity: 0, offset: 0.38, easing: 'cubic-bezier(.3,.7,.25,1)' }, { ...none, opacity: 0 }], { duration: 520, fill: 'forwards' }));
      }
    }
    void Promise.allSettled(going.map((a) => a.finished)).then(end);
    // (i ako preglednik neki pokret nikad ne dovrši)
    setTimeout(end, 1500);
  }, ms - 40);
}
