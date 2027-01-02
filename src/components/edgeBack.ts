// Vlastita gesta „natrag” s lijevog ruba zaslona (iPhone).
//
// iPhoneova gesta s ruba pri povratku pokaže SLIKU prethodne stranice (snimku) i drži je još oko sekunde nakon
// puštanja – prethodni zaslon zato stoji zamrznut, a animacije krenu tek kasnije. Zato se dodir koji počne uz
// lijevi rub preuzme ovdje (preglednikova gesta tada ne kreće):
//  · na otvorenoj stranici (vino, analiza, Škola, kviz) i u otvorenoj analizi: stranica klizi za prstom, a ispod
//    nje je pravi, živi prethodni zaslon (pozadina i tekućine teku od prvog pomaka); puštanjem preko trećine
//    širine (ili brzim potezom) ide se natrag, inače se stranica vrati na mjesto;
//  · na karticama: isto povlačenje lista na karticu lijevo (to radi traka kartica).
// Kako je dodir preuzet, u tom uskom pojasu uz rub ovdje se odrade i obično skrolanje gore-dolje i dodir (klik).
//
// Isto vrijedi za DESNI rub: iPhoneova gesta s desnog ruba znači „naprijed” u povijesti, pa bi nakon povratka
// (npr. iz nove analize na popis) povlačenje prema sljedećoj kartici ponovno otvorilo ono iz čega se upravo
// izašlo. U aplikaciji „naprijed” ne postoji: dodir uz desni rub je zato također naš – na karticama lista na
// sljedeću karticu (traka kartica), u otvorenoj analizi i na stranicama lista ono što je pod prstom (kategorije – Ring.tsx,
// lekcije), a nikad ne ide naprijed u povijesti.
import { Platform } from 'react-native';
import { navGuardOn } from '../logic/navGuard';
import { setPeek } from './bgState';
import { EDGE, edgeSwipe, horizontalScroller, isGuided, isIOS, ownRightEdge, SLOP, touchClaimed } from './swipe';

export type BackLayer = {
  /** element koji klizi za prstom (cijeli gornji zaslon) */
  el: () => HTMLElement | null;
  /** pripremi (true) ili vrati kako je bilo (false) ono što je ispod; false iz pripreme = nema se što pokazati */
  reveal: (on: boolean) => boolean | void;
  /** obavi „natrag” – bez vlastite animacije (ono ispod je već na ekranu) */
  commit: () => void;
  /**
   * Sloj bez vlastite podloge (otvorena analiza iznad popisa vina – dijele istu pozadinu): umjesto da prekrije
   * ono ispod, pri povlačenju blijedi dok se ono ispod (ovaj element) pojavljuje – isti prijelaz kao na dodir.
   */
  fadeOver?: () => HTMLElement | null;
  /** Pozadina gornjeg sloja: stoji na mjestu i blijedi zajedno s prstom (ispod nje je pozadina onoga na što se vraća). */
  backdrop?: () => HTMLElement | null;
};

const layers: BackLayer[] = [];
/** Prijavi gornji sloj koji se može povući natrag; vraća odjavu. Zadnji prijavljeni je na vrhu. */
export function pushBackLayer(l: BackLayer): () => void {
  layers.push(l);
  return () => {
    const i = layers.indexOf(l);
    if (i >= 0) layers.splice(i, 1);
  };
}
const topLayer = () => (layers.length ? layers[layers.length - 1] : null);

let ownAt = -1e9;
/** Je li „natrag” upravo odradila naša gesta (ili naš izlazak sa stranice)? Tada povratak ne dobiva još jednu animaciju. */
export const ownBackJustNow = () => performance.now() - ownAt < 900;
export function markOwnBack() {
  ownAt = performance.now();
}

let on = false;
/** Pripada li dodir uz lijevi ili desni rub nama (uključeno samo na iPhoneu, izvan ugrađenog pregleda). */
export const edgeOurs = (x: number) => on && (x < EDGE || (typeof window !== 'undefined' && x > window.innerWidth - EDGE));

const still = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Makni tragove povlačenja s elementa (pomak, sjenu, prijelaz) – kad ga aplikacija sakrije ili vrati. */
export function clearEdge(el: HTMLElement | null | undefined) {
  if (!el) return;
  el.style.transition = '';
  el.style.transform = '';
  el.style.boxShadow = '';
  el.style.willChange = '';
}

/** Postavi sloj na pomak dx (px): običan sloj klizi i baca sjenu; sloj bez podloge klizi kraće i blijedi. */
function place(l: BackLayer, el: HTMLElement, dx: number, width: number) {
  const x = Math.max(0, dx);
  const under = l.fadeOver?.();
  if (under) {
    const k = Math.min(1, x / (width * 0.62));
    el.style.willChange = 'transform, opacity';
    el.style.transform = `translate3d(${(x * 0.4).toFixed(1)}px,0,0)`;
    // (gornji sloj blijedi malo prije nego što se donji pojavi – manje preklapanja dvaju tekstova)
    el.style.opacity = (1 - Math.min(1, k / 0.7)).toFixed(3);
    under.style.opacity = Math.max(0, (k - 0.25) / 0.75).toFixed(3);
    const bg = l.backdrop?.();
    if (bg) bg.style.opacity = (1 - k * k * (3 - 2 * k)).toFixed(3);
    return;
  }
  el.style.willChange = 'transform';
  el.style.boxShadow = '-18px 0 40px rgba(0,0,0,.5)';
  el.style.transform = `translate3d(${x}px,0,0)`;
}

/** Dovrši povlačenje: do kraja udesno (natrag) ili natrag na mjesto. */
function finish(l: BackLayer, el: HTMLElement, dx: number, width: number, vx: number, go: boolean) {
  const end = go ? width : 0;
  const left = Math.abs(end - dx);
  const ms = still() ? 0 : Math.round(Math.max(140, Math.min(320, left / Math.max(1.3, Math.abs(vx)))));
  const under = l.fadeOver?.();
  const bg = l.backdrop?.();
  let fired = false;
  const done = () => {
    if (fired) return;
    fired = true;
    el.style.transition = '';
    if (under) under.style.transition = '';
    if (bg) bg.style.transition = '';
    if (go) {
      // (pomak ostaje dok aplikacija ne makne ili sakrije sloj – inače bi na tren bljesnuo natrag)
      markOwnBack();
      setPeek(true, 900);
      l.commit();
    } else {
      clearEdge(el);
      l.reveal(false);
      setPeek(false);
    }
    busy = false;
  };
  if (!ms) {
    place(l, el, end, width);
    return done();
  }
  const ease = `${ms}ms cubic-bezier(.2,.8,.25,1)`;
  el.style.transition = `transform ${ease}, opacity ${ease}`;
  if (under) under.style.transition = `opacity ${ease}`;
  if (bg) bg.style.transition = `opacity ${ease}`;
  // (novi početak prijelaza)
  void el.offsetWidth;
  place(l, el, end, width);
  window.setTimeout(done, ms + 40);
}

let busy = false;

/** Najbliži predak koji se sam skrola gore-dolje. */
function scrollerY(target: EventTarget | null): HTMLElement | null {
  for (let el = target as HTMLElement | null; el && el !== document.body; el = el.parentElement) {
    const oy = getComputedStyle(el).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 2) return el;
  }
  return null;
}

let glide = 0;
/** Nakon puštanja skrolanje još malo klizi (kao i inače). */
function inertia(sc: HTMLElement, v0: number) {
  cancelAnimationFrame(glide);
  let v = v0;
  let last = performance.now();
  const step = (now: number) => {
    const dt = Math.min(40, now - last);
    last = now;
    sc.scrollTop -= v * dt;
    v *= Math.pow(0.95, dt / 16);
    if (Math.abs(v) > 0.03) glide = requestAnimationFrame(step);
  };
  if (Math.abs(v) > 0.08) glide = requestAnimationFrame(step);
}

/** Uključi gestu (jednom, pri pokretanju aplikacije). */
export function installEdgeBack() {
  if (on || Platform.OS !== 'web' || typeof window === 'undefined') return;
  if (!isIOS() || !navGuardOn()) return;
  on = true;
  ownRightEdge();
  type S = { x: number; y: number; t: number; right: boolean; start: Event; target: EventTarget | null; lock: 0 | 'h' | 'v' | 'x' | 'p'; layer: BackLayer | null; el: HTMLElement | null; sc: HTMLElement | null; ly: number; lx: number; lt: number; vx: number; vy: number };
  let s: S | null = null;
  const abort = () => {
    const st = s;
    s = null;
    if (st && st.lock === 'h' && st.layer && st.el) finish(st.layer, st.el, 0, window.innerWidth, 0, false);
  };
  const down = (e: TouchEvent) => {
    if (s) abort();
    if (e.touches.length !== 1) return;
    const p = e.touches[0];
    const right = p.clientX > window.innerWidth - EDGE;
    if ((p.clientX >= EDGE && !right) || !e.cancelable) return;
    // dodir uz rub je naš: preglednikova gesta „natrag” (sa zamrznutom slikom) ni „naprijed” ne kreće
    e.preventDefault();
    cancelAnimationFrame(glide);
    s = { x: p.clientX, y: p.clientY, t: performance.now(), right, start: e, target: e.target, lock: 0, layer: null, el: null, sc: null, ly: p.clientY, lx: p.clientX, lt: performance.now(), vx: 0, vy: 0 };
  };
  const move = (e: TouchEvent) => {
    if (!s) return;
    if (e.touches.length !== 1) return abort();
    const p = e.touches[0];
    const dx = p.clientX - s.x;
    const dy = p.clientY - s.y;
    const now = performance.now();
    if (s.lock === 0) {
      if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return;
      // (krug kategorija sam vodi svoje vodoravno povlačenje i s desnog ruba; ovdje mu ostaje samo listanje gore-dolje)
      const ring = touchClaimed(s.start);
      // (dok traje vodič kroz aplikaciju, s ruba se ne ide natrag i ne skrola)
      if (isGuided() || (ring && Math.abs(dx) > Math.abs(dy))) s.lock = 'x';
      else if (Math.abs(dx) > 1.2 * Math.abs(dy)) {
        // vodoravno: gornji sloj (stranica, otvorena analiza) klizi za prstom; na karticama to radi traka kartica
        const l = !s.right && dx > 0 && !busy && !document.querySelector('[aria-modal="true"]') ? topLayer() : null;
        const el = l ? l.el() : null;
        if (s.right && dx < 0 && topLayer()) {
          // desni rub u otvorenoj analizi ili na stranici: lista se vodoravni popis pod prstom (npr. lekcije)
          s.lock = 'p';
          s.sc = horizontalScroller(s.target);
        } else if (l && el && l.reveal(true) !== false) {
          s.lock = 'h';
          s.layer = l;
          s.el = el;
          busy = true;
          setPeek(true);
        } else s.lock = 'x';
      } else {
        s.lock = 'v';
        s.sc = scrollerY(s.target);
      }
    }
    const dt = now - s.lt;
    if (s.lock === 'v') {
      if (s.sc) s.sc.scrollTop -= p.clientY - s.ly;
      if (dt > 0) s.vy = 0.7 * ((p.clientY - s.ly) / dt) + 0.3 * s.vy;
    } else if (s.lock === 'h' && s.el && s.layer) {
      place(s.layer, s.el, dx, window.innerWidth);
      if (dt > 0) s.vx = 0.7 * ((p.clientX - s.lx) / dt) + 0.3 * s.vx;
    }
    s.ly = p.clientY;
    s.lx = p.clientX;
    s.lt = now;
  };
  const up = (e: TouchEvent) => {
    const st = s;
    s = null;
    if (!st) return;
    const p = e.changedTouches[0];
    const now = performance.now();
    const moving = now - st.lt < 90;
    if (st.lock === 0) {
      // običan dodir: klik se ovdje odradi sam (preuzeti dodir ga više ne daje)
      if (now - st.t < 700) {
        // (ikona je SVG i nema `click()`, pa klik dobije element u kojem je – inače dodir na ikonu uz rub ne bi radio ništa)
        let el = document.elementFromPoint(p.clientX, p.clientY);
        while (el && !(el instanceof HTMLElement)) el = el.parentElement;
        if (el) {
          if (el.matches('input, textarea')) el.focus();
          el.click();
        }
      }
      return;
    }
    if (st.lock === 'v') {
      if (st.sc && moving) inertia(st.sc, st.vy);
      return;
    }
    if (st.lock === 'p') {
      // povlačenje s desnog ruba ulijevo: sljedeća stranica vodoravnog popisa (ili pomak popisa koji ne staje po stranicama)
      const sc = st.sc;
      const dx = p.clientX - st.x;
      if (sc && dx < -24) {
        const paged = getComputedStyle(sc).scrollSnapType !== 'none' && getComputedStyle(sc).scrollSnapType !== '';
        sc.scrollBy({ left: paged ? sc.clientWidth : -dx * 1.6, behavior: 'smooth' });
      } else if (!sc && dx < -50) edgeSwipe(dx); // bez vodoravnog popisa: obično povlačenje ulijevo
      return;
    }
    if (st.lock === 'h' && st.layer && st.el) {
      const w = window.innerWidth;
      const dx = Math.max(0, p.clientX - st.x);
      const vx = moving ? st.vx : 0;
      const fast = vx > 0.35 && dx > 24;
      finish(st.layer, st.el, dx, w, vx, dx > w * 0.33 || fast);
    }
  };
  // (hvatanje prije svih ostalih; nije pasivno jer se dodir uz rub mora moći preuzeti)
  window.addEventListener('touchstart', down, { capture: true, passive: false });
  window.addEventListener('touchmove', move, { capture: true, passive: true });
  window.addEventListener('touchend', up, { capture: true, passive: true });
  window.addEventListener('touchcancel', abort, { capture: true, passive: true });
}

/**
 * Izlazak sa stranice bez prsta (gumb ←, povlačenje udesno po sredini): ono ispod oživi odmah, pa povratak
 * nema mrtvog trenutka. Poziva se neposredno prije nego što gornja stranica počne blijedjeti. Vraća cijeli gornji
 * zaslon (s njegovom neprozirnom podlogom) – blijedjeti mora on, inače se živi zaslon ispod ne vidi; null = ispod
 * nema ničega spremnog.
 */
export function wakeUnder(): HTMLElement | null {
  const l = topLayer();
  const el = l?.el() ?? null;
  if (!l || !el || l.reveal(true) === false) return null;
  setPeek(true, 900);
  return el;
}
