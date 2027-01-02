// Mekano samo-listanje stranice do elementa (npr. kotačić ili popis koji se otvori ispod polja tražilice):
// sporije i blaže od preglednikova „smooth” (koje je naglo) i oko 10 % kraće – element dođe na vidjelo, a stranica
// ne „skoči” do kraja. Prst ima prednost: čim dotakne stranicu (ili se okrene kotačić miša), listanje stane.

/** Najbliži pomični roditelj (ScrollView na webu). */
export function scrollParentOf(el: HTMLElement | null): HTMLElement | null {
  for (let p = el?.parentElement || null; p; p = p.parentElement) {
    const oy = getComputedStyle(p).overflowY;
    if (oy === 'auto' || oy === 'scroll') return p;
  }
  return null;
}

/** Gdje je vrh elementa u rasporedu, mjereno od `root` (bez pomaka i animacija koji su trenutno na zaslonu). */
export function topIn(el: HTMLElement, root: HTMLElement): number {
  let y = 0;
  for (let n: HTMLElement | null = el; n && n !== root; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
  return y;
}

/** Kako se stranica sama pomakne: koliko dugo (ms) za put od `d` px i dokle je stigla u dijelu vremena `k` (oboje 0–1). */
type Pace = { ms: (d: number) => number; at: (k: number) => number };
const BRISK: Pace = { ms: () => 720, at: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2) };
/**
 * Miran pokret za analizu (vlasnik, 2. 1. 2027.: „jako naglo to napravi i nasilno … mora biti malo otmjenija”): brzina raste
 * iz mirovanja i opet padne na nulu bez ijednog trzaja, staje dulje nego što kreće, a dulji put dulje i traje.
 */
export const CALM: Pace = { ms: (d) => 900 + 2.6 * d, at: (k) => k * k * k * (20 - 45 * k + 36 * k * k - 10 * k * k * k) };
/** Jednoliko, za dulji put koji traje točno `s` sekundi: mekano krene, putuje stalnom brzinom i mekano stane. */
export function steady(s: number): Pace {
  const up = Math.max(0.3, Math.min(0.9, s * 0.28)) / s;
  const down = Math.max(0.4, Math.min(1.1, s * 0.34)) / s;
  const v = 1 / (1 - (up + down) / 2);
  const soft = (x: number) => x * x * x * (1 - x / 2);
  return { ms: () => s * 1000, at: (k) => (k < up ? v * up * soft(k / up) : k > 1 - down ? 1 - v * down * soft((1 - k) / down) : v * (k - up / 2)) };
}

export function glideIntoView(el: HTMLElement, { margin = 20, share = 0.9 }: { margin?: number; share?: number } = {}) {
  const sc = scrollParentOf(el);
  if (!sc) return;
  const r = el.getBoundingClientRect();
  const box = sc.getBoundingClientRect();
  const top = box.top + margin;
  const bottom = box.bottom - margin;
  let d = 0;
  // ispod donjeg ruba: podigni ga (ali mu vrh ne smije otići iznad gornjeg ruba); iznad gornjeg: spusti
  if (r.bottom > bottom) d = Math.min(r.bottom - bottom, r.top - top);
  else if (r.top < top) d = r.top - top;
  glideBy(sc, d * share);
}

/**
 * Koliko `sc` treba odlistati da se element (ili samo gornjih `height` px) vidi cijeli (px; 0 = već se vidi). Računa se
 * njegovo mjesto u rasporedu (i dok onamo još klizi) i tipkovnica mobitela.
 */
export function outOfView(el: HTMLElement, sc: HTMLElement, margin = 14, height = el.offsetHeight): number {
  const box = sc.getBoundingClientRect();
  const seen = window.visualViewport;
  const end = Math.min(box.bottom, seen ? seen.offsetTop + seen.height : box.bottom) - margin;
  const top = box.top + topIn(el, sc) - sc.scrollTop;
  const above = top - (box.top + margin);
  return above < 0 ? above : Math.max(0, Math.min(above, top + height - end));
}

/** Prima li preglednik mjesto između dva piksela. Safari ga zaokruži na cijeli, pa bi se polagan pokret vidio kao trzanje. */
let exact: boolean | null = null;
function place(sc: HTMLElement, y: number) {
  const dpr = window.devicePixelRatio || 1;
  const at = Math.round(y * dpr) / dpr;
  if (exact === null && at % 1) {
    sc.scrollTop = at;
    exact = sc.scrollTop % 1 !== 0;
  }
  if (exact !== false) {
    sc.scrollTop = at;
    return;
  }
  // (ostatak do točnog mjesta: pomakne se sam dio koji se lista, koji je ionako svoj sloj)
  const whole = Math.ceil(at);
  sc.scrollTop = whole;
  sc.style.transform = whole === at ? '' : `translate3d(0,${whole - at}px,0)`;
}

/** Stranica koja se upravo sama pomiče → kako je zaustaviti. */
const gliding = new WeakMap<HTMLElement, () => void>();
const TAKEN = ['touchstart', 'mousedown', 'wheel', 'keydown'] as const;
/** Tipkanje u polje stranicu ne zaustavlja (dok se piše, ispod polja se otvara popis prijedloga). */
const typing = (e: Event) => e.type === 'keydown' && /^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement).tagName);

/** Dodir koji je stranicu upravo zaustavio samo je zaustavi: ne odabere ono što se zateklo pod prstom. */
function swallow(el: HTMLElement) {
  const ENDS = ['touchend', 'touchcancel', 'mouseup'] as const;
  const click = (e: Event) => {
    e.stopPropagation();
    e.preventDefault();
    done();
  };
  const done = () => el.removeEventListener('click', click, true);
  const up = () => {
    ENDS.forEach((name) => window.removeEventListener(name, up, true));
    setTimeout(done, 380);
  };
  el.addEventListener('click', click, true);
  ENDS.forEach((name) => window.addEventListener(name, up, true));
}

/**
 * Put koji je korisnik sam zatražio (strelica za vrh): `from` je ono što je dotaknuo. Još jedan dodir na isto mjesto put ne prekida
 * (dvaput brzo dotaknuta strelica), a dodir bilo gdje drugdje stranicu samo zaustavi.
 */
type Trip = { from: HTMLElement; step?: (y: number) => void; end?: () => void };

/** Odlistaj `sc` mekano za `by` px (prst, miš ili tipka ga odmah zaustave); vraća koliko će to trajati (ms). */
export function glideBy(sc: HTMLElement, by: number, pace: Pace = BRISK, trip?: Trip): number {
  gliding.get(sc)?.();
  const y0 = sc.scrollTop;
  // (najdalje do kraja stranice, da i ondje mekano stane, i na cijeli piksel)
  const d = Math.round(Math.max(0, Math.min(sc.scrollHeight - sc.clientHeight, y0 + by))) - y0;
  if (Math.abs(d) < 2) return 0;
  const ms = pace.ms(Math.abs(d));
  let t = 0;
  let last = 0;
  let raf = 0;
  const taken = (e: Event) => {
    if (typing(e) || trip?.from.contains(e.target as Node)) return;
    stop();
    if (trip && (e.type === 'touchstart' || e.type === 'mousedown')) swallow(sc);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    gliding.delete(sc);
    TAKEN.forEach((name) => sc.removeEventListener(name, taken));
    sc.style.transform = '';
    trip?.end?.();
  };
  const step = (now: number) => {
    // (kad mobitel zakasni sa sličicom, pokret malo pričeka umjesto da stranica preskoči)
    if (last) t += Math.min(40, Math.max(0, now - last));
    last = now;
    const k = Math.min(1, t / ms);
    const y = y0 + d * pace.at(k);
    place(sc, y);
    trip?.step?.(y);
    if (k < 1) raf = requestAnimationFrame(step);
    else stop();
  };
  gliding.set(sc, stop);
  TAKEN.forEach((name) => sc.addEventListener(name, taken, { passive: true }));
  raf = requestAnimationFrame(step);
  return ms;
}
