// Kartice (Analiza, Traži, Podrum) pamte svoje filtere, predloške i unose u tražilicu samo nakratko:
//  · kad se s kartice ode na dulje od minute u komadu, pri povratku je sve poništeno;
//  · kraći izlazak ne poništava ništa, a brojanje kreće ispočetka pri svakom izlasku;
//  · pri svakom povratku unutar minute kartica dobije znak „vratio si se” (npr. Traži tada uključene
//    predloške premjesti na početak reda).
// Pri novom pokretanju aplikacije sve je ionako prazno (ništa od toga se ne sprema). Postavke se ne diraju.
import { useSyncExternalStore } from 'react';

/** Koliko se dugo (ms) smije biti izvan kartice, a da njezini filteri i unosi ostanu. */
export const AWAY_MS = 60_000;

const leftAt = new Map<string, number>();
const resets = new Map<string, number>();
const visits = new Map<string, number>();
const subs = new Set<() => void>();
const hooks = new Map<string, Set<() => void>>();

/** Javi promjenu kartice (s koje na koju); vraća true ako je kartica na koju se došlo poništena. */
export function tabChanged(from: string | null, to: string): boolean {
  const now = Date.now();
  if (from && from !== to) leftAt.set(from, now);
  const t = leftAt.get(to);
  leftAt.delete(to);
  if (t === undefined) return false;
  const gone = now - t > AWAY_MS;
  if (gone) {
    resets.set(to, (resets.get(to) || 0) + 1);
    hooks.get(to)?.forEach((f) => f());
  }
  visits.set(to, (visits.get(to) || 0) + 1);
  subs.forEach((f) => f());
  return gone;
}

/** Učini nešto kad se kartica poništi (npr. isprazni spremljenu tražilicu); vraća odjavu. */
export function onTabReset(tab: string, f: () => void): () => void {
  let set = hooks.get(tab);
  if (!set) hooks.set(tab, (set = new Set()));
  set.add(f);
  return () => void set.delete(f);
}

const sub = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
/** Raste svaki put kad se kartica poništi zbog duge odsutnosti. */
export const useTabResets = (tab: string) => useSyncExternalStore(sub, () => resets.get(tab) || 0, () => 0);
/** Raste pri svakom povratku na karticu (nakon odlaska s nje). */
export const useTabVisits = (tab: string) => useSyncExternalStore(sub, () => visits.get(tab) || 0, () => 0);
