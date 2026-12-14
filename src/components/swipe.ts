// Povlačenje prstom lijevo-desno (web): prelazak između kartica i kategorija analize.
// Elementi koji se sami vodoravno pomiču (predlošci, čaše, stranice kategorija), polja za upis i prozori
// ne pokreću gestu. Rub zaslona prepušta se pregledniku (na iPhoneu je to „natrag”).
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

export type Swipe = { dx: number; dy: number; x0: number; width: number };

/** Jesmo li u Safariju na iPhoneu/iPadu (tamo povlačenje s ruba sam preglednik koristi za „natrag”). */
export const isIOS = () => typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent);

/** Dodir je počeo na nečemu što ima svoje vodoravno pomicanje ili upis – gesta se ne računa. */
function ownsGesture(target: EventTarget | null): boolean {
  let el = target as HTMLElement | null;
  if (!el || !el.closest) return false;
  if (el.closest('input, textarea, [aria-modal="true"], [role="dialog"], [data-noswipe]')) return true;
  for (; el && el !== document.body; el = el.parentElement) {
    const ox = getComputedStyle(el).overflowX;
    if ((ox === 'auto' || ox === 'scroll') && el.scrollWidth > el.clientWidth + 2) return true;
  }
  return false;
}

/**
 * Prati povlačenje prstom; `onSwipe` dobije pomak kad je pokret jasno vodoravan (≥ 70 px, brz).
 * Handler se čita iz reference, pa se ne mora pamtiti.
 */
export function useSwipe(onSwipe: (s: Swipe) => void) {
  const fn = useRef(onSwipe);
  useEffect(() => {
    fn.current = onSwipe;
  });
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    let start: { x: number; y: number; t: number; skip: boolean } | null = null;
    const down = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        start = null;
        return;
      }
      const p = e.touches[0];
      start = { x: p.clientX, y: p.clientY, t: Date.now(), skip: ownsGesture(e.target) };
    };
    const up = (e: TouchEvent) => {
      const s = start;
      start = null;
      if (!s || s.skip) return;
      const p = e.changedTouches[0];
      const dx = p.clientX - s.x;
      const dy = p.clientY - s.y;
      if (Math.abs(dx) < 70 || Math.abs(dx) < 1.6 * Math.abs(dy) || Date.now() - s.t > 800) return;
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
  el.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${dir * 38}px)`, offset: 0.4 }, { transform: 'translateX(0)' }], { duration: 460, easing: 'cubic-bezier(.25,.8,.35,1)' });
}

/** Je li iznad kartica otvoren ekran (stranica vina, uređivanje analize, Škola) – tada kartice ne listaju. */
export const stackedScreen = () => typeof window !== 'undefined' && /\/(vino|analiza|skola|kviz)(\/|$)/.test(window.location.pathname);
