// Povlačenje prstom na stranici otvorenoj iznad kartica (stranica vina, Škola, kviz):
// udesno = natrag na ono što ju je otvorilo (ako se nema kamo, na karticu kojoj stranica pripada); ulijevo se
// ekran samo malo pomakne i vrati na mjesto, kao magnet. Na iPhoneu povlačenje s ruba ostaje pregledniku.
import { useIsFocused } from 'expo-router';
import { useEffect, useRef } from 'react';
import { pageBack } from '../logic/nav';
import { systemBackJustNow } from '../logic/navGuard';
import { edgeBounce, EDGE, isIOS, useSwipe } from './swipe';

export function useSwipeBack() {
  const focused = useIsFocused();
  const live = useRef(focused);
  useEffect(() => {
    live.current = focused;
  });
  useSwipe(({ dx, x0 }) => {
    if (!live.current) return;
    // s ruba je na iPhoneu to gesta samog preglednika; ako je on već otišao natrag, ne ide se još jednom
    if ((isIOS() && x0 < EDGE) || systemBackJustNow()) return;
    if (dx > 0) pageBack();
    else edgeBounce(-1);
  });
}
