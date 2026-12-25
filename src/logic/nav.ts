// Što „natrag” znači u aplikaciji (isto za gestu s ruba, gumb natrag na mobitelu i povlačenje prstom):
//  · otvorena stranica (vino, analiza, Škola, kviz) → tamo odakle se došlo; ako se nema kamo, na njenu karticu;
//  · kartica → kartica lijevo od nje (Podrum → Traži → Analiza);
//  · Analiza → nema natrag: ekran se samo malo pomakne i vrati, kao magnet.
import { router } from 'expo-router';
import { backFrom, leaveTop } from '../components/pageAnim';
import { edgeBounce, stackedScreen } from '../components/swipe';

/** Kartica kojoj pripada otvorena stranica (kad se nema kamo natrag, npr. nakon ponovnog učitavanja). */
function homeOf(path: string): '/' | '/trazi' | '/podrum' {
  if (/\/vino(\/|$)/.test(path)) return '/trazi';
  if (/\/analiza\/nova(\/|$)/.test(path)) return '/';
  return '/podrum';
}

let navAt = -1e9;
/**
 * Jedan korak navigacije odjednom: dvostruki dodir, dodir na dvije stvari istodobno ili dodir usred prijelaza
 * ne smije otvoriti dvije stranice ni otići dvaput natrag. Vraća true ako korak smije krenuti.
 */
export function claimNav(ms = 380): boolean {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (now - navAt < ms) return false;
  navAt = now;
  return true;
}

/** Natrag bez animacije (kad je gestu već odradio preglednik). */
export function appBack() {
  if (router.canGoBack()) router.back();
  else if (stackedScreen() && typeof window !== 'undefined') router.replace(homeOf(window.location.pathname));
  else edgeBounce(1);
}

/** Natrag s otvorene stranice (gumb ←, povlačenje prstom): stranica prvo glatko izađe. Vraća false ako drugi korak još traje. */
export function pageBack(): boolean {
  if (!claimNav()) return false;
  if (!stackedScreen()) appBack();
  else backFrom(appBack);
  return true;
}

/** Otvori stranicu iznad trenutne: trenutna odmah počne izlaziti, nova uđe zdesna. */
export function openPage(to: Parameters<typeof router.push>[0]) {
  if (!claimNav()) return;
  leaveTop();
  router.push(to);
}
