import { useContext, useEffect, useLayoutEffect, useRef } from 'react';
import { Platform, ViewInstance } from 'react-native';
import { liquidNow, LiquidPause, onLiquid } from './liquid';

// Jako spore tekuće crte (površine vina u popisima, lokvice započetih analiza): oblik se upisuje izravno na elemente s
// oznakom `data-wave`, bez slaganja Reacta – samo na one na zaslonu i samo dok se dio gleda.

const WEB = Platform.OS === 'web';
const SPEED = 1.21; // (vlasnik, 23. 12.: dvaput po 10 % brže od prve inačice)

/** Giba sve `[data-wave]` u `root`; `paint(element, vrijeme)` upiše oblik tog trenutka. `ids` se mijenja kad i popis. */
export function useSlowWater(root: React.RefObject<ViewInstance | null>, ids: string, paint: (h: HTMLElement, t: number) => void) {
  const paused = useContext(LiquidPause);
  // Svaki popis ima svoje vrijeme: dok se ne gleda stoji, pa na povratku nastavi točno odakle je stao (zajednički sat
  // u međuvremenu teče drugom popisu – crte bi na dolasku skočile).
  const time = useRef(0);
  // nakon svakog slaganja (novi redak, drugi redoslijed) sve je odmah u obliku ovog trenutka
  useLayoutEffect(() => {
    const el = root.current as unknown as HTMLElement | null;
    if (WEB) el?.querySelectorAll<HTMLElement>('[data-wave]').forEach((h) => paint(h, time.current));
  });
  useEffect(() => {
    const el = root.current as unknown as HTMLElement | null;
    if (!WEB || paused || !el || typeof IntersectionObserver === 'undefined') return;
    const near = new Set<HTMLElement>();
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          const h = e.target as HTMLElement;
          if (!e.isIntersecting) near.delete(h);
          else {
            near.add(h);
            paint(h, time.current);
          }
        }),
      { rootMargin: '80px 0px' },
    );
    el.querySelectorAll<HTMLElement>('[data-wave]').forEach((h) => io.observe(h));
    let last = liquidNow();
    const off = onLiquid((t) => {
      time.current += (t - last) * SPEED;
      last = t;
      near.forEach((h) => paint(h, time.current));
    });
    return () => {
      io.disconnect();
      off();
    };
  }, [root, paused, ids, paint]);
}
