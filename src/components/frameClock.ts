// Jedan zajednički ritam za sve žive animacije (pozadine, tekućine na gumbima, vino u čaši, kotač).
// Svaka se osvježava u istoj sličici kao i ostale, pa između njih ostaju sasvim mirne sličice –
// preglednik ne mora svaku sličicu ponovno slagati i iscrtavati stranicu, i listanje ostaje glatko.

type Sub = { ms: number; fn: (now: number, slow: boolean) => void };
const subs = new Set<Sub>();
let raf = 0;
let frame = 0;
let last = 0;
// procjena trajanja jedne sličice (60 Hz = 16,7 ms; brži zasloni manje)
let period = 1000 / 60;

function loop(now: number) {
  if (last) {
    const d = now - last;
    if (d > 4 && d < 50) period += (d - period) * 0.05;
  }
  last = now;
  frame++;
  subs.forEach((s) => {
    // svaka n-ta sličica: brojevi su višekratnici jedni drugih (2, 4 …), pa se osvježavanja poklapaju
    const every = Math.max(1, Math.round(s.ms / period));
    // drugi podatak: je li ovo ujedno i sličica sporog ritma (tko miruje, može raditi samo u njima)
    if (frame % every === 0) s.fn(now, frame % Math.max(1, Math.round(SLOW / period)) === 0);
  });
  raf = subs.size ? requestAnimationFrame(loop) : 0;
}

/** Zovi `fn` otprilike svakih `ms` milisekundi, uvijek u zajedničkim sličicama; vraća odjavu. */
export function onFrames(ms: number, fn: (now: number, slow: boolean) => void): () => void {
  const s: Sub = { ms, fn };
  subs.add(s);
  if (!raf && typeof requestAnimationFrame !== 'undefined') {
    last = 0;
    raf = requestAnimationFrame(loop);
  }
  return () => {
    subs.delete(s);
  };
}

/** Ritmovi: pozadine i vino u čaši ~30 puta u sekundi, sitne tekućine na gumbima ~15 puta. */
export const FAST = 33;
export const SLOW = 66;
