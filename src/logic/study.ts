// Vrijeme provedeno u akademiji (lekcije i dnevni kviz): zbraja se dok je ta stranica otvorena i vidljiva,
// bez obzira na to kako se do nje došlo; sprema se uz ostale podatke.
import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { getPeek, subPeek } from '../components/bgState';
import type { Lang } from '../data/form';
import { useApp } from '../store';

/** Zbrajaj vrijeme dok je stranica na kojoj se ovo zove otvorena, odabrana i vidljiva. */
export function useStudyClock() {
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    let from = Date.now();
    // pri povratku se zaslon ispod (Podrum, na njemu je broj sekundi) vidi prije nego što se ova stranica zatvori: vrijeme se zato
    // zbroji čim se otkrivanje počne, pa je broj gotov prije nego što se vidi; ako se odustane, broji se dalje
    let leaving = false;
    const visible = () => typeof document === 'undefined' || document.visibilityState === 'visible';
    const flush = () => {
      const now = Date.now();
      // (stanka dulja od minute između dva otkucaja znači da je aplikacija spavala – to se ne broji)
      const sec = (now - from) / 1000;
      from = now;
      if (sec > 0 && sec < 60 && visible() && !leaving) useApp.getState().addStudy(sec);
    };
    const stopPeek = subPeek(() => {
      flush();
      leaving = getPeek();
    });
    const iv = setInterval(flush, 5000);
    const onVis = () => {
      if (visible()) from = Date.now();
      else {
        const sec = (Date.now() - from) / 1000;
        if (sec > 0 && sec < 60 && !leaving) useApp.getState().addStudy(sec);
      }
    };
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(iv);
      stopPeek();
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
      flush();
    };
  }, [focused]);
}

/** „1 h 24 min” / „24 min”. */
export function studyText(seconds: number, _lang: Lang): string {
  const m = Math.floor(seconds / 60);
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
}
