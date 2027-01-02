// Karta ispod odgovora u dnevnom kvizu: koja mjesta pokazuje, koliko svijeta stane na nju i gdje stoje nazivi.
//  · odgovori su države → zajednička karta na koju stanu sve četiri; ako su predaleko (neka bi bila premala da se prepozna),
//    četiri manje karte: na svakoj je samo ta država cijela i s obrubom, a od susjeda se vidi tek dio uz nju;
//  · odgovori su područja, otoci ili mjesta iste države → karta te države;
//  · u pitanju je područje, a odgovori su sorte ili vrste vina → karta njegove države s tim mjestom.
// Ovdje je samo računanje (bez Reacta): crta `components/Karta.tsx`, a sva pitanja odjednom provjerava
// `scripts/provjere/karta-podaci.js`.
import type { L, Lang } from '../data/form';
import { LUK, OBLIK, OKVIR, SREDINA } from '../data/karta';
import { AREA } from '../data/kvizBaza';
import { MJESTA } from '../data/mjesta';

/** Odgovor koji je mjesto: `at` je oznaka države („FR”), šireg područja („bdx”) ili „@naziv” iz `data/mjesta.ts`. */
export type Option = L & { at?: string };
/** Područje iz pitanja: ključ u `data/mjesta.ts`, naziv, država i šire područje. */
export type Spot = { key: string; name: L; land: string; area?: string };
type Ask = { options: Option[]; answer: number; spot?: Spot };

export type Pt = [number, number];
type Box = { x: number; y: number; w: number; h: number };
export type Name = Box & { lines: string[] };
/** Jedna karta: mjere su u pikselima od njezina gornjeg lijevog kuta, a obrisi u desetinkama piksela (kraći su kao cijeli brojevi). */
export type Cell = Box & {
  /** sve kopno u blizini, s granicama */
  land: string;
  /** država o kojoj je riječ, kad se ona sama ne bira */
  home?: string;
  /** mjesta koja se nude (redni broj odgovora, obris ili točka) */
  places: { k: number; d?: string; dot?: Pt; name: Name }[];
  /** područje iz pitanja: obris ili točke, šire područje oko njega i naziv */
  spot?: { d?: string; dots: Pt[]; around?: string; name?: Name };
};
export type Plan = { w: number; h: number; cells: Cell[] };

// ——— obrisi ———
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const Q = 200;
type Arc = { p: Float64Array; w: number; s: number; e: number; n: number };
let ARCS: Arc[] | null = null;
/** Svi lukovi [dužina, širina, …], raspakirani jednom (pri prvoj karti). */
function arcs(): Arc[] {
  if (ARCS) return ARCS;
  const val = new Int8Array(128);
  for (let i = 0; i < 64; i++) val[ABC.charCodeAt(i)] = i;
  ARCS = LUK.split('.').map((s) => {
    const out: number[] = [];
    let at = 0;
    const d = [0, 0];
    let k = 0;
    while (at < s.length) {
      let v = 0;
      let sh = 0;
      let b = 32;
      while (b & 32) {
        b = val[s.charCodeAt(at++)];
        v |= (b & 31) << sh;
        sh += 5;
      }
      d[k] += v & 1 ? -((v + 1) >> 1) : v >> 1;
      out.push(d[k] / Q);
      k ^= 1;
    }
    const a: Arc = { p: Float64Array.from(out), w: 999, s: 999, e: -999, n: -999 };
    for (let i = 0; i < out.length; i += 2) {
      a.w = Math.min(a.w, out[i]);
      a.e = Math.max(a.e, out[i]);
      a.s = Math.min(a.s, out[i + 1]);
      a.n = Math.max(a.n, out[i + 1]);
    }
    return a;
  });
  return ARCS;
}
const RINGS = new Map<string, number[][]>();
const rings = (id: string): number[][] => {
  let r = RINGS.get(id);
  if (!r) RINGS.set(id, (r = (OBLIK[id] || '').split(';').filter(Boolean).map((x) => x.split(',').map(Number))));
  return r;
};
const own = (i: number) => (i < 0 ? -1 - i : i);
/** Sve što čini pozadinu: države iz kviza i njihovi susjedi. */
const WORLD = Object.keys(OBLIK).filter((k) => k[0] === '~' || OKVIR[k]);

// ——— ploha ———
const R = 6371;
const RAD = Math.PI / 180;
/** Ravna karta oko svoje sredine (jednake površine): i sjeverne države imaju pravi oblik. Vraća km, y prema dolje. */
function plane(lon0: number, lat0: number) {
  const s0 = Math.sin(lat0 * RAD);
  const c0 = Math.cos(lat0 * RAD);
  return {
    to: (lon: number, lat: number): Pt => {
      const s = Math.sin(lat * RAD);
      const c = Math.cos(lat * RAD);
      const d = (lon - lon0) * RAD;
      const cd = Math.cos(d);
      const k = R * Math.sqrt(2 / Math.max(1e-9, 1 + s0 * s + c0 * c * cd));
      return [k * c * Math.sin(d), -k * (c0 * s - s0 * c * cd)];
    },
    from: (x: number, y0: number): Pt => {
      const y = -y0;
      const r = Math.hypot(x, y);
      if (r < 1e-6) return [lon0, lat0];
      const c = 2 * Math.asin(Math.min(1, r / (2 * R)));
      const sc = Math.sin(c);
      const cc = Math.cos(c);
      return [lon0 + Math.atan2(x * sc, r * c0 * cc - y * s0 * sc) / RAD, Math.asin(Math.max(-1, Math.min(1, cc * s0 + (y * sc * c0) / r))) / RAD];
    },
  };
}

type Frame = { w: number; h: number; /** px po km */ k: number; xy: (lon: number, lat: number) => Pt; see: { w: number; s: number; e: number; n: number } };
type Room = { w: number; min: number; max: number; x: number; top: number; bottom: number; /** lijevo (-1) ili desno (1) umjesto u sredini: prazan prostor ostaje na drugoj strani */ side?: number };

/** Točke po kojima se namješta okvir: glavni dio države (bez dalekih otoka i Aljaske) ili cijelo područje. */
function extent(id: string): Pt[] {
  const b = OKVIR[id];
  const out: Pt[] = [];
  for (const r of rings(id))
    for (const i of r) {
      const { p } = arcs()[own(i)];
      for (let j = 0; j < p.length; j += 2) if (!b || (p[j] >= b[0] - 0.1 && p[j] <= b[2] + 0.1 && p[j + 1] >= b[1] - 0.1 && p[j + 1] <= b[3] + 0.1)) out.push([p[j], p[j + 1]]);
    }
  return out;
}

/** Okvir u koji stanu sve točke: puna širina, visina koliko oblik traži (između `min` i `max`). */
function fit(pts: Pt[], room: Room): Frame {
  let [w, s, e, n] = [999, 999, -999, -999];
  for (const [x, y] of pts) {
    w = Math.min(w, x);
    e = Math.max(e, x);
    s = Math.min(s, y);
    n = Math.max(n, y);
  }
  const P = plane((w + e) / 2, (s + n) / 2);
  let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
  for (const [lon, lat] of pts) {
    const [x, y] = P.to(lon, lat);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const kw = (room.w - 2 * room.x) / (x1 - x0);
  const h = Math.round(Math.max(room.min, Math.min(room.max, (y1 - y0) * kw + room.top + room.bottom)));
  const k = Math.min(kw, (h - room.top - room.bottom) / (y1 - y0));
  const ox = room.w / 2 - ((x0 + x1) / 2) * k + (room.side ?? 0) * Math.max(0, (room.w - (x1 - x0) * k) / 2 - 8);
  const oy = room.top + (h - room.top - room.bottom) / 2 - ((y0 + y1) / 2) * k;
  const see = { w: 999, s: 999, e: -999, n: -999 };
  for (let i = 0; i <= 8; i++)
    for (const [x, y] of [[(room.w * i) / 8, 0], [(room.w * i) / 8, h], [0, (h * i) / 8], [room.w, (h * i) / 8]]) {
      const [lon, lat] = P.from((x - ox) / k, (y - oy) / k);
      see.w = Math.min(see.w, lon);
      see.e = Math.max(see.e, lon);
      see.s = Math.min(see.s, lat);
      see.n = Math.max(see.n, lat);
    }
  return {
    w: room.w,
    h,
    k,
    see,
    xy: (lon, lat) => {
      const [x, y] = P.to(lon, lat);
      return [x * k + ox, y * k + oy];
    },
  };
}

// ——— crtanje ———
/** Obris u desetinkama piksela, svaka točka kao pomak od prethodne. */
function draw(R: Pt[][]): string {
  let d = '';
  for (const L of R) {
    let [x, y] = [0, 0];
    L.forEach((q, j) => {
      const [nx, ny] = [Math.round(q[0] * 10), Math.round(q[1] * 10)];
      if (!j) d += `M${nx} ${ny}l`;
      else if (nx !== x || ny !== y) d += `${nx - x} ${ny - y} `;
      [x, y] = [nx, ny];
    });
    d = d.trimEnd() + 'z';
  }
  return d.replace(/ -/g, '-');
}
/** Prsten odrezan na kadar (malo šire od njega, pa se rez ne vidi). */
function clip(L: Pt[], W: number, H: number): Pt[] {
  const m = 8;
  const side = (P: Pt[], k: 0 | 1, at: number, up: boolean): Pt[] => {
    const ok = (q: Pt) => (up ? q[k] >= at : q[k] <= at);
    const out: Pt[] = [];
    P.forEach((b, i) => {
      const a = P[(i || P.length) - 1];
      if (ok(a) !== ok(b)) {
        const t = (at - a[k]) / (b[k] - a[k]);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
      if (ok(b)) out.push(b);
    });
    return out;
  };
  if (L.every((q) => q[0] >= -m && q[0] <= W + m && q[1] >= -m && q[1] <= H + m)) return L;
  return side(side(side(side(L, 0, -m, true), 0, W + m, false), 1, -m, true), 1, H + m, false);
}
/** Koliko je obris velik na karti (dulja stranica, px). */
function reach(R: Pt[][]): number {
  let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
  for (const L of R)
    for (const [x, y] of L) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  return Math.max(x1 - x0, y1 - y0);
}
/** Je li točka u obrisu (rupe se računaju). */
function within(R: Pt[][], x: number, y: number): boolean {
  let c = false;
  for (const L of R)
    for (let i = 0, j = L.length - 1; i < L.length; j = i++) {
      const [ax, ay] = L[i];
      const [bx, by] = L[j];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c;
    }
  return c;
}
/** Lukovi na jednoj karti, svaki preračunat jednom: točke bliže od 1 px preskaču se, a izvan kadra ostaju samo grube. */
function pen(f: Frame) {
  const done = new Map<number, Pt[]>();
  const A = arcs();
  const near = (i: number) => {
    const a = A[i];
    return a.w <= f.see.e && a.e >= f.see.w && a.s <= f.see.n && a.n >= f.see.s;
  };
  const line = (i: number): Pt[] => {
    let L = done.get(i);
    if (L) return L;
    L = [];
    const { p } = A[i];
    const gap = near(i) ? 1 : 24;
    let [lx, ly] = [1e9, 1e9];
    for (let j = 0; j < p.length; j += 2) {
      const q = f.xy(p[j], p[j + 1]);
      if (j === p.length - 2 || Math.abs(q[0] - lx) + Math.abs(q[1] - ly) >= gap) {
        L.push(q);
        [lx, ly] = q;
      }
    }
    done.set(i, L);
    return L;
  };
  const ring = (r: number[]): Pt[] => {
    const out: Pt[] = [];
    for (const i of r) {
      const L = line(own(i));
      const n = L.length;
      for (let j = out.length ? 1 : 0; j < n; j++) out.push(L[i < 0 ? n - 1 - j : j]);
    }
    return out;
  };
  const inside = (r: number[]) => r.some((i) => near(own(i)));
  return {
    /** Dijelovi obrisa koji se vide. */
    rings: (id: string): Pt[][] =>
      rings(id)
        .filter(inside)
        .map((r) => clip(ring(r), f.w, f.h))
        .filter((L) => L.length > 2),
  };
}

// ——— nazivi ———
export type Measure = (text: string, size: number) => number;
/** Naziv u što manje redaka (najviše tri) da stane u širinu `max`, podjednako dugih; prelama se na razmaku ili iza crtice. */
function wrap(text: string, size: number, measure: Measure, max: number): { lines: string[]; w: number; h: number } {
  const words = text.match(/[^\s-]+-?/g) || [text];
  const n = words.length;
  const row = (a: number, b: number) => words.slice(a, b).reduce((s, x) => (!s || s.endsWith('-') ? s + x : `${s} ${x}`), '');
  let best = { lines: [text], w: measure(text, size) };
  const cut = (at: number[]) => {
    const lines = [0, ...at].map((a, i) => row(a, at[i] ?? n));
    const w = Math.max(...lines.map((x) => measure(x, size)));
    if (w < best.w) best = { lines, w };
  };
  if (best.w > max) for (let i = 1; i < n; i++) cut([i]);
  if (best.w > max) for (let i = 1; i < n - 1; i++) for (let j = i + 1; j < n; j++) cut([i, j]);
  return { lines: best.lines, w: Math.ceil(best.w) + 2, h: Math.round(size * 1.22) * best.lines.length };
}
/** Jesu li dva pravokutnika bliže od `gap` (ili se preklapaju). */
const close = (a: Box, b: Box, gap: number) => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
const around = ([x, y]: Pt, r: number): Box => ({ x: x - r, y: y - r, w: 2 * r, h: 2 * r });
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

const CELL = 3;
/** Oblik na mreži od 3 px: zbrojevi od gornjeg lijevog kuta, pa se odmah zna što leži ispod bilo kojeg pravokutnika. */
type Mask = { w: number; h: number; full: Int32Array; edge: Int32Array; n: number };
function mask(R: Pt[][], W: number, H: number): Mask {
  const w = Math.ceil(W / CELL);
  const h = Math.ceil(H / CELL);
  const k = w + 1;
  const full = new Int32Array(k * (h + 1));
  const edge = new Int32Array(k * (h + 1));
  const rows: number[][] = Array.from({ length: h }, () => []);
  let n = 0;
  for (const L of R)
    for (let i = 0, j = L.length - 1; i < L.length; j = i++) {
      const [ax, ay] = L[i];
      const [bx, by] = L[j];
      const [cx, cy] = [Math.floor(ax / CELL), Math.floor(ay / CELL)];
      n++;
      if (cx >= 0 && cy >= 0 && cx < w && cy < h) edge[(cy + 1) * k + cx + 1]++;
      // gdje ova crta siječe sredine redaka mreže
      const to = Math.min(h, Math.ceil(Math.max(ay, by) / CELL - 0.5));
      for (let r = Math.max(0, Math.ceil(Math.min(ay, by) / CELL - 0.5)); r < to; r++) rows[r].push(ax + (((r + 0.5) * CELL - ay) * (bx - ax)) / (by - ay));
    }
  rows.forEach((xs, r) => {
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const to = Math.min(w, Math.ceil(xs[i + 1] / CELL - 0.5));
      for (let c = Math.max(0, Math.ceil(xs[i] / CELL - 0.5)); c < to; c++) full[(r + 1) * k + c + 1] = 1;
    }
  });
  for (const t of [full, edge])
    for (let y = 1; y <= h; y++)
      for (let x = 1, run = 0; x <= w; x++) {
        run += t[y * k + x];
        t[y * k + x] = run + t[(y - 1) * k + x];
      }
  return { w, h, full, edge, n };
}
const under = (m: Mask, t: Int32Array, b: Box): number => {
  const x0 = clamp(Math.round(b.x / CELL), 0, m.w);
  const x1 = clamp(Math.round((b.x + b.w) / CELL), 0, m.w);
  const k = m.w + 1;
  const y0 = clamp(Math.round(b.y / CELL), 0, m.h) * k;
  const y1 = clamp(Math.round((b.y + b.h) / CELL), 0, m.h) * k;
  return t[y1 + x1] - t[y0 + x1] - t[y1 + x0] + t[y0 + x0];
};
/** Koliki dio naziva leži na obliku i koliki dio njegova obrisa nestane ispod naziva. */
const cover = (m: Mask, b: Box) => Math.min(1, (under(m, m.full, b) * CELL * CELL) / (b.w * b.h));
const hides = (m: Mask, b: Box) => (m.n ? under(m, m.edge, b) / m.n : 0);

/**
 * Naziv koji treba smjestiti: sredina njegova mjesta (px), koliko je oko nje prostora i oblik; bez oblika je to točka, koja
 * mora ostati slobodna. `on` = redni broj oblika na kojem smije ležati (područje unutar svoje pokrajine).
 */
type Anchor = { at: Pt; r: number; w: number; h: number; m?: Mask; on?: number; /** ako mjesta nema, izostane */ spare?: boolean };
type Try = { b: Box; c: number };
/** Koliko se položaja svakog naziva uspoređuje s ostalima i koliko su najmanje razmaknuti (px). */
const TRIES = 48;
const APART = 9;
/**
 * Mjesta naziva: u svom obliku, a uz mali (ili točku) pored njega; što manje preko tuđeg oblika i preko obrisa, a nikad jedan
 * preko drugog, preko točke ni preko ruba. Za svaki se ocijene svi položaji na karti, a od najboljih se uzme raspored koji je
 * najbolji za sve zajedno. `taken` = mjesta koja su već zauzeta.
 */
function arrange(A: Anchor[], W: number, H: number, taken: Box[] = []): (Box | undefined)[] {
  const edge = 2;
  const spots = A.map((a, i): Try[] => {
    const all: Try[] = [];
    const [x, y] = a.at;
    const rr = a.m ? Math.min(a.r, 16) : 8;
    const add = (cx: number, cy: number, cost: number) => {
      const b = { x: clamp(cx - a.w / 2, edge, W - a.w - edge), y: clamp(cy - a.h / 2, edge, H - a.h - edge), w: a.w, h: a.h };
      if (taken.some((t) => close(b, t, 2))) return;
      let c = cost + Math.hypot(b.x + a.w / 2 - cx, b.y + a.h / 2 - cy) * 0.05;
      let own = 0;
      for (let j = 0; j < A.length; j++) {
        const o = A[j];
        if (!o.m) {
          if (close(b, around(o.at, 7), 0)) return;
        } else if (i === j) {
          own = cover(o.m, b);
          c += 0.8 * (1 - own) + 1.1 * hides(o.m, b);
        } else if (a.on !== j) {
          c += 2.6 * cover(o.m, b) + 0.5 * hides(o.m, b);
          // (sitan oblik ne smije sasvim nestati ispod tuđeg naziva)
          if (close(b, around(o.at, 4), 0)) c += 1.5;
        }
      }
      // što dalje od svojeg mjesta, to gore
      const away = Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h));
      c += (1 - own) * 0.03 * Math.max(0, away - rr - 2);
      all.push({ b, c });
    };
    if (a.m) for (const [dx, dy] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.6], [0, -0.6], [0, 1.3], [0, -1.3], [1.1, 0], [-1.1, 0]]) add(x + dx * a.r, y + dy * a.r, 0.1 * Math.hypot(dx, dy));
    // uz mjesto: desno, lijevo, iznad, ispod, pa ukoso
    for (const [dx, dy, c] of [[1, 0, 0], [-1, 0, 0.05], [0, -1, 0.1], [0, 1, 0.1], [0.8, -0.8, 0.2], [0.8, 0.8, 0.2], [-0.8, -0.8, 0.25], [-0.8, 0.8, 0.25]])
      for (const step of [2, 10]) add(x + dx * (rr + step + a.w / 2), y + dy * (rr + step + a.h / 2), (a.m ? 0.4 : 0) + c);
    for (let cy = edge + a.h / 2; cy <= H - edge - a.h / 2; cy += 7) for (let cx = edge + a.w / 2; cx <= W - edge - a.w / 2; cx += 9) add(cx, cy, 0.3 + 0.003 * Math.hypot(cx - x, cy - y));
    all.sort((p, q) => p.c - q.c);
    const best: Try[] = [];
    for (const t of all) {
      if (best.length === TRIES) break;
      if (!best.some((q) => Math.abs(q.b.x - t.b.x) + Math.abs(q.b.y - t.b.y) < APART)) best.push(t);
    }
    return best;
  });
  // (najmanje što ostali još mogu koštati: tako se loši rasporedi odbace čim se vidi da ne mogu biti najbolji)
  const rest = [...A, 0].map((_, i) => spots.slice(i).reduce((s, t) => s + (t[0]?.c ?? 0), 0));
  let least = Infinity;
  let pick: (Box | undefined)[] = [];
  const go = (i: number, cost: number, had: (Box | undefined)[]) => {
    if (cost + rest[i] >= least) return;
    if (i === A.length) {
      least = cost;
      pick = had;
      return;
    }
    for (const { b, c } of spots[i]) {
      if (cost + c + rest[i + 1] >= least) break;
      if (had.some((o) => o && close(b, o, 1))) continue;
      go(i + 1, cost + c + (had.some((o) => o && close(b, o, 4)) ? 0.3 : 0), [...had, b]);
    }
    go(i + 1, cost + (A[i].spare ? 4 : 50), [...had, undefined]);
  };
  go(0, 0, []);
  return pick;
}

/** Koliko su nazivi odmaknuti od svojih mjesta: najdalji (px), a 99 ako neki leži više na tuđem nego na svojem ili za njega nema mjesta. */
function astray(A: Anchor[], boxes: (Box | undefined)[]): number {
  return Math.max(
    0,
    ...A.map((a, i) => {
      const b = boxes[i];
      if (a.spare) return 0;
      if (!b) return 99;
      const [x, y] = a.at;
      const m = a.m;
      if (!m) return Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h)) - 8;
      const own = cover(m, b);
      if (A.some((o, j) => j !== i && !o.spare && o.m && cover(o.m, b) > own + 0.1)) return 99;
      if (own > 0.1) return 0;
      let g = 0;
      for (let t = b; g < 99 && !under(m, m.full, t) && !under(m, m.edge, t); g += CELL) t = { x: t.x - CELL, y: t.y - CELL, w: t.w + 2 * CELL, h: t.h + 2 * CELL };
      return g;
    }),
  );
}

// ——— koje pitanje dobiva koju kartu ———
/** Vinska područja iz pitanja koja su cijelo šire područje: svijetli cijelo, a ne samo točka. */
const WHOLE: Record<string, string> = { Loire: 'loi', Burgenland: 'bur', Alsace: 'als', Rioja: 'rio', Navarra: 'nav', Tasmanija: 'tas', Franken: 'fra' };
Object.entries(AREA).forEach(([id, [hr]]) => (WHOLE[hr] = id));
const shapeOf = (key: string) => (OBLIK['@' + key] ? '@' + key : WHOLE[key]);
/** Njemačka vinska područja su sva na jugozapadu: bliža karta. */
const GERMAN = ['mos', 'rhg', 'pfa', 'rhh', 'fra'];
/** Najmanja država na zajedničkoj karti (korijen iz površine, px); ispod toga svaka dobiva svoju kartu. */
const SMALL = 12;
/** Koliko naziv smije biti odmaknut od svojeg mjesta (px); ako je dalje, uzme se drugi okvir. */
const NEAR = 12;

export type Look = { lang: Lang; w: number; /** najveća visina */ max: number; /** veličina slova naziva */ size: number; measure: Measure };

export function hasMap(q: Ask): boolean {
  return !!q.spot || q.options.every((o) => o.at);
}

/** Cijela karta za jedno pitanje (null: pitanje nije o mjestu). */
export function planMap(q: Ask, o: Look): Plan | null {
  if (!hasMap(q)) return null;
  const ids = q.options.map((x) => x.at || '');
  const offered = ids.every(Boolean);
  // (u rečenici mjesto stoji u padežu – „s otoka Korčule” – a na karti piše njegov naziv)
  const text = (x: Option) => (x.at?.[0] === '@' ? x.en : x[o.lang]);
  const min = Math.min(o.max, Math.round(o.w * 0.46));
  const room: Room = { w: o.w, min, max: o.max, x: 20, top: 16, bottom: 16 };

  const nameOf = (k: number, w: number) => wrap(text(q.options[k]), o.size, o.measure, w);
  const cell = (f: Frame, x: number, y: number, ks: number[], foot: boolean, home?: string): Cell & { off: number } => {
    const P = pen(f);
    const mid = (id: string): { at: Pt; r: number } => {
      const m = SREDINA[id];
      return m ? { at: f.xy(m[0], m[1]), r: m[2] * f.k } : { at: f.xy(...MJESTA[id.slice(1)][0]), r: 0 };
    };
    const places = ks.map((k) => {
      const shape = OBLIK[ids[k]] ? P.rings(ids[k]) : undefined;
      const t = nameOf(k, foot ? f.w - 8 : Math.min(f.w * 0.34, o.size * 8.6));
      return { k, shape, t, m: mid(ids[k]) };
    });
    // područje iz pitanja (otočić koji je na ovoj karti manji od točke crta se kao točka)
    const s = q.spot && (!offered || ks.includes(q.answer)) ? q.spot : undefined;
    const whole = s && shapeOf(s.key);
    const all = whole ? P.rings(whole) : undefined;
    const shape = all && reach(all) >= 10 ? all : undefined;
    const dots = s && !shape ? MJESTA[s.key].map((p) => f.xy(...p)) : [];
    // njegov naziv: onaj koji već piše na karti ne ponavlja se, a ako za njega nema mjesta, izostane
    const label = s?.name[o.lang] ?? '';
    const t = s && !places.some((p) => text(q.options[p.k]) === label) ? wrap(label, o.size, o.measure, Math.min(f.w * 0.5, o.size * 9.5)) : undefined;

    // Na maloj karti naziv stoji ispod države. Mjesto za naziv područja čuva se i prije nego što se on pojavi.
    const below = foot ? places.map((p) => ({ x: (f.w - p.t.w) / 2, y: f.h - p.t.h, w: p.t.w, h: p.t.h })) : [];
    const anchors: Anchor[] = foot ? [] : places.map((p) => ({ at: p.m.at, r: p.m.r, w: p.t.w, h: p.t.h, m: p.shape && mask(p.shape, f.w, f.h) }));
    if (t) anchors.push({ ...(shape && whole ? mid(whole) : { at: dots[0], r: 0 }), w: t.w, h: t.h, m: shape && mask(shape, f.w, f.h), on: ks.indexOf(q.answer), spare: true });
    const boxes = [...below, ...arrange(anchors, f.w, f.h, [...below, ...(t ? dots.slice(1) : dots).map((d) => around(d, 7))])];
    const wide = s && !offered ? s.area || areaAt(s.land, MJESTA[s.key][0]) : undefined;
    const name = t && boxes[places.length];
    return {
      off: foot ? 0 : astray(anchors, boxes),
      x,
      y,
      w: f.w,
      h: f.h,
      land: draw(WORLD.flatMap(P.rings)),
      home: home && draw(P.rings(home)),
      places: places.map((p, i) => ({ k: p.k, d: p.shape && draw(p.shape), dot: p.shape ? undefined : p.m.at, name: { ...(boxes[i] || { x: 0, y: 0, w: p.t.w, h: p.t.h }), lines: p.t.lines } })),
      spot: s && { d: shape && draw(shape), dots, around: wide && wide !== whole ? draw(P.rings(wide)) : undefined, name: name ? { ...name, lines: t.lines } : undefined },
    };
  };

  /** Prvi okvir na kojem svaki naziv stoji uz svoje mjesto; ako takvog nema, onaj na kojem su najbliže. */
  const first = (rooms: [Pt[], Room][], home?: string) => {
    let best: ReturnType<typeof cell> | undefined;
    for (const [pts, r] of rooms) {
      const c = cell(fit(pts, r), 0, 0, ids.map((_, k) => k), false, home);
      if (!best || c.off < best.off) best = c;
      if (best.off <= NEAR) break;
    }
    return best!;
  };
  const sides = (pts: Pt[]): [Pt[], Room][] => [0, -1, 1].map((side) => [pts, { ...room, side }]);

  if (offered) {
    const pts = ids.flatMap(extent);
    // daleko otočje koje je baš u pitanju (Madeira) mora biti na karti od početka
    if (q.spot) pts.push(...MJESTA[q.spot.key]);
    // područja, otoci i mjesta iste države: karta te države, a ako su na njoj prestisnuti (istok Austrije), karta samo tog dijela
    const land = Object.keys(OKVIR).find((k) => ids.every((id) => areaLand(id) === k));
    if (land) {
      const c = first([[land === 'DE' ? GERMAN.flatMap(extent) : extent(land), room], ...sides(pts)], land);
      return { w: o.w, h: c.h, cells: [c] };
    }
    if (Math.min(...ids.map(size)) * fit(pts, room).k >= SMALL) {
      const c = first(sides(pts));
      if (c.off <= NEAR) return { w: o.w, h: c.h, cells: [c] };
    }
    // četiri manje karte, dvije po dvije
    const gap = 10;
    const w = Math.floor((o.w - gap) / 2);
    const h = Math.floor((Math.min(o.max, o.w * 0.72) - gap) / 2);
    const cells = ids.map((id, k) => {
      const own1 = extent(id);
      if (q.spot && k === q.answer) own1.push(...MJESTA[q.spot.key]);
      return cell(fit(own1, { w, min: h, max: h, x: 16, top: 9, bottom: nameOf(k, w - 8).h + 6 }), (k % 2) * (w + gap), Math.floor(k / 2) * (h + gap), [k], true);
    });
    return { w: o.w, h: 2 * h + gap, cells };
  }
  const s = q.spot!;
  const pts = extent(s.land);
  pts.push(...MJESTA[s.key]);
  const f = fit(pts, room);
  return { w: o.w, h: f.h, cells: [cell(f, 0, 0, [], false, s.land)] };
}

const AREAS: Record<string, string> = Object.fromEntries(
  Object.entries({ FR: 'bdx bou bea rho loi cha pro lan swf jur cor als', IT: 'pie tos ven fvg taa lom emr mar umb laz abr cam pug cal sic sar lig', ES: 'cyl gal cat and ara mur val clm rio nav', DE: GERMAN.join(' '), AT: 'noe bur ste', US: 'ca or wa ny', AU: 'sa vic nsw waa tas', NZ: 'nth sth', AR: 'men', HR: 'sla brg ist dal', SI: 'pri pod pos' }).flatMap(([land, list]) => list.split(' ').map((a) => [a, land])),
);
/** Država odgovora koji nije država (otoci i mjesta koji se nude svi su u Hrvatskoj). */
export const areaLand = (id: string): string | undefined => (id[0] === '@' ? 'HR' : AREAS[id]);
/** Šire područje države u kojem je točka. */
function areaAt(land: string, [lon, lat]: Pt): string | undefined {
  const A = arcs();
  return Object.keys(AREAS).find((id) => {
    if (AREAS[id] !== land) return false;
    const R = rings(id).map((r) =>
      r.flatMap((i) => {
        const { p } = A[own(i)];
        const L = Array.from({ length: p.length / 2 }, (_, j): Pt => [p[2 * j], p[2 * j + 1]]);
        return i < 0 ? L.reverse() : L;
      }),
    );
    return within(R, lon, lat);
  });
}

const SIZES = new Map<string, number>();
/** Koliko je država velika (korijen iz površine glavnog dijela, km). */
function size(id: string): number {
  let v = SIZES.get(id);
  if (v === undefined) {
    const A = arcs();
    v = 0;
    for (const r of rings(id)) {
      let a = 0;
      let first: Pt | null = null;
      let last: Pt | null = null;
      const step = (x: number, y: number) => {
        const q: Pt = [x * Math.cos(y * RAD) * 111.32, y * 110.57];
        if (last) a += last[0] * q[1] - q[0] * last[1];
        first ||= q;
        last = q;
      };
      for (const i of r) {
        const { p } = A[own(i)];
        for (let j = 0; j < p.length; j += 2) {
          const t = i < 0 ? p.length - 2 - j : j;
          step(p[t], p[t + 1]);
        }
      }
      if (last && first) a += (last as Pt)[0] * (first as Pt)[1] - (first as Pt)[0] * (last as Pt)[1];
      v = Math.max(v, Math.abs(a) / 2);
    }
    v = Math.sqrt(v);
    SIZES.set(id, v);
  }
  return v;
}
