// Analiza: tamna, zrnata vinska etiketa, elegantna kao razglednica – zlatna loza s grančicama uz rubove.
// Raspored loza je pri svakom otvaranju aplikacije drugačiji (četiri do šest od šest mjesta uz rubove i u kutovima,
// svaka druge veličine); gore desno je uvijek, a barem tri uvijek pune prazan prostor oko čaša i naslova. Kad se
// sadržaj skrola, loza lagano zaostaje (paralaksa), a grane se povijaju u smjeru pomicanja kao na povjetarcu: prvo
// bliže korijenu, pa prema vrhu, i nakon njihanja se smire. Skrolanje ujedno ubrzava vrijeme loze (što brže, to
// više): listići brže rastu, vjetar ih otkida i nosi dok padaju – glatko, a kad listanje stane, sve se polako smiri.
// Život je spor i tih, da pozadina ostane pozadina: listići polako narastu, neko vrijeme stoje, pa
// izblijede ili se otkinu i lagano padnu; mali grozdići zrno po zrno narastu i nakon nekog vremena nestanu.
// Listić ili grozdić koji se nađe pod slovima izblijedi, da tekst ostane čitljiv.
// Loza kreće ispočetka pri svakom povratku na popis (restart): grane rastu od gole crte, a jedna ili dvije smiju već
// biti načete – nasumično 15–40 % konačne veličine, s mladim listićima (vlasnik, 24. 12.).
// Kad ispod čaša nema „Nastavi analizu” (room), prazan prostor do donje trake popune dodatne grane (rowsFor), svaki put
// drugačije; kad se započeta analiza pojavi, one izblijede, a kad nestane zadnja, narastu.
// Grane se nikad ne preklapaju (vlasnik, 25. 12.): koja bi dotaknula drugu, manja je ili kraća (apart), a kad ni tako nema
// mjesta, nema je. Isto vrijedi za sve iza čega bi mogla proći (solids): čaše, naslov „Nastavi analizu” i
// započete analize (clear) – pa su u donjim kutovima samo dok ondje imaju mjesta.
import { accentRgba, layer, rgba, rnd, type RGB, type Scene, type TextBox } from './common';

type Pt = [number, number];
type Life = { phase: 0 | 1 | 2 | 3 | 4; t: number; dur: number };
type Leaf = { v: Vine; u: number; x: number; y: number; a: number; r: number; life: Life; fall: { x: number; y: number; a: number; v: number; g: number; d: number; t: number } | null; cover: number };
type Bunch = { v: Vine; u: number; x: number; y: number; n: number; life: Life; cover: number };

// Mjesta s kojih loza može rasti: fx 0 lijevi / 1 desni rub, fy visina (udio zaslona), vd 1 raste prema dolje,
// −1 prema gore; w koliko je često, sc raspon veličine, dy koliko se mjesto smije nasumično pomaknuti gore-dolje (px).
// Gore desno (od kuta) je uvijek, a uz nju uvijek barem tri loze u praznom prostoru oko čaša (MUST: gore lijevo ispod
// naslova, sredina lijevo i sredina desno – vlasnik, 21. 12.); donja dva mjesta dodaju se nasumično.
type Spot = { id: string; fx: 0 | 1; fy: number; vd: 1 | -1; w: number; sc: [number, number]; dy: number };
const SPOTS: Spot[] = [
  { id: 'gd', fx: 1, fy: 0.02, vd: 1, w: 1, sc: [0.75, 0.95], dy: 20 },
  { id: 'sd', fx: 1, fy: 0.42, vd: 1, w: 1, sc: [0.55, 0.8], dy: 60 },
  { id: 'dd', fx: 1, fy: 0.98, vd: -1, w: 1, sc: [0.65, 0.9], dy: 60 },
  { id: 'dl', fx: 0, fy: 0.98, vd: -1, w: 1, sc: [0.65, 0.9], dy: 60 },
  { id: 'sl', fx: 0, fy: 0.52, vd: 1, w: 1, sc: [0.5, 0.7], dy: 60 },
  { id: 'gl', fx: 0, fy: 0.17, vd: 1, w: 1, sc: [0.58, 0.72], dy: 24 },
];
const MUST = ['gd', 'gl', 'sd', 'sl'];
type Placed = { id: string; fx: 0 | 1; fy: number; dy: number; vd: 1 | -1; sc: number };
const LAST_ARR = 'bt-loza';
/** Četiri, pet ili šest mjesta, nasumično (ne isti raspored dvaput zaredom). */
export function pickPlaces(): Placed[] {
  let last = '';
  try {
    last = window.localStorage.getItem(LAST_ARR) || '';
  } catch {
    // pohrana nedostupna – svejedno nasumično
  }
  // koliko loza ovaj put: četiri, pet ili šest (jednako često)
  const count = 4 + Math.floor(Math.random() * 3);
  const roll = () => {
    const pool = SPOTS.filter((x) => !MUST.includes(x.id));
    const out: Spot[] = SPOTS.filter((x) => MUST.includes(x.id));
    while (out.length < count && pool.length) {
      const total = pool.reduce((sum, x) => sum + x.w, 0);
      let k = Math.random() * total;
      const i = pool.findIndex((x) => (k -= x.w) <= 0);
      out.push(pool.splice(i < 0 ? 0 : i, 1)[0]);
    }
    return out;
  };
  let pick = roll();
  const key = (x: Spot[]) => x.map((q) => q.id).sort().join('');
  for (let i = 0; i < 4 && key(pick) === last; i++) pick = roll();
  try {
    window.localStorage.setItem(LAST_ARR, key(pick));
  } catch {
    // ništa
  }
  return pick.map((q) => ({ id: q.id, fx: q.fx, fy: q.fy, dy: (Math.random() - 0.5) * q.dy, vd: q.vd, sc: q.sc[0] + Math.random() * (q.sc[1] - q.sc[0]) }));
}
let arr: Placed[] | null = null;
/** Raspored loza za ovo otvaranje aplikacije. */
const arrangement = () => (arr ??= pickPlaces());

// faze: 0 skriven, 1 raste, 2 stoji, 3 nestaje (blijedi), 4 pada
const GROW = 3.2;
const FADE = 2.6;
const FALL = 6;
// mekani početak i kraj (rast i blijeđenje bez „iskakanja”)
const ease = (x: number) => {
  const k = Math.max(0, Math.min(1, x));
  return k * k * (3 - 2 * k);
};

/** Točka i smjer na krivulji loze (kubne Bezierove dionice). */
function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): [number, number, number] {
  const u = 1 - t;
  const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
  const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
  const dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
  const dy = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
  return [x, y, Math.atan2(dy, dx)];
}
type Seg = [Pt, Pt, Pt, Pt];
/** Točka i smjer na lozi (u: 0 korijen … 1 vrh). */
const along = (segs: Seg[], u: number) => {
  const n = segs.length;
  const i = Math.max(0, Math.min(n - 1, Math.floor(u * n)));
  const q = segs[i];
  return cubic(q[0], q[1], q[2], q[3], u * n - i);
};
// grančice: točke u koordinatama loze; povijaju se s vjetrom (vrh grančice malo više od dna)
type Twig = { u: number; x: number; y: number; c: Pt; e: Pt; m: Pt; t1: Pt; t2: Pt; t3: Pt };
/** Oblik jedne loze: stabljika, grančice s listićem na vrhu, mjesta listića i grozdića, vitica i duljina stabljike. */
type Shape = { segs: Seg[]; twigs: Twig[]; tips: [number, number, number, number][]; leaves: number[]; bunches: number[]; curl: { x: number; y: number; u: number; k: number }; len: number };
function shapeOf(segs: Seg[], twigAt: [number, number][], leaves: number[], bunches: number[], curl: Shape['curl'], len: number): Shape {
  const twigs: Twig[] = [];
  const tips: Shape['tips'] = [];
  // tanke grančice koje se odvajaju od loze, s listićem na vrhu
  for (const [u, side] of twigAt) {
    const [x, y, a] = along(segs, u);
    const b = a + side * 1.05;
    const L = 24;
    const ex = x + Math.cos(b) * L;
    const ey = y + Math.sin(b) * L;
    // mala vitica na pola grančice
    const mx = x + Math.cos(b) * L * 0.55;
    const my = y + Math.sin(b) * L * 0.55;
    twigs.push({
      u,
      x,
      y,
      c: [x + Math.cos(b - side * 0.5) * L * 0.6, y + Math.sin(b - side * 0.5) * L * 0.6],
      e: [ex, ey],
      m: [mx, my],
      t1: [mx + Math.cos(b + side) * 7, my + Math.sin(b + side) * 7],
      t2: [mx + Math.cos(b + side * 2) * 6, my + Math.sin(b + side * 2) * 6],
      t3: [mx + Math.cos(b + side * 2.6) * 3, my + Math.sin(b + side * 2.6) * 3],
    });
    tips.push([ex, ey, b, u]);
  }
  return { segs, twigs, tips, leaves, bunches, curl, len };
}
// loza uz rubove i u kutovima: M0 0 C40 10 60 40 90 50 S150 60 170 100 S190 160 230 170
const CORNER = shapeOf(
  [
    [[0, 0], [40, 10], [60, 40], [90, 50]],
    [[90, 50], [120, 60], [150, 60], [170, 100]],
    [[170, 100], [190, 140], [190, 160], [230, 170]],
  ],
  [[0.2, -1], [0.36, 1], [0.58, -1], [0.7, 1], [0.94, -1]],
  [0.14, 0.27, 0.4, 0.52, 0.64, 0.76, 0.88],
  [0.47, 0.83],
  { x: 110, y: 70, u: 0.5, k: 1 },
  400,
);
/**
 * Loza koja popunjava prazno mjesto: od korijena (0, 0) valovito do (w, h), svaki put malo drugačija (rand).
 * Listići su naizmjence s obiju strana, grančice između njih, a grozdići ondje gdje loza visi.
 */
function fillShape(w: number, h: number, amp: number, rand: () => number): Shape {
  const L = Math.hypot(w, h);
  const n = Math.max(3, Math.round(L / 62));
  const nx = -h / L;
  const ny = w / L;
  const up = rand() < 0.5 ? 1 : -1;
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    // (kreće ravno iz korijena, vrh se blago zavrne)
    const o = i === 0 ? 0 : (i % 2 ? 1 : -1) * up * amp * (0.55 + 0.45 * rand()) * (i === n ? 0.6 : 1);
    const j = i === 0 || i === n ? 0 : (rand() - 0.5) * 0.22 * (L / n);
    pts.push([w * k + nx * o + (w / L) * j, h * k + ny * o + (h / L) * j]);
  }
  // glatka krivulja kroz točke (Catmull-Rom → Bezier)
  const segs: Seg[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n, i + 2)];
    segs.push([p1, [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], p2]);
  }
  const every = (step: number, from: number, to: number) => {
    const out: number[] = [];
    for (let d = from * L; d < to * L; d += step * (0.85 + 0.3 * rand())) out.push(d / L);
    return out;
  };
  const twigAt = every(50, 0.12, 0.97).map((u, i) => [u, i % 2 ? 1 : -1] as [number, number]);
  const bunches = every(118, 0.3, 0.9);
  const cu = 0.42 + 0.3 * rand();
  const [cx, cy, ca] = along(segs, cu);
  const side = rand() < 0.5 ? 1 : -1;
  return shapeOf(segs, twigAt, every(31, 0.08, 0.96), bunches, { x: cx - Math.sin(ca) * side * 10, y: cy + Math.cos(ca) * side * 10, u: cu, k: 0.72 }, L * 1.35 + 40);
}
/** Jedna loza na zaslonu: gdje raste, kakva je, koliko je stara (s) i koliko se vidi (0–1). */
type Vine = { x0: number; y0: number; dir: 1 | -1; vd: 1 | -1; sc: number; shape: Shape; fill: boolean; low: boolean; dy: number; dep: number; no: number; age: number; young: number; k: number; on: boolean };
const toScreen = (c: Vine, p: Pt): Pt => [c.x0 + c.dir * c.sc * p[0], c.y0 + c.vd * c.sc * p[1]];

/** Najmanji razmak između dviju loza (px): i dok se njišu, ništa se ne dotakne. */
const GAP = 12;
type Disc = [number, number, number];
const reach = new WeakMap<Vine, Disc[]>();
/** Dokle loza seže: krugovi uz stabljiku (listići), na vrhovima grančica, oko grozdića i vitice. */
function reachOf(v: Vine): Disc[] {
  let out = reach.get(v);
  if (out) return out;
  const { segs, tips, bunches, curl } = v.shape;
  const n = segs.length * 6;
  out = Array.from({ length: n + 1 }, (_, i) => [...toScreen(v, along(segs, i / n).slice(0, 2) as Pt), 18 * v.sc] as Disc);
  for (const [x, y] of tips) out.push([...toScreen(v, [x, y]), 14 * v.sc] as Disc);
  for (const u of bunches) {
    const [x, y] = along(segs, u);
    const [sx, sy] = toScreen(v, [x, y + 6 * v.vd]);
    out.push([sx, sy + 8, 13]);
  }
  out.push([...toScreen(v, [curl.x, curl.y]), 17 * curl.k * v.sc] as Disc);
  reach.set(v, out);
  return out;
}
/** Koliko su dvije loze udaljene (px, od ruba do ruba; manje od 0 = preklapaju se). Čim je manje od `stop`, dalje se ne mjeri. */
export function between(a: Vine, b: Vine, stop = -Infinity): number {
  const B = reachOf(b);
  let min = Infinity;
  for (const [x, y, q] of reachOf(a))
    for (const [X, Y, Q] of B) {
      const d = Math.sqrt((X - x) * (X - x) + (Y - y) * (Y - y)) - q - Q;
      if (d < min) min = d;
      if (min < stop) return min;
    }
  return min;
}
const apart = (a: Vine, others: Vine[]) => others.every((b) => between(a, b, GAP) >= GAP);
/** Koliko je loza udaljena od pravokutnika (px; manje od 0 = prolazi iza njega). */
export function away(v: Vine, b: TextBox): number {
  let min = Infinity;
  for (const [x, y, q] of reachOf(v)) min = Math.min(min, Math.hypot(Math.max(b.l - x, 0, x - b.r), Math.max(b.t - y, 0, y - b.b)) - q);
  return min;
}
/** Najmanji razmak do čaša, započetih analiza i njihova naslova (lokvice lagano plutaju). */
const CLEAR = 9;
const clear = (v: Vine, busy: TextBox[]) => busy.every((b) => away(v, b) >= CLEAR);

/** Loza za mjesto `a` (na zaslonu užem od 390 px razmjerno manja), umanjena `k` puta i podignuta za `up` px. */
const edgeVine = (w: number, h: number, a: Placed, no: number, k: number, up: number): Vine => ({ x0: a.fx ? w - 18 : 18, y0: Math.max(18, Math.min(h - 18, a.fy * h + a.dy - up)), dir: a.fx ? -1 : 1, vd: a.vd, sc: a.sc * Math.min(1, w / 390) * k, shape: CORNER, fill: false, low: a.vd < 0, dy: 0, dep: no === 2 ? 0.08 : 0.05, no, age: 0, young: 0, k: 1, on: true });

/**
 * Loza za mjesto `a` koja ne dotiče druge (`near`) ni ono iza čega ne smije proći (`busy`), ili null. Ona u donjem kutu smije
 * biti samo manja, a kad bi morala biti sasvim sitna, nema je; ostale se prvo malo smanje, pa podignu, pa smanje koliko treba.
 */
export function vineAt(w: number, h: number, a: Placed, no: number, near: Vine[], busy: TextBox[]): Vine | null {
  const tries = a.vd < 0 ? [[0.4 / a.sc, 0]] : [[0.75, 0.24], [0.5, 0.24], [0.28 / (a.sc * Math.min(1, w / 390)), 0.24]];
  for (const [least, lift] of tries)
    for (let up = 0; up <= lift; up += 0.04)
      for (let k = 1; k >= least; k *= 0.95) {
        const v = edgeVine(w, h, a, no, k, up * h);
        if (clear(v, busy) && apart(v, near)) return v;
      }
  return null;
}
/** Loze za sva mjesta rasporeda, prvo stalne pa (kad je `corners`) donji kutovi; null = ondje sada nema mjesta. */
export function vinesFor(w: number, h: number, places: Placed[], busy: TextBox[], corners: boolean): (Vine | null)[] {
  const out: (Vine | null)[] = places.map(() => null);
  for (const low of corners ? [false, true] : [false])
    places.forEach((a, i) => {
      if (a.vd < 0 === low) out[i] = vineAt(w, h, a, i, out.filter((v) => v !== null), busy);
    });
  return out;
}

/**
 * Dodatne grane za prazno mjesto od `top` do dna, naizmjence s lijeve i desne strane, odozdo prema gore: na niskom
 * prostoru dvije kratke, inače tri. Svaka ima mjesta oko sebe (i od loza uz rubove, `near`).
 */
export function rowsFor(w: number, h: number, top: number, near: Vine[], busy: TextBox[]): Vine[] {
  const H = h - top;
  if (H < 44) return [];
  const W = w - 36;
  const left = Math.random() < 0.5;
  const amp = Math.max(6, Math.min(13, H * 0.07));
  const out: Vine[] = [];
  const add = (l: boolean, y: number, len: number, rise: number, sc: number) => {
    for (let i = 0; i < 16; i++) {
      const s = 1 - 0.035 * i;
      const v: Vine = { x0: l ? 18 : w - 18, y0: y, dir: l ? 1 : -1, vd: -1, sc, shape: fillShape((len * s) / sc, (rise * s) / sc, amp / sc, Math.random), fill: true, low: true, dy: 0, dep: 0.05, no: 6 + out.length, age: 0, young: 0, k: 1, on: true };
      if (!clear(v, busy) || !apart(v, [...near, ...out])) continue;
      out.push(v);
      return;
    }
  };
  // (korijen najniže grane je malo iznad okvira etikete)
  if (H < 130) {
    add(left, h - 34, W * 0.52, Math.max(6, H * 0.3), 0.7);
    add(!left, h - 32, W * 0.34, Math.max(4, H * 0.2), 0.64);
    return out;
  }
  add(left, h - 34, W * 0.6, H * 0.1, 0.76);
  add(!left, top + H * 0.62, W * 0.54, H * 0.2, 0.72);
  add(left, top + H * 0.42, W * 0.38, H * 0.2, 0.66);
  return out;
}

/** Prazno mjesto ispod čaša (kad nema „Nastavi analizu”): `top` je gdje počinje (px), null = zauzeto. */
export type Room = { current: { top: number } | null };

export function etiketa(w: number, h: number, dpr: number, colour: { current: RGB }, texts: () => TextBox[], scroll: () => number = () => 0, room: Room = { current: null }, solids: (fresh?: boolean) => TextBox[] = () => []): Scene {
  const r = rnd(11);
  const [grain, gg] = layer(w, h, dpr);
  for (let k = 0; k < w * h * 0.08; k++) {
    gg.fillStyle = `rgba(255,255,255,${r() * 0.03})`;
    gg.fillRect(r() * w, r() * h, 1, 1);
  }
  // podloga je tamna, da slova dođu do izražaja; crta se jednom po boji vina
  const [base, bg] = layer(w, h, dpr);
  let baseKey = '';
  let mixCol: [number, number, number] | null = null;
  const paintBase = (c: RGB) => {
    const grd = bg.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, rgba(c, 1, 0.34));
    grd.addColorStop(1, rgba(c, 1, 0.17));
    bg.fillStyle = grd;
    bg.fillRect(0, 0, w, h);
    bg.drawImage(grain, 0, 0, w, h);
    bg.strokeStyle = accentRgba(0.26);
    bg.lineWidth = 1;
    bg.strokeRect(10, 10, w - 20, h - 20);
    bg.strokeRect(14, 14, w - 28, h - 28);
  };
  const [sheen, shg] = layer(160, 8, 1);
  const shGrad = shg.createLinearGradient(0, 0, 160, 0);
  shGrad.addColorStop(0, 'rgba(255,230,180,0)');
  shGrad.addColorStop(0.5, 'rgba(255,230,180,.05)');
  shGrad.addColorStop(1, 'rgba(255,230,180,0)');
  shg.fillStyle = shGrad;
  shg.fillRect(0, 0, 160, 8);

  // loze: raspored odabran za ovo otvaranje aplikacije (dir: na koju stranu raste, vd: prema dolje ili prema gore; young je
  // koliko je loza već načeta na početku); `spots` su loze po mjestima rasporeda (null = sada nema mjesta), `rows` dodatne
  // grane koje popune prazno mjesto ispod čaša kad nema „Nastavi analizu”
  let spots: (Vine | null)[] = [];
  let rows: Vine[] = [];
  let vines: Vine[] = [];
  // povjetarac: grane se povijaju u smjeru skrolanja; vjetar je opruga (malo se zanjiše pa smiri), a vrh
  // grane ga osjeti malo kasnije od dna – kao da val prolazi granom
  const BREEZE = 26;
  let wind = 0;
  let windV = 0;
  // izglađena brzina listanja (px/s) – iz nje i vjetar i ubrzanje vremena, da sve bude glatko kao povjetarac
  let gust = 0;
  // jačina vjetra 0–1 (raste u ~0,6 s, smiruje se u ~1,4 s): iz nje rastu njihanje i treperenje, nikad naglo
  let windy = 0;
  // koliko brže teče život loze (rast, stajanje, nestajanje listića: 1 = normalno, najviše ~2,5 pri brzom listanju)
  let warp = 1;
  // faze njihanja (stvarno vrijeme; na vjetru se samo malo ubrzaju – bez skokova u fazi)
  let rockPh = 0;
  let flutPh = 0;
  const hist: { t: number; v: number }[] = [];
  const windAt = (tt: number) => {
    if (!hist.length) return 0;
    if (tt <= hist[0].t) return hist[0].v;
    for (let i = hist.length - 1; i > 0; i--) {
      const a = hist[i - 1];
      const b = hist[i];
      if (tt >= a.t) return b.t > a.t ? a.v + ((b.v - a.v) * Math.min(1, (tt - a.t) / (b.t - a.t))) : b.v;
    }
    return hist[hist.length - 1].v;
  };
  let now = 0;
  /** Povijanje (px na zaslonu, + = dolje) na mjestu u (0 korijen … 1 vrh) loze v. */
  const bend = (v: Vine, u: number) => windAt(now - u * 0.35 - v.no * 0.06) * Math.pow(Math.max(0, u), 1.4);
  const place = (v: Vine, u: number, x: number, y: number): Pt => [x, y + v.dy + bend(v, u)];
  /** Loza kao krivulja, povijena vjetrom (koordinate loze). */
  const vinePath = (v: Vine, sc: number) => {
    const p = new Path2D();
    const n = v.shape.segs.length;
    v.shape.segs.forEach((seg, i) => {
      const q = seg.map((pt, k) => [pt[0], pt[1] + bend(v, (i + k / 3) / n) / sc] as Pt);
      if (i === 0) p.moveTo(q[0][0], q[0][1]);
      p.bezierCurveTo(q[1][0], q[1][1], q[2][0], q[2][1], q[3][0], q[3][1]);
    });
    return p;
  };
  /** Grančice loze, povijene vjetrom (vrh grančice ide malo više). */
  const twigPath = (v: Vine, sc: number) => {
    const p = new Path2D();
    for (const tw of v.shape.twigs) {
      const d0 = bend(v, tw.u) / sc;
      const d1 = bend(v, Math.min(1.2, tw.u + 0.12)) / sc;
      const dm = (d0 + d1) / 2;
      p.moveTo(tw.x, tw.y + d0);
      p.quadraticCurveTo(tw.c[0], tw.c[1] + dm, tw.e[0], tw.e[1] + d1);
      p.moveTo(tw.m[0], tw.m[1] + dm);
      p.bezierCurveTo(tw.t1[0], tw.t1[1] + dm, tw.t2[0], tw.t2[1] + dm, tw.t3[0], tw.t3[1] + dm);
    }
    return p;
  };
  const life = (): Life => ({ phase: 0, t: -(2 + r() * 14), dur: 0 });
  let leaves: Leaf[] = [];
  let bunches: Bunch[] = [];
  /** Listići i grozdići jedne loze. Većina listića je odmah tu (loza ne kreće prazna), a grozdići se tek pojave. */
  const dress = (c: Vine) => {
    const mine: Leaf[] = [];
    c.shape.leaves.forEach((u, i) => {
      const [x, y, ang] = along(c.shape.segs, u);
      const side = i % 2 ? 1 : -1;
      const [sx, sy] = toScreen(c, [x, y]);
      const rr = (11 + r() * 8) * c.sc;
      const turnTo = (q: number) => c.vd * (c.dir > 0 ? ang + q * 0.9 : Math.PI - ang - q * 0.9);
      // (dodatne grane pri dnu: listić koji bi izašao iz okvira etikete raste na drugu stranu)
      const out = (q: number) => c.fill && sy + Math.sin(turnTo(q)) * rr + rr * 0.6 > h - 16;
      const a = turnTo(out(side) ? -side : side);
      mine.push({ v: c, u, x: sx, y: sy, a, r: rr, life: life(), fall: null, cover: 0 });
    });
    // listić na vrhu svake grančice (malo manji)
    for (const [x, y, b, u] of c.shape.tips) {
      const [sx, sy] = toScreen(c, [x, y]);
      if (c.fill && sy > h - 24) continue;
      mine.push({ v: c, u: Math.min(1.2, u + 0.12), x: sx, y: sy, a: c.vd * (c.dir > 0 ? b : Math.PI - b), r: (8 + r() * 5) * c.sc, life: life(), fall: null, cover: 0 });
    }
    // grozdići vise s loze
    c.shape.bunches.forEach((u) => {
      const [x, y] = along(c.shape.segs, u);
      const [sx, sy] = toScreen(c, [x, y + 6 * c.vd]);
      if (c.fill && sy > h - 34) return;
      bunches.push({ v: c, u, x: sx, y: sy, n: 6 + Math.floor(r() * 4), life: life(), cover: 0 });
    });
    mine.forEach((l, i) => {
      if (i % 3 !== 2) l.life = { phase: 2, t: 0, dur: 6 + r() * 16 };
    });
    leaves.push(...mine);
  };
  // Za što su loze složene: prazno mjesto pri dnu (null = ondje je „Nastavi analizu”) i ono iza čega ne smiju proći. Kad se to
  // promijeni (obrisana analiza, veće čaše), loza koja više ne stane izblijedi, pa na slobodno mjesto naraste nova.
  let top: number | null = null;
  let busy: TextBox[] = [];
  let open = false;
  const all = () => [...spots, ...rows].filter((v) => v !== null);
  const drop = (v: Vine) => {
    leaves = leaves.filter((l) => l.v !== v);
    bunches = bunches.filter((b) => b.v !== v);
  };
  const roomMoved = (free: number | null) => (free === null) !== (top === null) || Math.abs((free ?? 0) - (top ?? 0)) > 6;
  const settle = (dt: number) => {
    const free = room.current ? room.current.top : null;
    // (kad se promijeni prazno mjesto, pomaknule su se i čaše: gdje su sada, mjeri se odmah, ne tek pri idućem čitanju)
    const moved = roomMoved(free);
    const now = solids(moved);
    if (now !== busy || moved) {
      busy = now;
      for (const v of spots) if (v) v.on = clear(v, busy) && (free === null || !v.low);
      const stay = !moved && rows.every((v) => clear(v, busy));
      for (const v of rows) v.on = stay;
      if (moved) top = free;
      open = true;
    }
    for (const v of vines) {
      // (ono što se vrati prije nego što je nestalo samo se opet upali)
      v.k = Math.max(0, Math.min(1, v.k + (v.on ? dt : -dt) / 0.9));
      v.age += dt;
    }
    if (!open || vines.some((v) => !v.on && v.k > 0)) return;
    open = false;
    vines.filter((v) => !v.on).forEach(drop);
    rows = rows.filter((v) => v.on);
    spots = spots.map((v) => (v && v.on ? v : null));
    arrangement().forEach((a, i) => {
      if (spots[i] || (a.vd < 0 && top !== null)) return;
      const v = vineAt(w, h, a, i, all(), busy);
      spots[i] = v;
      if (v) dress(v);
    });
    if (top !== null && !rows.length) {
      rows = rowsFor(w, h, top, all(), busy);
      rows.forEach(dress);
    }
    vines = all();
  };
  /** Sve kreće ispočetka: gole grane, a jedna ili dvije (nasumično koje) već načete 15–40 % konačne veličine. */
  const begin = () => {
    leaves = [];
    bunches = [];
    open = false;
    top = room.current ? room.current.top : null;
    busy = solids(true);
    rows = [];
    spots = vinesFor(w, h, arrangement(), busy, top === null);
    if (top !== null) rows = rowsFor(w, h, top, all(), busy);
    vines = all();
    vines.forEach(dress);
    const rest = [...vines];
    for (let n = 1 + Math.floor(Math.random() * 2); n > 0 && rest.length; n--) {
      const v = rest.splice(Math.floor(Math.random() * rest.length), 1)[0];
      v.young = 0.15 + Math.random() * 0.25;
    }
  };
  begin();
  /**
   * Životni ciklus: rast, stajanje (dugo), pa nestajanje ili pad, odmor; sve sporo. `windy` (0–1) je vjetar od
   * listanja: u vjetru se listić prije otkine i češće padne nego što izblijedi.
   */
  const step = (L: Life, dt: number, canFall: boolean, windy = 0, real = dt) => {
    // (pad listića teče u stvarnom vremenu – listić nikad ne „proleti”)
    L.t += L.phase === 4 ? real : dt;
    if (L.phase === 0 && L.t >= 0) L.phase = 1;
    else if (L.phase === 1 && L.t >= GROW) {
      L.phase = 2;
      L.t = 0;
      L.dur = 12 + r() * 20;
    } else if (L.phase === 2 && (L.t >= L.dur || (canFall && windy > 0.25 && r() < windy * 0.035 * real))) {
      L.phase = canFall && r() < 0.5 + 0.45 * windy ? 4 : 3;
      L.t = 0;
    } else if ((L.phase === 3 && L.t >= FADE) || (L.phase === 4 && L.t >= FALL)) {
      L.phase = 0;
      L.t = -(6 + r() * 14);
    }
  };
  const covered = (x: number, y: number, R: number, boxes: TextBox[]) => boxes.some((b) => x > b.l - R && x < b.r + R && y > b.t - R && y < b.b + R);
  const drawLeaf = (g: CanvasRenderingContext2D, x: number, y: number, a: number, rr: number, alpha: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(rr * 0.3, -rr * 0.9, rr * 1.2, -rr * 0.6, rr * 1.1, 0);
    g.bezierCurveTo(rr * 1.2, rr * 0.6, rr * 0.3, rr * 0.9, 0, 0);
    g.fillStyle = accentRgba(0.13 * alpha);
    g.fill();
    g.strokeStyle = accentRgba(0.55 * alpha);
    g.lineWidth = 1.1;
    g.stroke();
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(rr * 1.05, 0);
    g.stroke();
    g.restore();
  };
  // zasebno platno za stabljike (da se ispod slova mogu prigušiti)
  let stemCv: HTMLCanvasElement | null = null;
  let stemG: CanvasRenderingContext2D | null = null;
  let lastScroll = scroll();
  // rast: stabljika naraste za 4 s, a načeta kreće od svojeg dijela (`young`)
  const STEM = 4;
  const stemOf = (v: Vine) => Math.min(1, v.young + v.age / STEM);

  return {
    // (uvijek u istom ritmu: preskakanje sličica kad je loza mirna vidjelo se kao trzanje)
    restart: begin,
    moved() {
      texts();
      return solids() !== busy || roomMoved(room.current ? room.current.top : null);
    },
    draw(g, _w, _h, t, tilt, dt) {
      now = t;
      settle(dt);
      // skrolanje: loza zaostaje za sadržajem (do ~50 px), a grane se povijaju u smjeru pomicanja
      const sc = scroll();
      let ds = sc - lastScroll;
      lastScroll = sc;
      // skok (druga stranica, povratak na vrh) nije pokret prstom
      if (Math.abs(ds) > 400) ds = 0;
      const vel = dt > 0 ? ds / Math.max(dt, 0.016) : 0;
      // brzina listanja izglađena (~0,45 s): vjetar i ubrzano vrijeme rastu i padaju glatko, bez trzaja
      gust += (vel - gust) * (1 - Math.exp(-dt / 0.45));
      const gw = Math.min(1, Math.abs(gust) / 1400);
      windy += (gw - windy) * (1 - Math.exp(-dt / (gw > windy ? 0.6 : 1.4)));
      // sadržaj ide gore (skrola se dolje) → grane se povinu prema gore, i obratno
      const target = Math.max(-1, Math.min(1, -gust / 1400)) * BREEZE;
      // život loze: malo brži dok se lista (razmjerno brzini), pa se polako vrati na normalno
      const want = 1 + 1.5 * windy;
      warp += (want - warp) * (1 - Math.exp(-dt / (want > warp ? 0.8 : 2)));
      const ldt = dt * warp;
      rockPh += dt * (1 + 0.5 * windy);
      flutPh += dt * (1 + 0.7 * windy);
      const h1 = Math.min(dt, 0.05);
      windV += (32 * (target - wind) - 7 * windV) * h1;
      wind += windV * h1;
      hist.push({ t, v: wind });
      while (hist.length > 2 && t - hist[0].t > 1) hist.shift();
      const kS = 1 - Math.exp(-dt / 0.3);
      const seenVines = vines.filter((v) => v.k > 0);
      for (const v of seenVines) v.dy += (Math.max(-50, Math.min(50, -sc * v.dep)) - v.dy) * kS;
      // boja podloge se pri promjeni (npr. otvaranje analize u boji vina) glatko pretopi
      const wantCol = colour.current;
      if (!mixCol || dt === 0) mixCol = [wantCol[0], wantCol[1], wantCol[2]];
      else {
        const kc = 1 - Math.exp(-dt / 0.14);
        for (let q = 0; q < 3; q++) {
          const d = wantCol[q] - mixCol[q];
          mixCol[q] = Math.abs(d) < 0.6 ? wantCol[q] : mixCol[q] + d * kc;
        }
      }
      const rc: RGB = [Math.round(mixCol[0]), Math.round(mixCol[1]), Math.round(mixCol[2])];
      const key = rc.join(',');
      if (key !== baseKey) {
        baseKey = key;
        paintBase(rc);
      }
      g.drawImage(base, 0, 0, w, h);
      const boxes = texts();
      const k = 1 - Math.exp(-dt / 0.35);
      // loza (stabljika i vitica) – na početku polako izraste, poslije se jedva primjetno njiše
      g.lineCap = 'round';
      /** Stabljika, grančice i vitica jedne loze. */
      const stems = (g: CanvasRenderingContext2D, c: Vine) => {
        const grow = stemOf(c);
        g.save();
        g.translate(c.x0, c.y0 + c.dy);
        g.scale(c.dir * c.sc, c.vd * c.sc);
        g.rotate(Math.sin(rockPh * 0.35 + c.dir + (c.fill ? c.no : 0)) * (0.02 + 0.02 * windy) * (c.fill ? 0.6 : 1));
        // (povijanje je u pikselima zaslona prema dolje – u koordinatama loze ovisi o mjerilu i o tome raste li prema gore)
        const vs = c.sc * c.vd;
        const D = c.shape.len;
        g.strokeStyle = accentRgba(0.5 * c.k);
        g.lineWidth = 1.6;
        g.setLineDash([D]);
        g.lineDashOffset = D * (1 - grow);
        g.stroke(vinePath(c, vs));
        g.setLineDash([]);
        if (grow > 0.7) {
          g.globalAlpha = Math.min(1, (grow - 0.7) / 0.3);
          g.lineWidth = 1;
          g.strokeStyle = accentRgba(0.42 * c.k);
          g.stroke(twigPath(c, vs));
          g.globalAlpha = 1;
          g.strokeStyle = accentRgba(0.5 * c.k);
        }
        // vitica (spirala) uz lozu – odmota se kad loza naraste do nje i povija se zajedno s njom
        const cu = c.shape.curl;
        const roll = 30 * ease((c.age + c.young * STEM - STEM * cu.u) / 2.2);
        if (roll > 0.5) {
          const tb = bend(c, cu.u) / vs;
          g.lineWidth = 1.1;
          g.beginPath();
          for (let q = 0; q <= roll; q += 0.5) {
            const a = q * 0.45;
            const rr = (2 + q * 0.5) * cu.k;
            const x = cu.x + Math.cos(a) * rr;
            const y = cu.y + tb + Math.sin(a) * rr;
            if (q) g.lineTo(x, y);
            else g.moveTo(x, y);
          }
          g.stroke();
        }
        g.restore();
      };
      // loza se izmiče slovima: stabljika i vitica se crtaju na zasebno platno, s kojega se ispod slova izbriše
      // većina (ostane ~22 %, kao i kod listića), pa tek onda na pozadinu
      if (boxes.length) {
        if (!stemCv || stemCv.width !== Math.round(w * dpr) || stemCv.height !== Math.round(h * dpr)) {
          stemCv = document.createElement('canvas');
          stemCv.width = Math.round(w * dpr);
          stemCv.height = Math.round(h * dpr);
          stemG = stemCv.getContext('2d');
        }
        const sg = stemG;
        if (sg && stemCv) {
          sg.setTransform(dpr, 0, 0, dpr, 0, 0);
          sg.clearRect(0, 0, w, h);
          sg.lineCap = 'round';
          seenVines.forEach((c) => stems(sg, c));
          sg.globalCompositeOperation = 'destination-out';
          sg.fillStyle = 'rgba(0,0,0,0.78)';
          for (const bx of boxes) sg.fillRect(bx.l - 4, bx.t - 2, bx.r - bx.l + 8, bx.b - bx.t + 4);
          sg.globalCompositeOperation = 'source-over';
          g.drawImage(stemCv, 0, 0, w, h);
        } else seenVines.forEach((c) => stems(g, c));
      } else seenVines.forEach((c) => stems(g, c));
      // uvod: listić počne rasti tek kad loza naraste do njega, pa ~3 s lagano raste i pali se (nikad svi odjednom)
      // (na načetoj grani mladi su listići uz korijen već tu: kreću kao da su izrasli ~1 s prije)
      const intro = (v: Vine, u: number) => ease((v.age + (v.young ? v.young * STEM + 0.9 : 0) - 0.3 - STEM * Math.max(0, Math.min(1, u))) / 3) * v.k;
      // listići: rastu, stoje, pa izblijede ili se otkinu i polako padnu
      for (const l of leaves) {
        const v = l.v;
        if (v.k <= 0) continue;
        step(l.life, ldt, true, windy, dt);
        const L = l.life;
        let [x, y] = place(v, l.u, l.x, l.y);
        // (otkinut u vjetru: jače se njiše i vjetar ga nosi u stranu, od loze prema sredini)
        if (L.phase === 4 && !l.fall) l.fall = { x, y, a: l.a, v: 6 + r() * 6, g: windy, d: v.dir, t: 0 };
        if (L.phase !== 4) l.fall = null;
        // listić se na vjetru zakrene i zatreperi (jače dok se lista)
        let a = l.a + Math.sin(flutPh * 0.8 + l.x) * (0.06 + 0.08 * windy) + (bend(v, l.u) / BREEZE) * 0.3 * v.dir;
        let alpha = 1;
        let sc = 1;
        if (L.phase === 0) continue;
        const inK = intro(v, l.u);
        if (inK <= 0) continue;
        if (L.phase === 1) {
          const e = ease(L.t / GROW);
          sc = Math.max(0.05, e);
          alpha = e;
        }
        if (L.phase === 3) alpha = 1 - ease(L.t / FADE);
        if (L.phase === 4 && l.fall) {
          const f = l.fall;
          f.t = L.t;
          const q = f.t / FALL;
          x = f.x + Math.sin(f.t * 0.9) * (10 + 16 * f.g) + f.d * f.g * 14 * f.t;
          y = f.y + f.v * f.t + 4 * f.t * f.t * 0.5;
          a = f.a + f.t * (0.5 + 0.9 * f.g);
          alpha = 1 - q * q;
        }
        l.cover += ((covered(x, y, l.r, boxes) ? 1 : 0) - l.cover) * k;
        drawLeaf(g, x, y, a, l.r * sc * (0.15 + 0.85 * inK), alpha * inK * (1 - 0.75 * l.cover));
      }
      // grozdići: zrno po zrno narastu, stoje, pa izblijede
      for (const b of bunches) {
        if (b.v.k <= 0) continue;
        step(b.life, ldt, false);
        const L = b.life;
        if (L.phase === 0) continue;
        const prog = L.phase === 1 ? (L.t / GROW) * b.n : b.n;
        const shown = Math.ceil(prog);
        // (zrno koje upravo raste se mekano pojavi, ne iskoči)
        const last = L.phase === 1 ? ease(prog - Math.floor(prog) || 1) : 1;
        const alpha = L.phase === 3 ? 1 - L.t / FADE : 1;
        const [bx, by] = place(b.v, b.u, b.x, b.y);
        b.cover += ((covered(bx, by + 8, 14, boxes) ? 1 : 0) - b.cover) * k;
        const al = alpha * intro(b.v, b.u) * (1 - 0.75 * b.cover);
        // grozdić se na vjetru malo zanjiše (donja zrna više)
        const swing = (bend(b.v, b.u + 0.1) - bend(b.v, b.u)) * 0.8;
        let n = 0;
        for (let row = 0; row < 4 && n < shown; row++)
          for (let i = 0; i < 4 - row && n < shown; i++, n++) {
            const gx = bx + (i - (3 - row) / 2) * 5 + swing * row * 0.5;
            const gy = by + row * 4.4;
            const ga = n === shown - 1 ? al * last : al;
            g.beginPath();
            g.arc(gx, gy, 2.3, 0, Math.PI * 2);
            g.fillStyle = accentRgba(0.22 * ga);
            g.fill();
            g.strokeStyle = accentRgba(0.6 * ga);
            g.lineWidth = 0.9;
            g.stroke();
          }
      }
      // zlatni sjaj koji klizi s nagibom (unaprijed nacrtana traka)
      g.drawImage(sheen, w * (0.5 + tilt / 45) - 80, 0, 160, h);
    },
  };
}
