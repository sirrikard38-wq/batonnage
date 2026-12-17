import { useIsFocused } from 'expo-router';
import React, { useContext, useSyncExternalStore } from 'react';
import { bgState, getPeek, subPeek } from './bgState';
import { LiquidPause } from './liquid';

/**
 * Tekuće animacije u kartici koja nije odabrana (ili u skrivenom dijelu, `hidden`) miruju.
 * Odabir kartice prati samo ovaj mali omotač: sadržaj kartice se pri listanju ne slaže iznova,
 * osvježe se samo same tekućine (one koje čitaju LiquidPause).
 * Dok se „zaviruje ispod” (povratak sa stranice otvorene iznad, `tab` = naziv ove kartice), tekućine odabrane
 * kartice ožive i prije nego što kartica opet postane odabrana – povratak tako nema mrtvog trenutka.
 */
export function FocusPause({ hidden = false, tab, children }: { hidden?: boolean; tab?: string; children: React.ReactNode }) {
  const focused = useIsFocused();
  const outer = useContext(LiquidPause);
  const peek = useSyncExternalStore(subPeek, getPeek, () => false);
  const peeked = peek && tab !== undefined && bgState.tab === tab;
  return <LiquidPause.Provider value={outer || ((hidden || !focused) && !peeked)}>{children}</LiquidPause.Provider>;
}
