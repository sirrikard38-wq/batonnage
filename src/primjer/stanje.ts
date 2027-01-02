// Primjer „Simbol akademije” (nije za main): što je na traci ispod aplikacije odabrano.
import { useSyncExternalStore } from 'react';

export type Stanje = {
  /** Koji je od deset simbola akademije. */
  simbol: string;
  /** Umjesto sitnih natpisa stoje znakovi. */
  znakovi: boolean;
};
let s: Stanje = { simbol: 'casa', znakovi: false };
const svi = new Set<() => void>();
export const stanje = () => s;
export function stavi(p: Partial<Stanje>) {
  s = { ...s, ...p };
  svi.forEach((f) => f());
}
const slusaj = (f: () => void) => {
  svi.add(f);
  return () => void svi.delete(f);
};
export const useStanje = () => useSyncExternalStore(slusaj, stanje, stanje);
