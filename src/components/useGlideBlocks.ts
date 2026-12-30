import { RefObject, useLayoutEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { outOfView, scrollParentOf, topIn } from '../logic/glide';
import { GLIDE_MS, GLIDES } from './BatonScroll';
import { play } from './play';

// Stranica analize su dijelovi jedan ispod drugoga (podaci o vinu, otvoreno polje ili kotačić, razine, čaše, vrh, kategorije).
// Kad se neki pojavi, nestane ili promijeni visinu – potvrđeni naziv dođe u vrh, otvori se kotačić, etiketa popuni podatke –
// ono ispod njega ne skoči nego glatko dođe na novo mjesto, novo se glatko pojavi, a staro na svom mjestu izblijedi (vlasnik,
// 30. 12.: „cijela aplikacija ide gore dolje, ne”). Isto vrijedi za retke označene s `row` unutar dijelova. Što se otvori mora
// se i vidjeti: ako na malom zaslonu ne stane (ili ga pokrije tipkovnica), stranica odlista do njega u istom pokretu.

/** Oznaka retka koji se unutar svog dijela stranice pomiče glatko. */
export const row = { dataSet: { red: '1' } } as object;

const EASE = 'cubic-bezier(.35,0,.2,1)';
/** Manji pomaci (zaokruživanje) ostaju kakvi jesu. */
const MIN = 2;
/** Dok se stranica tek otvara i slaže, ništa se ne vodi. */
const SETTLE = 600;
/** Ovoliko nakon otvaranja raspored se još smije složiti do kraja (ms). */
const FRESH = 80;

/** `y`: vrh dijela od vrha stranice (redak: od vrha svog dijela); ostalo je mjesto u roditelju, za ono što odlazi. */
type Spot = { y: number; top: number; left: number; width: number; parent: HTMLElement | null };
const spot = (el: HTMLElement, y: number): Spot => ({ y, top: el.offsetTop, left: el.offsetLeft, width: el.offsetWidth, parent: el.parentElement });

/** Dio kojeg više nema izblijedi na mjestu na kojem je bio (raspored ga ne broji, dodir prolazi kroz njega). */
function leave(el: HTMLElement, s: Spot, scrolled: number) {
  el.dataset.odlazi = '1';
  el.setAttribute('aria-hidden', 'true');
  Object.assign(el.style, { position: 'absolute', top: `${s.top + scrolled}px`, left: `${s.left}px`, width: `${s.width}px`, margin: '0', pointerEvents: 'none' });
  s.parent?.appendChild(el);
  const gone = () => el.remove();
  play(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: 'ease-out', fill: 'forwards' }).finished.then(gone, gone);
}

/**
 * `first` je prvi dio stranice; prate se on i sve ispod njega. `open` je ime otvorenog dijela (polja, kotačića), a `openRef` taj
 * dio. `onMove` se javi kad se nešto pomaknulo.
 */
export function useGlideBlocks(first: RefObject<unknown>, open: string | null, openRef: RefObject<unknown>, onMove: () => void) {
  const last = useRef<Map<HTMLElement, Spot> | null>(null);
  const born = useRef(0);
  const opened = useRef<{ what: string | null; t: number }>({ what: null, t: 0 });
  const moved = useRef(onMove);
  useLayoutEffect(() => {
    moved.current = onMove;
  });
  // (nakon svakog slaganja, prije iscrtavanja: staro mjesto se nikad ne vidi kao skok)
  useLayoutEffect(() => {
    const head = first.current as HTMLElement | null;
    const root = head?.parentElement;
    if (Platform.OS !== 'web' || !head || !root) return;
    // (Chrome bi inače sam odlistao stranicu za istu visinu, pa bi se to zbrojilo s našim pomakom)
    root.style.setProperty('overflow-anchor', 'none');
    const now = new Map<HTMLElement, Spot>();
    for (let el: Element | null = head; el; el = el.nextElementSibling) {
      if (!(el instanceof HTMLElement) || !el.offsetHeight || el.dataset.odlazi) continue;
      const y = topIn(el, root);
      now.set(el, spot(el, y));
      for (const r of el.querySelectorAll<HTMLElement>('[data-red]')) if (r.offsetHeight && !r.dataset.odlazi) now.set(r, spot(r, topIn(r, root) - y));
    }
    const was = last.current;
    last.current = now;
    const time = performance.now();
    if (!born.current) born.current = time;
    if (opened.current.what !== open) opened.current = { what: open, t: time };
    let scrolled = 0;
    const box = openRef.current as HTMLElement | null;
    const sc = scrollParentOf(root);
    if (sc && open && box && was && time - opened.current.t < FRESH) {
      const y0 = sc.scrollTop;
      const d = outOfView(box, sc);
      if (Math.abs(d) >= 1) sc.scrollTop = y0 + d;
      scrolled = sc.scrollTop - y0;
    }
    if (!was || time - born.current < SETTLE || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let any = false;
    for (const [el, s] of now) {
      const old = was.get(el);
      if (!old) {
        play(el, [{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1 }], { duration: GLIDE_MS, easing: 'ease-out' });
        continue;
      }
      // (retci se pomiču unutar svog dijela, a listanje pomakne cijele dijelove)
      const by = old.y - s.y + (s.parent === root ? scrolled : 0);
      if (Math.abs(by) < MIN) continue;
      any = true;
      // (zbrajaju se: ako se raspored promijeni još jednom usred pomaka, gibanje se nastavi bez trzaja)
      play(el, [{ transform: `translateY(${by}px)` }, { transform: 'translateY(0px)' }], { duration: GLIDE_MS, easing: EASE, composite: 'add' });
    }
    // (redak koji je otišao zajedno sa svojim dijelom nestaje s njim)
    for (const [el, s] of was) if (!now.has(el) && !el.parentElement && s.parent?.isConnected) leave(el, s, s.parent === root ? scrolled : 0);
    if (!any) return;
    sc?.dispatchEvent(new Event(GLIDES));
    moved.current();
  });
}
