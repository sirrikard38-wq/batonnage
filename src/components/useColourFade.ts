import { useEffect, useRef, useState } from 'react';
import { mix } from '../theme';

/** Boja koja se ne mijenja odjednom, nego se glatko pretopi u novu (zadano 0,7 s). */
export function useColourFade(target: string, ms = 700): string {
  const [shown, setShown] = useState(target);
  const shownRef = useRef(shown);
  useEffect(() => {
    shownRef.current = shown;
  });
  useEffect(() => {
    const from = shownRef.current;
    if (from.toLowerCase() === target.toLowerCase()) return;
    let raf = 0;
    let start = 0;
    let last = 0;
    const step = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / ms);
      // (boja se pretapa u desetak koraka – svaki korak iznova boja sve što je u toj boji, pa ih ne treba više)
      if (t === 1 || now - last > 80) {
        last = now;
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        setShown(t === 1 ? target : mix(from, target, e));
      }
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return shown;
}
