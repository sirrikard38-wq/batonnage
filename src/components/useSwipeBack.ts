// Povlačenje prstom na stranici otvorenoj iznad kartica (stranica vina, Škola, kviz):
// udesno = natrag na ono što ju je otvorilo; ako natrag nema kamo (ili ulijevo), ekran se samo malo
// pomakne i vrati na mjesto, kao magnet. Na iPhoneu povlačenje s ruba ostaje pregledniku.
import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef } from 'react';
import { edgeBounce, isIOS, useSwipe } from './swipe';

export function useSwipeBack() {
  const focused = useIsFocused();
  const live = useRef(focused);
  useEffect(() => {
    live.current = focused;
  });
  useSwipe(({ dx, x0 }) => {
    if (!live.current) return;
    if (isIOS() && x0 < 24) return;
    if (dx > 0 && router.canGoBack()) router.back();
    else edgeBounce(dx > 0 ? 1 : -1);
  });
}
