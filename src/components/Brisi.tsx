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
const E = createElement as unknown as (tag: string, props: object, ...djeca: React.ReactNode[]) => React.ReactElement;

/** Ikona za brisanje. `boja`: jednobojno, za mjesta na obojenoj podlozi na kojoj se crvena ne vidi. */
export function Brisi({ size = 25, boja }: { size?: number; boja?: string }) {
  const k = useSyncExternalStore(prati, daj, daj);
  const id = 'boca' + useId().replace(/\W/g, '');
  const slika = (koji: Koja, ...djeca: React.ReactNode[]) =>
    E('svg', { 'data-brisi': koji, viewBox: '0 0 24 24', width: size, height: size, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { position: 'absolute', left: 0, top: 0, overflow: 'visible', opacity: k === koji ? 1 : 0, transition: 'opacity .32s ease' } }, ...djeca);
  const crta = { stroke: boja || CRVENA, strokeWidth: 2.5 };
  const KRIZ = 'M14.3 13.5l5.6 5.6M19.9 13.5l-5.6 5.6';
  return E(
    'span',
    { style: { display: 'block', position: 'relative', flex: 'none', width: size, height: size } },
    slika(10, E('path', { ...crta, d: 'M5.2 5.1c4.3 3.6 9 8.9 13.4 14.1' }), E('path', { ...crta, d: 'M19 4.7C13.9 9 9 13.9 5.3 19.4' })),
    slika(
      20,
      E('mask', { id }, E('path', { d: 'M-4-4h32v32H-4z', fill: '#fff' }), E('path', { d: KRIZ, stroke: '#000', strokeWidth: 5.6 })),
      E('g', { mask: `url(#${id})` }, E('g', { 'data-dio': 'boca', stroke: boja || C.text, strokeWidth: 1.6, style: { transformBox: 'fill-box', transformOrigin: 'center' } }, E('path', { d: 'M8.6 2.8h2.8v5.1c0 1.7 2.6 2.1 2.6 4.6v7.2a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 6 19.7v-7.2c0-2.5 2.6-2.9 2.6-4.6z' }), E('path', { d: 'M8.6 5.4h2.8M6.2 13.4h7.4v4.2H6.2z' }))),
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
/**
 * Dodir na ikonu: odradi svoj pokret, zatim se `blok` glatko ugasi i skupi zajedno s razmakom `gap` do susjeda (`samo`:
 * ugasi se bez skupljanja), a s njim i `uz`; pa `onda` stvarno obriše.
 */
export function obrisi(gumb: unknown, onda: () => void, { blok, gap = 0, samo, uz }: { blok?: unknown; gap?: number; samo?: boolean; uz?: unknown } = {}) {
  const b = elt(gumb);
  if (b && rade.has(b)) return;
  const ms = izvedi(b);
  if (!b || !ms) return onda();
  rade.add(b);
  const kraj = () => {
    rade.delete(b);
    onda();
  };
  setTimeout(() => {
    const x = elt(blok);
    if (!x?.isConnected) return kraj();
    const h = x.offsetHeight;
    const y = elt(uz);
    if (y) play(y, [{ opacity: 1 }, { opacity: 0 }], { duration: samo ? 200 : 320, easing: 'ease-out', fill: 'forwards' });
    x.style.pointerEvents = 'none';
    if (!samo) x.style.overflow = 'hidden';
    const kadrovi: Keyframe[] = samo ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, height: `${h}px`, marginBottom: '0px', easing: 'ease-out' }, { opacity: 0, height: `${h}px`, marginBottom: '0px', offset: 0.38, easing: 'cubic-bezier(.3,.7,.25,1)' }, { opacity: 0, height: '0px', marginBottom: `${-gap}px` }];
    play(x, kadrovi, { duration: samo ? 200 : 520, fill: 'forwards' }).onfinish = kraj;
  }, ms - 60);
}

/** Glatko pojavi ono što je došlo na mjesto obrisanog. */
export const pojavi = (gdje: unknown) => {
  const el = elt(gdje);
  if (el && !mirno()) play(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 340, easing: 'ease' });
};
