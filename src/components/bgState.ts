// Zajedničko stanje živih pozadina i tekućina:
//  · `moving` – listaju li se kartice upravo sada (tada pozadine miruju, da klizanje dobije cijelu sličicu);
//  · `peek`   – „zaviruje” li se ispod otvorene stranice (povlačenje natrag s ruba, izlazak sa stranice): tada
//               ožive pozadina i tekućine zaslona koji je ispod, iako još nije odabran – pa se pri povratku
//               ništa ne mora tek pokrenuti;
//  · `tab`    – koja je kartica odabrana (i dok je iznad kartica otvorena stranica).
export const bgState = { moving: false, peek: false, tab: 'index' };
export function setBgMoving(on: boolean) {
  bgState.moving = on;
}
export function setBgTab(name: string) {
  bgState.tab = name;
}

const subs = new Set<() => void>();
let peekTimer: ReturnType<typeof setTimeout> | null = null;

/** Uključi / isključi „zavirivanje ispod”; uz `ms` se samo ugasi nakon toliko vremena (kad povratak završi). */
export function setPeek(on: boolean, ms = 0) {
  if (peekTimer) clearTimeout(peekTimer);
  peekTimer = on && ms > 0 ? setTimeout(() => setPeek(false), ms) : null;
  if (bgState.peek === on) return;
  bgState.peek = on;
  subs.forEach((f) => f());
}
export const subPeek = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
export const getPeek = () => bgState.peek;
