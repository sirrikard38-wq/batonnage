// SAMO ZA PRIMJER „Ikona za brisanje svuda”: ista ikona svuda gdje se nešto briše ili miče – 10 (križić povučen perom) ili
// 20 (boca s križićem), s pokretima iz primjera koje je vlasnik vidio. Prekidač je izvan aplikacije (`window.__bat.ikona`).
import React, { createElement, useId, useSyncExternalStore } from 'react';
import { C } from '../theme';
import { play } from './play';

export type Koja = 10 | 20;
let koja: Koja = 10;
const subs = new Set<() => void>();
const prati = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
const daj = () => koja;
const stavi = (k: Koja) => {
  if (k === koja) return;
  koja = k;
  subs.forEach((f) => f());
};
if (typeof window !== 'undefined') {
  const w = window as unknown as { __bat?: object };
  w.__bat = { ...w.__bat, ikona: { daj, stavi } };
}

const CRVENA = '#E5565C';
/** Broj 10 kao u aplikaciji (27. 12.): malo manji i prigušene vinske boje. */
const VINSKA = '#954256';
const MANJE = 21 / 25;
const E = createElement as unknown as (tag: string, props: object, ...djeca: React.ReactNode[]) => React.ReactElement;

/** Ikona za brisanje. `boja`: jednobojno, za mjesta na obojenoj podlozi na kojoj se crvena ne vidi. */
export function Brisi({ size = 25, boja }: { size?: number; boja?: string }) {
  const k = useSyncExternalStore(prati, daj, daj);
  const id = 'boca' + useId().replace(/\W/g, '');
  // (veće ikone se smanje na mjeru iz aplikacije, a sitne uz natpise ostaju)
  const m10 = size > 21 ? Math.round(size * MANJE) : size;
  const slika = (koji: Koja, ...djeca: React.ReactNode[]) =>
    E('svg', { 'data-brisi': koji, viewBox: '0 0 24 24', width: koji === 10 ? m10 : size, height: koji === 10 ? m10 : size, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { position: 'absolute', left: koji === 10 ? (size - m10) / 2 : 0, top: koji === 10 ? (size - m10) / 2 : 0, overflow: 'visible', opacity: k === koji ? 1 : 0, transition: 'opacity .32s ease' } }, ...djeca);
  const crta = { stroke: boja || CRVENA, strokeWidth: 2.5 };
  const pero = { stroke: boja || VINSKA, strokeWidth: 2.5 };
  const KRIZ = 'M14.3 13.5l5.6 5.6M19.9 13.5l-5.6 5.6';
  // razmak oko križića (obris križića debljine 5,6). Izrez od jedne putanje, ne maska: masku Safari zna zapamtiti
  // dok se vidi samo dio ikone, pa poslije boca ostane odrezana
  const OKO_KRIZA = 'M-4-4h32v32H-4zM21.06 16.3L21.88 17.12A2.8 2.8 0 0 1 17.92 21.08L17.1 20.26L16.28 21.08A2.8 2.8 0 0 1 12.32 17.12L13.14 16.3L12.32 15.48A2.8 2.8 0 0 1 16.28 11.52L17.1 12.34L17.92 11.52A2.8 2.8 0 0 1 21.88 15.48z';
  return E(
    'span',
    { style: { display: 'block', position: 'relative', flex: 'none', width: size, height: size } },
    slika(10, E('path', { ...pero, d: 'M5.2 5.1c4.3 3.6 9 8.9 13.4 14.1' }), E('path', { ...pero, d: 'M19 4.7C13.9 9 9 13.9 5.3 19.4' })),
    slika(
      20,
      E('clipPath', { id }, E('path', { clipRule: 'evenodd', d: OKO_KRIZA })),
      E('g', { clipPath: `url(#${id})` }, E('g', { 'data-dio': 'boca', stroke: boja || C.text, strokeWidth: 1.6, style: { transformBox: 'fill-box', transformOrigin: 'center' } }, E('path', { d: 'M8.6 2.8h2.8v5.1c0 1.7 2.6 2.1 2.6 4.6v7.2a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 6 19.7v-7.2c0-2.5 2.6-2.9 2.6-4.6z' }), E('path', { d: 'M8.6 5.4h2.8M6.2 13.4h7.4v4.2H6.2z' }))),
      E('path', { ...crta, 'data-dio': 'kriz', d: KRIZ, style: { transformBox: 'fill-box', transformOrigin: 'center' } })
    )
  );
}

// 10: potezi nestanu pa se ponovno povuku, jedan za drugim (za svaki potez: nestaje od–do, crta se od–do, u ms)
const PERO = 760;
const POTEZI = [
  [0, 190, 250, 490],
  [60, 250, 470, 710],
];
// 20: križić se okrene, a boca se nagne i padne
const BOCA = 880;
const t = (x: number, y: number, r = 0, s = 1) => `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`;

const elt = (x: unknown) => x as HTMLElement | null;
const mirno = () => typeof window === 'undefined' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Ikona u tom gumbu odradi svoj pokret; vrati koliko traje (0 = bez pokreta). `kratko` je za polje koje se odmah gasi
 * zajedno s ikonom: potezi samo nestanu, a boca padne brže.
 */
export function izvedi(gumb: unknown, kratko = false): number {
  const el = elt(gumb)?.querySelector?.<HTMLElement>(`[data-brisi="${koja}"]`);
  if (!el || typeof el.animate !== 'function' || mirno()) return 0;
  if (koja === 10) {
    el.querySelectorAll('path').forEach((path, i) => {
      const len = path.getTotalLength();
      const line = { strokeDasharray: `${len} ${2 * len}`, strokeDashoffset: 0 };
      const none = { ...line, strokeDashoffset: 1.04 * len };
      const [gone, empty, start, end] = POTEZI[i].map((ms) => ms / PERO);
      const easing = 'ease-in-out';
      if (kratko) play(path as unknown as HTMLElement, [line, none], { duration: 190, delay: 60 * i, easing, fill: 'both' });
      else play(path as unknown as HTMLElement, [line, { ...line, offset: gone, easing }, { ...none, offset: empty }, { ...none, offset: start, easing }, { ...line, offset: end }, line], { duration: PERO });
    });
    return kratko ? 250 : PERO;
  }
  const brzina = kratko ? 1.8 : 1;
  const kriz = el.querySelector<HTMLElement>('[data-dio=kriz]');
  const boca = el.querySelector<HTMLElement>('[data-dio=boca]');
  if (!kriz || !boca) return 0;
  [
    play(kriz, [{ transform: t(0, 0) }, { transform: t(0, 0, 90, 1.35) }, { transform: t(0, 0, 90, 1) }], { duration: 420, easing: 'ease-in-out', fill: 'forwards' }),
    play(boca, [{ transform: t(0, 0), opacity: 1 }, { transform: t(0, 0, -4), opacity: 1, offset: 0.3 }, { transform: t(-4, 9, -38), opacity: 0 }], { duration: 620, delay: 240, easing: 'ease-in', fill: 'forwards' }),
    play(kriz, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, delay: 660, easing: 'ease-in-out', fill: 'forwards' }),
  ].forEach((a) => {
    a.playbackRate = brzina;
  });
  return BOCA / brzina;
}

/** Ikona je opet cijela (npr. „Vrati”, ponovno ispunjeno polje); `meko`: glatko se pojavi. */
export function vratiIkonu(gdje: unknown, meko = false) {
  elt(gdje)?.querySelectorAll?.<HTMLElement>('[data-brisi]').forEach((s) => {
    const dijelovi = [...s.querySelectorAll('*')].flatMap((e) => e.getAnimations?.() || []);
    if (!dijelovi.length) return;
    dijelovi.forEach((a) => a.cancel());
    if (meko && s.dataset.brisi === '20' && koja === 20) play(s, [{ opacity: 0 }, { opacity: 1 }], { duration: 340, easing: 'ease' });
  });
}

const rade = new WeakSet<HTMLElement>();
type Blok = { el: unknown; gap?: number };
/**
 * Dodir na ikonu: odradi svoj pokret, zatim se svaki `blok` glatko ugasi i skupi zajedno sa svojim razmakom `gap` do
 * susjeda (`samo`: ugasi se bez skupljanja), a `uz` se samo ugasi; pa `onda` stvarno obriše.
 */
export function obrisi(gumb: unknown, onda: () => void, { blok = [], samo, uz }: { blok?: Blok[]; samo?: boolean; uz?: unknown } = {}) {
  const b = elt(gumb);
  if (b && rade.has(b)) return;
  const ms = izvedi(b);
  if (!b || !ms) return onda();
  rade.add(b);
  setTimeout(() => {
    const y = elt(uz);
    if (y?.isConnected) play(y, [{ opacity: 1 }, { opacity: 0 }], { duration: samo ? 200 : 320, easing: 'ease-out', fill: 'forwards' });
    const gase = blok.flatMap(({ el, gap = 0 }) => {
      const x = elt(el);
      if (!x?.isConnected) return [];
      const h = x.offsetHeight;
      x.style.pointerEvents = 'none';
      if (samo) return [play(x, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' })];
      x.style.overflow = 'hidden';
      x.style.minHeight = '0px';
      const puno = { height: `${h}px`, marginBottom: '0px' };
      return [play(x, [{ ...puno, opacity: 1, easing: 'ease-out' }, { ...puno, opacity: 0, offset: 0.38, easing: 'cubic-bezier(.3,.7,.25,1)' }, { height: '0px', marginBottom: `${-gap}px`, opacity: 0 }], { duration: 520, fill: 'forwards' })];
    });
    void Promise.allSettled(gase.map((a) => a.finished)).then(() => {
      rade.delete(b);
      onda();
    });
  }, ms - 60);
}

/** Glatko pojavi ono što je došlo na mjesto obrisanog. */
export const pojavi = (gdje: unknown) => {
  const el = elt(gdje);
  if (el && !mirno()) play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 340, easing: 'ease' });
};
