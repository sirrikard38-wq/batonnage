import { useEffect } from 'react';
import { Platform } from 'react-native';

/** Koliko se nakon dodira čeka da se sadržaj složi (popis se crta u više koraka) prije nego se dno smije otpustiti. */
const SETTLE = 1000;

/**
 * Ekran ostaje gdje jest kad dodir skrati stranicu (web). Kad se popis skrati (ugašeno Javno / Privatno, filter, zatvorena
 * ploča), preglednik stranicu inače povuče prema vrhu, jer ispod nema više sadržaja. Zato se na dodir zapamti dokle ekran
 * seže i sadržaj se ne smije skratiti iznad te crte; prazan ostatak ispod popisa skida se tek listanjem prema gore, uvijek
 * ispod ruba ekrana, pa se to ne vidi.
 * `box` je omotač čije je prvo dijete okomiti popis.
 */
export function useStay(box: React.RefObject<unknown>, on: boolean) {
  useEffect(() => {
    if (!on || Platform.OS !== 'web') return;
    const sc = (box.current as HTMLElement | null)?.firstElementChild as HTMLElement | null | undefined;
    const inner = sc?.firstElementChild as HTMLElement | null | undefined;
    if (!sc || !inner) return;
    let floor = 0;
    let at = 0;
    const set = (h: number) => {
      floor = h;
      inner.style.minHeight = h ? `${h}px` : '';
    };
    const hold = () => {
      at = performance.now();
      const h = Math.floor(Math.min(sc.scrollHeight, sc.scrollTop + sc.clientHeight));
      if (h !== floor) set(h);
    };
    const release = () => {
      if (!floor || performance.now() - at < SETTLE) return;
      // (crtež s valovima u obrubu, `rub.tsx`, nije dio sadržaja)
      const last = [...inner.children].reverse().find((c) => c instanceof HTMLElement) as HTMLElement | undefined;
      const own = last ? last.offsetTop + last.offsetHeight + parseFloat(getComputedStyle(inner).paddingBottom || '0') : 0;
      if (own >= floor) return set(0);
      const h = Math.ceil(sc.scrollTop + sc.clientHeight);
      if (h < floor) set(h <= own ? 0 : h);
    };
    const evs = ['pointerdown', 'click', 'keydown', 'input'] as const;
    evs.forEach((e) => sc.addEventListener(e, hold, { capture: true, passive: true }));
    sc.addEventListener('scroll', release, { passive: true });
    return () => {
      evs.forEach((e) => sc.removeEventListener(e, hold, true));
      sc.removeEventListener('scroll', release);
      inner.style.minHeight = '';
    };
  }, [box, on]);
}
