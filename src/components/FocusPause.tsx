import { useIsFocused } from 'expo-router';
import React, { useContext } from 'react';
import { LiquidPause } from './liquid';

/**
 * Tekuće animacije u kartici koja nije odabrana (ili u skrivenom dijelu, `hidden`) miruju.
 * Odabir kartice prati samo ovaj mali omotač: sadržaj kartice se pri listanju ne slaže iznova,
 * osvježe se samo same tekućine (one koje čitaju LiquidPause).
 */
export function FocusPause({ hidden = false, children }: { hidden?: boolean; children: React.ReactNode }) {
  const focused = useIsFocused();
  const outer = useContext(LiquidPause);
  return <LiquidPause.Provider value={outer || hidden || !focused}>{children}</LiquidPause.Provider>;
}
