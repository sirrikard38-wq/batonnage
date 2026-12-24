// Glatki prijelazi među stranicama (web): stranica koja se otvara klizne zdesna i pojavi se, ona iz koje se
// odlazi izblijedi; pri povratku obratno. Animacije vodi preglednik (Web Animations), pa teku glatko i dok
// aplikacija u pozadini slaže novu stranicu. Kad natrag radi gesta samog iPhonea (koja ima svoju animaciju),
// naša se preskače. Uz „smanji pokrete” nema animacija.
import { Platform } from 'react-native';
import { systemBackJustNow } from '../logic/navGuard';
import { markOwnBack, ownBackJustNow, wakeUnder } from './edgeBack';
import { isIOS } from './swipe';

type Side = 'right' | 'left';
const IN = 'cubic-bezier(.2,.75,.25,1)';
const OUT = 'cubic-bezier(.4,0,.8,.4)';
const ID = 'bt-page';

const can = (el: HTMLElement | null | undefined): el is HTMLElement =>
  Platform.OS === 'web' && !!el && typeof el.animate === 'function' && !(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/** Makni naše prijašnje animacije s elementa (npr. zadržani izlazak), da nova krene od čistog stanja. */
export function clearAnim(el: HTMLElement | null | undefined) {
  if (Platform.OS !== 'web' || !el || !el.getAnimations) return;
  for (const a of el.getAnimations()) if (a.id === ID) a.cancel();
}

/** Stranica ulazi: pojavi se i doklizi s te strane (`wait` ms kasnije, kad na istom mjestu prvo nešto mora nestati). */
export function animIn(el: HTMLElement | null | undefined, from: Side = 'right', wait = 0) {
  clearAnim(el);
  if (!can(el)) return;
  const dx = from === 'right' ? 28 : -18;
  const a = el.animate([{ opacity: 0, transform: `translate3d(${dx}px,0,0)` }, { opacity: 1, transform: 'translate3d(0,0,0)' }], { duration: 300, easing: IN, delay: wait, fill: 'backwards' });
  a.id = ID;
}

/**
 * Stranica izlazi: izblijedi i malo se pomakne na tu stranu. Uz `hold` ostane nevidljiva i nakon kraja
 * (dok je navigacija ne makne ili je `animIn` / `clearAnim` ne vrati) – najdulje nešto više od sekunde.
 */
export function animOut(el: HTMLElement | null | undefined, to: Side = 'left', hold = false, ms = 170, easing = OUT) {
  clearAnim(el);
  if (!can(el)) return;
  const dx = to === 'right' ? 24 : -16;
  const a = el.animate([{ opacity: 1, transform: 'translate3d(0,0,0)' }, { opacity: 0, transform: `translate3d(${dx}px,0,0)` }], { duration: ms, easing, fill: hold ? 'forwards' : 'none' });
  a.id = ID;
  if (hold) window.setTimeout(() => a.cancel(), 1300);
}

/**
 * Treba li preskočiti našu animaciju povratka: iPhone je upravo sam odradio gestu natrag sa svojom animacijom,
 * ili je povratak odradila naša gesta s ruba / naš izlazak (ono ispod je tada već na ekranu, živo).
 */
export const nativeBackAnim = () => (isIOS() && systemBackJustNow()) || ownBackJustNow();

// stranica koja je trenutno na vrhu (kartice ili otvorena stranica) – ona izlazi kad se otvara nova ili ide natrag
let top: HTMLElement | null = null;
export function setTop(el: HTMLElement | null) {
  top = el;
}
/** Prije otvaranja nove stranice: trenutna odmah počne blijedjeti (pokrije vrijeme slaganja nove). */
export function leaveTop() {
  animOut(top, 'left', true);
}
// povratak bez spremnog zaslona ispod (npr. nakon ponovnog učitavanja): ono što se tek otvori mora ući glatko
let coldBackAt = -1e9;
export const coldBackJustNow = () => performance.now() - coldBackAt < 1500;
/** Natrag iz aplikacije (gumb ←, povlačenje): trenutna stranica izblijedi udesno, pa se tek onda ide natrag. */
export function backFrom(go: () => void) {
  if (!can(top)) return go();
  // zaslon ispod je već složen i iscrtan: oživi odmah (pozadina, tekućine) i pokaže se kako gornja stranica blijedi –
  // zato blijedi cijeli gornji zaslon s podlogom, ne samo njegov sadržaj (22. 12.: ispod se nije vidjelo ništa, pa je
  // prethodni zaslon na kraju iskočio)
  const screen = wakeUnder();
  if (screen) animOut(screen, 'right', true, 240, 'cubic-bezier(.4,0,.3,1)');
  else {
    animOut(top, 'right', true, 150);
    coldBackAt = performance.now();
  }
  window.setTimeout(() => {
    if (screen) markOwnBack();
    go();
  }, screen ? 225 : 130);
}
