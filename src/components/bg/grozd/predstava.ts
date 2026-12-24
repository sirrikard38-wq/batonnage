// Grozdova predstava: točke idu jedna za drugom, nasumično, i svaka se pretopi iz plesa i natrag u ples.
import { dance, G, grape, lerp, mix, seg, SIZE } from './lik';
import { LONG } from './tocke';
import { ACTS } from './tocke2';

const FADE = 0.7;
const FING = ['a0', 'a1', 'a2', 'a3', 'a4', 'b0', 'b1', 'b2', 'b3', 'b4'] as const;
/** Redoslijed se promiješa tek kad se odigraju sve; ista točka nikad ne ide dvaput zaredom (pamti se do gašenja aplikacije). */
let bag: number[] = [];
let last = -1;
function next(): number {
  if (!bag.length) {
    bag = ACTS.map((_, i) => i);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    const top = bag.length - 1;
    if (bag[top] === last) {
      const j = Math.floor(Math.random() * top);
      [bag[top], bag[j]] = [bag[j], bag[top]];
    }
  }
  last = bag.pop() as number;
  return last;
}

/** Jedna sličica točke `i` u trenutku t (0–10 s); `clock` je neprekinuto vrijeme plesa. */
export function drawAct(g: G, i: number, t: number, clock: number, fingers?: number[]) {
  const p = dance(clock);
  const base = { ...p };
  const show = ACTS[i].run(p, t);
  const k = seg(t, 0, FADE) * (1 - seg(t, LONG - FADE, LONG));
  // zakret na najbliži puni krug: na izlazu se lik ne odvrti natrag
  p.r = ((((p.r + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
  const q = mix(base, p, k);
  // prsti se ispruže i skupe glatko, i kad točka promijeni znak rukom
  if (fingers) FING.forEach((f, j) => (q[f] = fingers[j] = fingers[j] === undefined ? q[f] : lerp(fingers[j], q[f], 0.2)));
  const faded = (d?: (g: G, p: typeof q) => void) =>
    d &&
    ((c: G) => {
      c.save();
      c.globalAlpha *= k;
      d(c, q);
      c.restore();
    });
  // točke same postavljaju prozirnost (globalAlpha = …), zato se ulaz i izlaz prizora radi na zasebnom platnu
  layer(g, k, show.back);
  g.save();
  if (show.clip !== undefined) {
    g.beginPath();
    g.rect(-40, -80, SIZE + 80, show.clip + 80);
    g.clip();
  }
  grape(g, q, clock, { behind: faded(show.behind), body: faded(show.body), held: faded(show.held) });
  g.restore();
  layer(g, k, show.front);
}

let off: HTMLCanvasElement | null = null;
function layer(g: G, k: number, d?: (g: G) => void) {
  if (!d || k <= 0) return;
  if (k > 0.995) {
    g.save();
    d(g);
    g.restore();
    return;
  }
  const c = g.canvas;
  if (!off) off = document.createElement('canvas');
  if (off.width !== c.width || off.height !== c.height) {
    off.width = c.width;
    off.height = c.height;
  }
  const o = off.getContext('2d') as G;
  o.setTransform(1, 0, 0, 1, 0, 0);
  o.clearRect(0, 0, off.width, off.height);
  o.setTransform(g.getTransform());
  o.save();
  d(o);
  o.restore();
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = k;
  g.drawImage(off, 0, 0);
  g.restore();
}

/** Pokreni predstavu na platnu (kvadrat); `only` = stalno ista točka. Vraća gašenje. */
export function startShow(canvas: HTMLCanvasElement, only?: () => number): () => void {
  const g = canvas.getContext('2d') as G;
  const px = Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2.5));
  canvas.width = canvas.height = px;
  let cur = only ? only() : next();
  let from = 0;
  let clock = 0;
  const fingers: number[] = [];
  let prev = 0;
  let id = 0;
  const step = (now: number) => {
    // (nakon zastoja nastavi gdje je stalo, bez skoka)
    clock += prev ? Math.min(0.05, (now - prev) / 1000) : 0;
    prev = now;
    if (clock - from >= LONG) {
      from += LONG;
      cur = only ? only() : next();
    }
    g.setTransform(px / SIZE, 0, 0, px / SIZE, 0, 0);
    g.clearRect(0, 0, SIZE, SIZE);
    drawAct(g, cur, clock - from, clock, fingers);
    id = requestAnimationFrame(step);
  };
  id = requestAnimationFrame(step);
  return () => cancelAnimationFrame(id);
}
