// Povlačenje prstom lijevo-desno (web): prelazak između kartica i „natrag” sa stranice (kategorije i lekcije vodi Ring.tsx).
// Elementi koji se sami vodoravno pomiču (predlošci, čaše, nazivi lekcija), polja za upis i prozori
// ne pokreću gestu. Rub zaslona prepušta se pregledniku (na iPhoneu je to „natrag”).
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { play } from './play';

export type Swipe = { dx: number; dy: number; x0: number; width: number };

/** Širina ruba zaslona (px) na kojem iPhone inače pokreće svoju gestu natrag / naprijed (aplikacija taj dodir preuzima). */
export const EDGE = 30;

/** Jesmo li u Safariju na iPhoneu/iPadu (tamo povlačenje s ruba sam preglednik koristi za „natrag”). */
export const isIOS = () => typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent);

const handlers = new Set<(s: Swipe) => void>();
let rightEdgeOwned = false;
/** Aplikacija je preuzela dodire uz desni rub (iPhone): povlačenja odande javlja sama, preko `edgeSwipe`. */
export function ownRightEdge() {
  rightEdgeOwned = true;
}
/** Povlačenje s desnog ruba ulijevo (preuzeti dodir): javi ga svima koji prate povlačenja, kao obično povlačenje. */
export function edgeSwipe(dx: number) {
  if (typeof window === 'undefined') return;
  const width = window.innerWidth;
  handlers.forEach((h) => h({ dx, dy: 0, x0: width - EDGE - 1, width }));
}

/** Najbliži element koji se sam vodoravno pomiče (popis predložaka, čaša, naziva lekcija). */
export function horizontalScroller(target: EventTarget | null): HTMLElement | null {
  for (let el = target as HTMLElement | null; el && el !== document.body; el = el.parentElement) {
    const ox = getComputedStyle(el).overflowX;
    if ((ox === 'auto' || ox === 'scroll') && el.scrollWidth > el.clientWidth + 2) return el;
  }
  return null;
}

// Vodič kroz aplikaciju (Vodic.tsx) ide korak po korak: dok traje, prst ne lista kartice ni stranice i ne vraća natrag, nego
// samo kategorije na vrhu analize (kad ih korak pokazuje)
let guided = false;
export const setGuided = (on: boolean) => {
  guided = on;
};
export const isGuided = () => guided;

/**
 * Dodir je počeo u polju u koje se upravo piše, u prozoru preko zaslona ili na nečemu označenom da se preko njega
 * ne lista. Polje za upis pripada gesti samo dok ima fokus (pomicanje pokazivača, označavanje teksta); inače se
 * preko njega lista kao preko gumba – polja tražilice zauzimaju dobar dio zaslona.
 */
function blocksSwipe(el: HTMLElement | null): boolean {
  if (!el || !el.closest) return false;
  if (guided && !el.closest('[data-savjet="vrh"]')) return true;
  if (el.closest('[aria-modal="true"], [role="dialog"], [data-noswipe]')) return true;
  const field = el.closest('input, textarea');
  return !!field && typeof document !== 'undefined' && document.activeElement === field;
}

/** Koliko px prst mora prijeći da se zna ide li vodoravno ili okomito. */
export const SLOP = 8;

// Dodiri koje je preuzeo Ring (kategorije, lekcije): ostala povlačenja (natrag, kartice, rub zaslona) ih ne računaju – osim
// ako ih na kraju niza vrati (`freeTouch`: nema dalje lekcije u smjeru prsta).
const claimed = new WeakSet<Event>();
export const claimTouch = (start: Event) => void claimed.add(start);
export const freeTouch = (start: Event) => void claimed.delete(start);
export const touchClaimed = (start: Event) => claimed.has(start);

/** Dodir je počeo na nečemu što ima svoje vodoravno pomicanje ili upis – gesta se ne računa. */
export function ownsGesture(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el || !el.closest) return false;
  if (blocksSwipe(el)) return true;
  return !!horizontalScroller(el);
}

/**
 * Prati povlačenje prstom; `onSwipe` dobije pomak kad je pokret jasno vodoravan (≥ 70 px, brz).
 * Na vodoravnom popisu (npr. nazivi lekcija) gesta pripada popisu, osim kad je popis već na kraju
 * u smjeru prsta – tada se nastavlja ovdje (npr. natrag ili „magnet”).
 * Handler se čita iz reference, pa se ne mora pamtiti.
 */
export function useSwipe(onSwipe: (s: Swipe) => void) {
  const fn = useRef(onSwipe);
  useEffect(() => {
    fn.current = onSwipe;
  });
  useEffect(() => {
    // (povlačenje s desnog ruba koje je preuzela aplikacija javlja se ovim putem – vidi edgeSwipe)
    const h = (sw: Swipe) => fn.current(sw);
    handlers.add(h);
    return () => void handlers.delete(h);
  }, []);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    let start: { ev: Event; x: number; y: number; t: number; skip: boolean; owner: HTMLElement | null; sl: number } | null = null;
    const down = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        start = null;
        return;
      }
      const p = e.touches[0];
      const el = e.target as HTMLElement | null;
      // (dodir uz desni rub koji je preuzela aplikacija javlja se zasebno, jednom – vidi edgeSwipe)
      const blocked = blocksSwipe(el) || (rightEdgeOwned && p.clientX > window.innerWidth - EDGE);
      const owner = blocked ? null : horizontalScroller(el);
      start = { ev: e, x: p.clientX, y: p.clientY, t: Date.now(), skip: blocked, owner, sl: owner ? owner.scrollLeft : 0 };
    };
    const up = (e: TouchEvent) => {
      const s = start;
      start = null;
      if (!s || s.skip || touchClaimed(s.ev)) return;
      const p = e.changedTouches[0];
      const dx = p.clientX - s.x;
      const dy = p.clientY - s.y;
      if (Math.abs(dx) < 70 || Math.abs(dx) < 1.6 * Math.abs(dy) || Date.now() - s.t > 800) return;
      if (s.owner) {
        const max = s.owner.scrollWidth - s.owner.clientWidth;
        const atStart = s.sl <= 1 && s.owner.scrollLeft <= 1;
        const atEnd = s.sl >= max - 1 && s.owner.scrollLeft >= max - 1;
        if (!((dx > 0 && atStart) || (dx < 0 && atEnd))) return;
      }
      fn.current({ dx, dy, x0: s.x, width: window.innerWidth });
    };
    const cancel = () => {
      start = null;
    };
    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchend', up, { passive: true });
    window.addEventListener('touchcancel', cancel, { passive: true });
    return () => {
      window.removeEventListener('touchstart', down);
      window.removeEventListener('touchend', up);
      window.removeEventListener('touchcancel', cancel);
    };
  }, []);
}

/** Na kraju (nema dalje): sve se pomakne ~1 cm u smjeru prsta i vrati. */
export function edgeBounce(dir: 1 | -1) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const el = document.getElementById('root');
  if (!el || !el.animate) return;
  play(el, [{ transform: 'translateX(0)' }, { transform: `translateX(${dir * 38}px)`, offset: 0.4 }, { transform: 'translateX(0)' }], { duration: 460, easing: 'cubic-bezier(.25,.8,.35,1)' });
}

/** Je li iznad kartica otvoren ekran (stranica vina, uređivanje analize, Škola) – tada kartice ne listaju. */
export const stackedScreen = () => typeof window !== 'undefined' && /\/(vino|analiza|skola|kviz)(\/|$)/.test(window.location.pathname);

export type Drag = {
  /** smije li povlačenje početi (x0 = gdje je prst dotaknuo zaslon) */
  canStart: (x0: number, width: number) => boolean;
  /** dodir uz rub koji je preuzela aplikacija (iPhone): vrijedi i preko vodoravnih popisa, jer oni tada ne skrolaju sami */
  edge?: (x0: number) => boolean;
  /** prst se pomiče vodoravno (dx u px od početka) */
  onMove: (dx: number, width: number) => void;
  /** prst je pušten; vx = brzina u px/ms (pozitivno = udesno) */
  onEnd: (dx: number, vx: number, width: number) => void;
  /**
   * Prethodni prijelaz još traje. Povlak koji tada počne ne pomiče ekran, ali se ne gubi: pusti li ga prst prije kraja, javi
   * se kroz `onLate`, a inače ekran prati prst od mjesta na kojem je bio kad je prijelaz završio (bez skoka).
   */
  gliding?: () => boolean;
  onLate?: (dx: number, vx: number, width: number) => void;
};

/**
 * Živo povlačenje (web): čim je pokret jasno vodoravan, prati prst i javlja pomak svaki pomak;
 * okomito pomicanje stranice tada stane, a pri puštanju se javi i brzina.
 */
export function useDrag(drag: Drag) {
  const fn = useRef(drag);
  useEffect(() => {
    fn.current = drag;
  });
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    let s: { x: number; y: number; lock: 0 | 1 | -1; lx: number; lt: number; vx: number; late: boolean } | null = null;
    const down = (e: TouchEvent) => {
      s = null;
      if (e.touches.length !== 1) return;
      const p = e.touches[0];
      if (touchClaimed(e) || (ownsGesture(e.target) && !fn.current.edge?.(p.clientX)) || !fn.current.canStart(p.clientX, window.innerWidth)) return;
      s = { x: p.clientX, y: p.clientY, lock: 0, lx: p.clientX, lt: performance.now(), vx: 0, late: !!fn.current.gliding?.() };
    };
    const move = (e: TouchEvent) => {
      if (!s) return;
      if (e.touches.length !== 1) return cancel();
      const p = e.touches[0];
      const dx = p.clientX - s.x;
      const dy = p.clientY - s.y;
      if (s.lock === 0) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        s.lock = Math.abs(dx) > 1.2 * Math.abs(dy) ? 1 : -1;
        if (s.lock === -1) return;
      }
      if (s.lock !== 1) return;
      if (e.cancelable) e.preventDefault();
      const now = performance.now();
      const dt = now - s.lt;
      if (dt > 0) s.vx = 0.7 * ((p.clientX - s.lx) / dt) + 0.3 * s.vx;
      s.lx = p.clientX;
      s.lt = now;
      if (s.late) {
        if (fn.current.gliding?.()) return;
        // prijelaz je upravo završio: odavde ekran prati prst (ako ga nova kartica smije pratiti)
        if (!fn.current.canStart(s.x, window.innerWidth)) s = null;
        else {
          s.late = false;
          s.x = p.clientX;
        }
        return;
      }
      fn.current.onMove(dx, window.innerWidth);
    };
    const up = (e: TouchEvent) => {
      const st = s;
      s = null;
      if (!st || st.lock !== 1) return;
      const p = e.changedTouches[0];
      // ako je prst stao prije puštanja, brzina se ne računa
      const vx = performance.now() - st.lt > 90 ? 0 : st.vx;
      if (st.late) return fn.current.onLate?.(p.clientX - st.x, vx, window.innerWidth);
      fn.current.onEnd(p.clientX - st.x, vx, window.innerWidth);
    };
    const cancel = () => {
      const st = s;
      s = null;
      if (st && st.lock === 1 && !st.late) fn.current.onEnd(0, 0, window.innerWidth);
    };
    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', up, { passive: true });
    window.addEventListener('touchcancel', cancel, { passive: true });
    return () => {
      window.removeEventListener('touchstart', down);
      window.removeEventListener('touchmove', move);
      window.removeEventListener('touchend', up);
      window.removeEventListener('touchcancel', cancel);
    };
  }, []);
}
