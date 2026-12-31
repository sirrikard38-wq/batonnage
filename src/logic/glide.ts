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

const GLIDE_MS = 720;
// (polagano kreće, mekano staje)
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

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

/** Odlistaj `sc` mekano za `d` px (prst ili kotačić miša ga zaustavi). */
export function glideBy(sc: HTMLElement, d: number) {
  if (Math.abs(d) < 2) return;
  const y0 = sc.scrollTop;
  const t0 = performance.now();
  let stop = false;
  const cancel = () => {
    stop = true;
  };
  sc.addEventListener('touchstart', cancel, { passive: true, once: true });
  sc.addEventListener('wheel', cancel, { passive: true, once: true });
  const step = (now: number) => {
    if (stop) return;
    const k = Math.min(1, (now - t0) / GLIDE_MS);
    sc.scrollTop = y0 + d * ease(k);
    if (k < 1) requestAnimationFrame(step);
    else {
      sc.removeEventListener('touchstart', cancel);
      sc.removeEventListener('wheel', cancel);
    }
  };
  requestAnimationFrame(step);
}
