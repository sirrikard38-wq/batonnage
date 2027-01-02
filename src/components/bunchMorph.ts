// Grozd napretka se pretvara u drugi (vlasnik, 1. 1. 2027.: „kao da se transformiraju jedan u drugi recimo kroz 2s od kad se klikne
// ta kategorija”). Svaka bobica otputuje na najbliže mjesto u novom grozdu i usput promijeni veličinu i oblik. Nove ispupaju iz
// najbliže stare i otputuju na svoje mjesto, a višak se na isti način vrati u najbližu koja ostaje. Peteljka i list idu s njima.
// Samo web: crta se izravno u SVG (~30 puta u sekundi, samo dok pretvorba traje), bez slaganja Reacta.
import { Berry, Cluster, outline, Pt, stemPath } from '../logic/grapes';
import { FAST, onFrames } from './frameClock';

/** Koliko pretvorba traje (ms) i koliko se bobica puni ili prazni kad se grozd ne mijenja. */
const MORPH = 2000;
const FILL = 500;
/** Koliko puna i prazna bobica „teže” mijenjaju uloge (u istim mjerama kao udaljenost). */
const SWAP = 7;

type Stem = [Pt, Pt, Pt];
/** Grozd u mjerama od svog uporišta (mjesto na kojem visi ili stoji). */
export type Shape = { berries: Berry[]; stem: Stem | null; leaf: Pt };
type Live = Berry & { full: boolean; el: SVGPathElement };
/** `lag`: koliko kasni za ostalima (0–1). `bud`: nova bobica ili višak – uz koju je (`home`), koliko je od nje (`by`) i vraća li se u nju. */
type Move = { live: Live; from: Berry; to: Berry; lag: number; bud?: { home: { x: number; y: number; r: number }; by: Pt; back: boolean } };

const ZERO: Pt[] = Array.from({ length: 8 }, () => [0, 0]);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mid = (a: Pt, b: Pt, k: number): Pt => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** Krene čim se dotakne, a stane meko. */
const soft = (v: number) => {
  const k = Math.pow(v, 0.7);
  return k * k * (3 - 2 * k);
};
/** Koliko najviše bobica kasni za ostalima. */
const LAG = 0.1;
const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** `up`: grozd stoji na svom mjestu i raste uvis, uz lijevi ili desni rub; inače visi, u sredini. */
export function shapeOf(c: Cluster | null, side: number, up?: boolean): Shape {
  if (!c) return { berries: [], stem: null, leaf: [0, 0] };
  const ox = !up ? -c.w / 2 : side < 0 ? 0 : -c.w;
  const oy = up ? -c.h : 0;
  const move = ([x, y]: Pt): Pt => [x + ox, y + oy];
  return { berries: c.berries.map((b) => ({ ...b, x: b.x + ox, y: b.y + oy })), stem: c.stem.map(move) as Stem, leaf: move([c.leaf.x, c.leaf.y]) };
}

/** Koja bobica ide kamo: ukupni put je što kraći, a puna po mogućnosti ostane puna. Vraća mjesto u `b` za svaku iz `a` (−1: višak). */
function pairs(a: Live[], b: Berry[], done: number): number[] {
  const cost = (i: number, j: number) => (j < 0 ? 0 : Math.hypot(a[i].x - b[j].x, a[i].y - b[j].y) + (a[i].full === j < done ? 0 : SWAP));
  const to = a.map(() => -1);
  const used = new Set<number>();
  const all = a.flatMap((_, i) => b.map((__, j) => [cost(i, j), i, j])).sort((p, q) => p[0] - q[0]);
  for (const [, i, j] of all) if (to[i] < 0 && !used.has(j)) { to[i] = j; used.add(j); }
  // (pohlepni izbor se popravi zamjenama dok ima što skratiti)
  for (let n = 0, more = true; more && n < 20; n++) {
    more = false;
    for (let i = 0; i < a.length; i++) {
      for (let k = i + 1; k < a.length; k++) {
        if (to[i] === to[k]) continue;
        // (kad jedna od njih odlazi, druga može uzeti njezino mjesto)
        if (cost(i, to[k]) + cost(k, to[i]) >= cost(i, to[i]) + cost(k, to[k]) - 0.01) continue;
        [to[i], to[k]] = [to[k], to[i]];
        more = true;
      }
      for (let j = 0; j < b.length; j++) {
        if (to[i] < 0 || used.has(j) || cost(i, j) >= cost(i, to[i]) - 0.01) continue;
        used.delete(to[i]);
        used.add((to[i] = j));
        more = true;
      }
    }
  }
  return to;
}

/** Točke obrisa `p` počnu na istoj strani kao one u `q` – inače bi se bobica usred pretvorbe zgužvala. */
function turned(p: Pt[], q: Pt[]): Pt[] {
  let best = 0;
  let sum = -Infinity;
  for (let k = 0; k < 8; k++) {
    const v = q.reduce((s, [x, y], i) => s + x * p[(i + k) % 8][0] + y * p[(i + k) % 8][1], 0);
    if (v > sum) [sum, best] = [v, k];
  }
  return p.map((_, i) => p[(i + best) % 8]);
}

/** Bobice na putu se ne preklapaju: razmaknu se koliko treba, a velika se zbog male jedva pomakne. */
function spread(b: { x: number; y: number; r: number }[]) {
  for (let n = 0; n < 10; n++)
    for (let i = 0; i < b.length; i++)
      for (let j = i + 1; j < b.length; j++) {
        const dx = b[j].x - b[i].x;
        const dy = b[j].y - b[i].y;
        const d = Math.hypot(dx, dy);
        const over = (b[i].r + b[j].r) * 1.05 - d;
        if (over <= 0 || d < 0.05) continue;
        const k = b[j].r ** 2 / (b[i].r ** 2 + b[j].r ** 2);
        b[i].x -= (dx / d) * over * k;
        b[i].y -= (dy / d) * over * k;
        b[j].x += (dx / d) * over * (1 - k);
        b[j].y += (dy / d) * over * (1 - k);
      }
}

/** Peteljka se prekine gdje dotakne bobicu (prazne su prozirne, pa bi se u njima vidjela). */
function cut([a, c, e]: Stem, b: { x: number; y: number; r: number }[], keep: number): Stem {
  const N = 14;
  for (let i = 3; i <= N; i++) {
    const s = i / N;
    const p = mid(mid(a, c, s), mid(c, e, s), s);
    if (!b.some((q) => q.r > 1 && Math.hypot(q.x - p[0], q.y - p[1]) < q.r)) continue;
    const k = Math.min(1, (i - 1) / N + keep);
    return [a, mid(a, c, k), mid(mid(a, c, k), mid(c, e, k), k)];
  }
  return [a, c, e];
}

/** Crta grozd u `root` (peteljka i list su već u njemu, bobice dodaje sam). */
export function makeBunch(root: SVGGElement, leafTurn: string) {
  const stem = root.querySelector('path') as SVGPathElement;
  const leaf = root.querySelector('g') as SVGGElement;
  let live: Live[] = [];
  let at: Shape = { berries: [], stem: null, leaf: [0, 0] };
  let stop: (() => void) | null = null;
  let drawn = false;

  const add = (b: Berry, full: boolean): Live => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    el.style.fillOpacity = full ? '1' : '0';
    root.appendChild(el);
    return { ...b, full, el };
  };
  const paint = (q: Live) => q.el.setAttribute('d', outline(q));
  const place = (s: Shape) => {
    at = s;
    stem.setAttribute('d', s.stem ? stemPath(s.stem) : '');
    leaf.setAttribute('transform', `translate(${s.leaf[0].toFixed(2)} ${s.leaf[1].toFixed(2)}) ${leafTurn}`);
  };
  const fade = (el: SVGElement, on: boolean, ms: number) => {
    el.style.transition = `opacity ${ms}ms ease`;
    el.style.opacity = on ? '1' : '0';
  };
  const fill = (q: Live, full: boolean, ms: number) => {
    q.el.style.transition = `fill-opacity ${ms}ms ease`;
    q.full = full;
    q.el.style.fillOpacity = full ? '1' : '0';
  };

  /** Grozd `s` s `done` punih bobica; `same`: isti grozd kao dosad (mijenja se samo koliko ih je puno). */
  const show = (s: Shape, done: number, same: boolean) => {
    const all = s.berries.length > 0 && done >= s.berries.length;
    if (same && drawn) {
      // (i usred pretvorbe: bobica na putu zna kamo ide)
      live.forEach((q, i) => i < s.berries.length && fill(q, i < done, FILL));
      fade(leaf, all, FILL);
      return;
    }
    stop?.();
    stop = null;
    if (!drawn || calm()) {
      drawn = true;
      live.forEach((q) => q.el.remove());
      live = s.berries.map((b, i) => add(b, i < done));
      live.forEach(paint);
      fade(leaf, all, 0);
      fade(stem, !!s.stem, 0);
      place(s);
      return;
    }
    const was = live;
    const to = pairs(was, s.berries, done);
    // (prazan grozd: bobice ispupaju iz peteljke i vrate se u nju)
    const tip = (at.stem ?? s.stem)?.[2] ?? [0, 0];
    const none = { x: tip[0], y: tip[1], r: 0 };
    // kojoj je bobici koja ostaje najbliže mjesto (x, y) – u starom (`end` false) ili u novom grozdu
    const near = (x: number, y: number, end: boolean) => {
      let home: { x: number; y: number; r: number } = none;
      let by: Pt = [x - none.x, y - none.y];
      let best = Infinity;
      was.forEach((q, i) => {
        if (to[i] < 0) return;
        const c = end ? s.berries[to[i]] : q;
        const d = Math.hypot(x - c.x, y - c.y);
        if (d < best) [best, home, by] = [d, q, [x - c.x, y - c.y]];
      });
      return { home, by, back: !end };
    };
    const copy = (q: Live): Berry => ({ x: q.x, y: q.y, r: q.r, p: q.p });
    const moves: Move[] = [];
    // (redoslijed kao u novom grozdu: najprije njegove bobice, pa višak)
    live = s.berries.map((b, j) => {
      const i = to.indexOf(j);
      const lag = ((j * 5) % 7) * (LAG / 6);
      if (i < 0) {
        const from = { ...b, r: 0, p: ZERO };
        const q = add(from, j < done);
        moves.push({ live: q, from, to: b, lag, bud: near(b.x, b.y, true) });
        return q;
      }
      const q = was[i];
      if (q.full !== j < done) fill(q, j < done, MORPH * 0.8);
      moves.push({ live: q, from: copy(q), to: { ...b, p: turned(b.p, q.p) }, lag });
      return q;
    });
    was.forEach((q, i) => {
      if (to[i] >= 0) return;
      live.push(q);
      moves.push({ live: q, from: copy(q), to: { x: q.x, y: q.y, r: 0, p: ZERO }, lag: 0, bud: near(q.x, q.y, false) });
    });
    const a = at;
    const b: Shape = { ...s, stem: s.stem ?? a.stem, leaf: s.stem ? s.leaf : a.leaf };
    const from = a.stem ?? b.stem;
    fade(stem, !!s.stem, MORPH / 2);
    fade(leaf, all, MORPH / 2);
    let t = 0;
    let last = 0;
    const step = (now: number) => {
      // (zastoj preglednika pretvorbu odgodi, ne preskoči; prva sličica zna nositi vrijeme malo starije od dodira)
      t = Math.min(1, t + Math.max(0, Math.min(60, last ? now - last : 16)) / MORPH);
      last = now;
      const e = soft(t);
      // na početku i na kraju grozd je točno onakav kakav je složen; razmicanje vrijedi samo na putu
      const way = Math.min(1, Math.min(t, 1 - t) * 6);
      const q = moves.map((m) => {
        const k = soft(clamp((t - m.lag) / (1 - LAG)));
        return { k, r: lerp(m.from.r, m.to.r, k), x: lerp(m.from.x, m.to.x, k), y: lerp(m.from.y, m.to.y, k) };
      });
      // pup je uz rub svoje bobice i ide s njom, a od nje se odmiče (ili joj se vraća) uvijek na istu stranu
      moves.forEach((m, i) => {
        if (!m.bud) return;
        const h = moves.findIndex((z) => z.live === m.bud?.home);
        const home = h < 0 ? m.bud.home : q[h];
        const [dx, dy] = m.bud.by;
        const d = Math.hypot(dx, dy) || 1;
        const far = lerp(home.r, d, m.bud.back ? 1 - q[i].k : q[i].k) / d;
        q[i].x = home.x + dx * far;
        q[i].y = home.y + dy * far;
      });
      const free = q.map(({ x, y, r }) => ({ x, y, r }));
      spread(free);
      moves.forEach((m, i) => {
        m.live.x = lerp(q[i].x, free[i].x, way);
        m.live.y = lerp(q[i].y, free[i].y, way);
        m.live.r = q[i].r;
        m.live.p = m.from.p.map((p, n) => mid(p, m.to.p[n], q[i].k));
        // (bobica od nule je samo točka crte, pa se crta pojavi tek kad ima što okružiti)
        m.live.el.setAttribute('opacity', clamp(m.live.r / (0.4 * Math.max(m.from.r, m.to.r))).toFixed(2));
        paint(m.live);
      });
      const line: Stem | null = from && b.stem ? [mid(from[0], b.stem[0], e), mid(from[1], b.stem[1], e), mid(from[2], b.stem[2], e)] : null;
      const here = { berries: [], stem: line, leaf: mid(a.stem ? a.leaf : b.leaf, b.leaf, e) };
      place(here);
      if (line) stem.setAttribute('d', stemPath(cut(line, moves.map((m) => m.live), 1 - way)));
      if (t < 1) return;
      stop?.();
      stop = null;
      live.splice(s.berries.length).forEach((x) => x.el.remove());
      live.forEach((x) => x.el.removeAttribute('opacity'));
      place(s);
    };
    step(performance.now());
    stop = onFrames(FAST, step);
  };
  return { show, stop: () => stop?.() };
}
