// Uvod pri pokretanju (staklena slova BÂTONNAGE): kartice mogu znati kad je završio – npr. da se animacija
// naslova pokrene tek kad se stvarno vidi, a ne ispod uvoda.
import { useSyncExternalStore } from 'react';

let done = 0;
const subs = new Set<() => void>();

/** Uvod je gotov (zove ga korijenski raspored). */
export function markIntroDone() {
  done += 1;
  subs.forEach((f) => f());
}

/** Koliko je puta uvod završio (0 dok traje ili ako ga nije ni bilo). */
export function useIntroDone(): number {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => {
        subs.delete(f);
      };
    },
    () => done,
    () => done,
  );
}
