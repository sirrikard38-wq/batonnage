// Odlazak s kartice (Analiza, Traži, Podrum) i povratak na nju:
//  · filteri, predlošci i unosi u tražilicu se NE poništavaju (ni nakon dugog izbivanja ni pri povratku u aplikaciju);
//  · kad kartica nestane s ekrana (prijelaz na drugu karticu je završio ili je aplikacija otišla u pozadinu), dobije
//    znak „skrivena” (`useTabHides`): tada se nevidljivo presloži – odabrano na početak svog reda, vodoravni nizovi
//    odlistani na početak –, pa je pri povratku sve već namješteno i preslagivanje se nikad ne vidi;
//  · nakon više od minute izbivanja s kartice (`useTabResets`) zatvori se ono što je bilo rastvoreno (popisi,
//    kotačići); odabrano ostaje.
import { useSyncExternalStore } from 'react';

/** Koliko se dugo (ms) smije biti izvan kartice, a da njezini filteri i unosi ostanu. */
export const AWAY_MS = 60_000;

const leftAt = new Map<string, number>();
const resets = new Map<string, number>();
const visits = new Map<string, number>();
const subs = new Set<() => void>();
const hides = new Map<string, number>();
// kartice s kojih se otišlo, a prijelaz još traje (još se vide)
const pendingHide = new Set<string>();
let current: string | null = null;
let settledOn: string | null = null;
const bumpHide = (tab: string) => hides.set(tab, (hides.get(tab) || 0) + 1);
const notify = () => subs.forEach((f) => f());

/** Raspored kartica se smirio: vidi se samo `shown`, sve ostale su skrivene. */
export function tabsSettled(shown: string) {
  settledOn = shown;
  let any = false;
  pendingHide.forEach((t) => {
    if (t === shown) return;
    bumpHide(t);
    any = true;
  });
  pendingHide.clear();
  if (any) notify();
}

// izlazak iz aplikacije (druga aplikacija, zaključan zaslon): i trenutna kartica je sada skrivena
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('visibilitychange', () => {
    // povratak u aplikaciju je i povratak na trenutnu karticu (npr. ukrasno slovo se tada iscrta iz praznog)
    if (document.visibilityState === 'visible') {
      if (current) visits.set(current, (visits.get(current) || 0) + 1);
      notify();
      return;
    }
    if (document.visibilityState !== 'hidden') return;
    pendingHide.forEach(bumpHide);
    pendingHide.clear();
    if (current) bumpHide(current);
    notify();
  });
}
const hooks = new Map<string, Set<() => void>>();

/** Javi promjenu kartice (s koje na koju); vraća true ako je kartica na koju se došlo poništena. */
export function tabChanged(from: string | null, to: string): boolean {
  const now = Date.now();
  current = to;
  pendingHide.delete(to);
  let hid = false;
  if (from && from !== to) {
    leftAt.set(from, now);
    // (ako je raspored već smiren na novoj kartici, stara je već skrivena)
    if (settledOn === to) {
      bumpHide(from);
      hid = true;
    } else pendingHide.add(from);
  }
  const t = leftAt.get(to);
  leftAt.delete(to);
  if (t === undefined) {
    if (hid) notify();
    return false;
  }
  const gone = now - t > AWAY_MS;
  if (gone) {
    resets.set(to, (resets.get(to) || 0) + 1);
    hooks.get(to)?.forEach((f) => f());
  }
  visits.set(to, (visits.get(to) || 0) + 1);
  notify();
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
/** Raste svaki put kad kartica nestane s ekrana (odlazak s nje ili iz aplikacije): tada se smije nevidljivo presložiti. */
export const useTabHides = (tab: string) => useSyncExternalStore(sub, () => hides.get(tab) || 0, () => 0);
