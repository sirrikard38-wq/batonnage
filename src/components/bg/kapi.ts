// Pješčani sat od vina na Analizi (dvije čaše na „karti”, gornja naopako, između rubova je prazan razmak): vino je
// samo u jednoj čaši i kroz 2–3 minute prijeđe u drugu, bez obzira na pravu gravitaciju (ona je za kapi prema čaši
// koja se puni). Vino curi kao gust sirup: iz ruba površine vina, s one strane na koju je vino nagnuto (kad miruje,
// malo s jedne, pa s druge), uz unutarnju stijenku izraste debeo jezičac; na vrhu mu se skupi kap, vrat se dugo
// rasteže kao napola gumen i pukne, a kap lijeno puže po stijenci do ruba čaše (svojim hodom: ubrza, uspori, skrene,
// zapne; za sobom ostavlja blijed mokri trag). Na rubu se prevali preko usne, visi i naraste, pa se lijeno (2–6 s)
// rastegne u tanku gumenu nit preko razmaka prema drugoj čaši: vrat se stanji, kap se izduži. Nit pukne – gornji dio
// se kao guma povuče natrag na rub i upije, donji ostatak postane sitna kapljica – a kap pada ubrzano ravno prema
// drugoj čaši: udari u površinu vina (spljošti se, val, utone) ili u stijenku (razmaže se, ostavi trag i sklizne u
// vino). Kapi su raznih veličina (veća nosi više vina), malo ih je odjednom; kap je uvijek na stijenci ili unutar
// obrisa svoje čaše, a u zraku samo u razmaku između rubova.
import { GlassShape, Wine, wetWall } from './wine';

/** Čaša na karti: vino i stopa na zaslonu (mjerilo je zajedničko); gornja je okrenuta oko sredine karte. */
export type CardGlass = { wine: Wine; fx: number; fy: number };

// Lijeno, kao gust sirup (brzine u px/s, vremena u s; sve 80 % sporije od prvih kapi – korisnik). Kap puže osnovnom brzinom (svaka ima svoju, većina malo
// sporija); jezičac raste iz površine i povlači se natrag; kap se na vrhu jezička skuplja (od – do), a vrat se
// rasteže u potezima (brzina poteza od – do).
const CRAWL = 1.12;
const TONGUE_V: [number, number] = [0.28, 0.48];
const TONGUE_BACK = 0.64;
const GROW_S: [number, number] = [8.75, 13.75];
const PULL_V: [number, number] = [0.8, 1.44];
// vrat i rep kapi su napola gumeni: krutost i prigušenje (malo preskoče i zanjišu se)
const NECK_K = 2.4;
const NECK_C = 0.5;
const TAIL_K = 3.2;
const TAIL_C = 1.1;
// kap je izdužena suza: rep (polumjer TAIL_R × kap) je TAIL_L × polumjer iza sredine čela
const TAIL_L = 1.6;
const TAIL_R = 0.32;
// stapanje s vinom (s), koliko dugo se vidi mokri trag (s), koliko je kap najbliže i najdalje od samog obrisa
// (udio širine čaše na toj visini)
const MERGE_S: [number, number] = [3.25, 5];
const TRAIL_S = 20;
const Q_LO = 0.87;
const Q_HI = 1;
// preko razmaka: koliko dugo kap na rubu visi i raste (s), koliko se dugo nit rasteže prije pucanja (s), koliki je
// udio razmaka tada nit (od – do), krutost i prigušenje niti (gumena: malo se zanjiše), ubrzanje pada (px/s²) i
// otpor zraka (1/s), kako se ostatak niti na rubu trzne natrag i koliko se dugo upija (s), koliko traje utapanje u
// vinu (s) i klizanje niz stijenku nakon udara (početna brzina od – do, px/s; gasi se u 1/s)
const HANG_S: [number, number] = [1.8, 3.2];
const STRETCH_S: [number, number] = [2.2, 5.5];
const STRETCH_TO: [number, number] = [0.42, 0.62];
const THREAD_K = 4.5;
const THREAD_C = 1.2;
const FALL_G = 90;
const FALL_DRAG = 1.1;
const STUB_K = 9;
const STUB_C = 1.8;
const STUB_S = 2.6;
const SINK_S: [number, number] = [1.3, 2.1];
const SLIDE_V: [number, number] = [2.5, 5];
const SLIDE_FADE = 0.7;
// najviše kapi odjednom, razmak između jezičaca (s), odmor pune čaše prije nego krene natrag (s)
const MAX_DROPS = 4;
// cijeli tijek kapi (jezičac, kap, nit, pad, utapanje) ide ovoliko puta brže od izvornih mjera (vlasnik, 21. 12.: +30 %)
const TEMPO = 1.3;
const TONGUE_EVERY: [number, number] = [8.75, 16.25];
const REST = 5;
// koliko vina nosi srednja kap (udio vina cijele čaše; male nose manje, velike više) – oko 4 kapi po čaši
const SHARE = 0.24;

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const rr = (a: number, b: number) => a + Math.random() * (b - a);
const pick = (p: [number, number]) => rr(p[0], p[1]);

// ——— stijenka posude ———

/** Lijeva polovica obrisa posude od kraja ruba do sredine dna (desna je zrcalna): točke, put od ruba, normala prema unutra. */
type Wall = { x: Float32Array; y: Float32Array; at: Float32Array; nx: Float32Array; ny: Float32Array; len: number };
const WALLS = new WeakMap<GlassShape, Wall>();
function wallOf(s: GlassShape): Wall {
  const had = WALLS.get(s);
  if (had) return had;
  const pts: [number, number][] = [];
  for (const p of s.bowl) {
    if (p[0] >= 0) break;
    pts.push(p);
  }
  pts.push([0, s.bowlY]);
  const n = pts.length;
  const wl: Wall = { x: new Float32Array(n), y: new Float32Array(n), at: new Float32Array(n), nx: new Float32Array(n), ny: new Float32Array(n), len: 0 };
  for (let i = 0; i < n; i++) {
    wl.x[i] = pts[i][0];
    wl.y[i] = pts[i][1];
    if (i) wl.at[i] = wl.at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    // normala prema unutra: smjer stijenke prema dnu zakrenut za četvrt kruga
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    wl.nx[i] = (b[1] - a[1]) / l;
    wl.ny[i] = -(b[0] - a[0]) / l;
  }
  wl.len = wl.at[n - 1];
  WALLS.set(s, wl);
  return wl;
}

// radna polja (bez novih nizova u svakoj sličici): točka stijenke u jedinicama čaše (x, y, normala prema unutra),
// ista točka na zaslonu (x, y, normala) i rubovi jednog oblika
const L = new Float64Array(4);
const P = new Float64Array(4);
const OX = new Float32Array(64);
const OY = new Float32Array(64);
const IX = new Float32Array(64);
const IY = new Float32Array(64);
// pola širine posude na nekoj visini i put po stijenci od ruba do nje
const HW = new Float64Array(2);

/** Točka stijenke na putu d od ruba (jedinice čaše), lokalna strana ls (−1 lijevo, +1 desno), udio širine q → L. */
function wallPt(wl: Wall, d: number, ls: number, q: number) {
  const n = wl.at.length;
  const dd = d < 0 ? 0 : d > wl.len ? wl.len : d;
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (wl.at[m] <= dd) lo = m;
    else hi = m;
  }
  const f = (dd - wl.at[lo]) / Math.max(1e-6, wl.at[hi] - wl.at[lo]);
  const x = wl.x[lo] + (wl.x[hi] - wl.x[lo]) * f;
  const nx = wl.nx[lo] + (wl.nx[hi] - wl.nx[lo]) * f;
  // uz sam rub normala je vodoravna (kap se pri usni ruba ne izvija)
  const ny = (wl.ny[lo] + (wl.ny[hi] - wl.ny[lo]) * f) * Math.min(1, dd / 8);
  const l = Math.hypot(nx, ny) || 1;
  L[0] = -ls * x * q;
  L[1] = wl.y[lo] + (wl.y[hi] - wl.y[lo]) * f;
  L[2] = (-ls * nx) / l;
  L[3] = ny / l;
}

type Trail = { x: number[]; y: number[]; t: number[]; head: [number, number]; live: boolean };
/** Ostatak niti na rubu nakon pucanja (zaslon): sidro, smjer prema razmaku, duljina i brzina trzaja, polumjer, život. */
type Stub = { x: number; y: number; dy: number; len: number; v: number; r: number; life: number };

/** Jezičac vina koji se iz površine izvuče uz stijenku (put s u px od spoja rubova; u čaši iz koje curi s < 0). */
type Tongue = {
  side: number;
  q: number;
  /** korijen na površini (prati vino) i vrh koji se drži stakla */
  base: number;
  tip: number;
  /** dokle će narasti od površine, brzina rasta i faza lijenog titranja */
  reach: number;
  v: number;
  ph: number;
  /** povlači se natrag u vino */
  back: boolean;
  /** ostatak vrata nakon otkidanja: šiljak na vrhu koji se trzne natrag (px) */
  snap: number;
  snapV: number;
  /** kap koja mu se skuplja na vrhu, koliko još kapi da i stanka prije sljedeće (s) */
  bead: Drop | null;
  more: number;
  pause: number;
  /** koliko je dugo pod vinom (s): prolazni val ga samo zalije, a tek kad ostane pod vinom, vrati se u vino */
  wet: number;
};

/**
 * Kap: skuplja se na vrhu jezička (0), visi na vratu (1), puže (2), stapa se s vinom uz stijenku (3), visi na rubu
 * (4), rasteže se u nit preko razmaka (5), pada (6), utapa se u površini vina (7).
 */
type Drop = {
  phase: number;
  /** sitna kapljica od ostatka niti (bez svog vina) */
  sat: boolean;
  /** pala je u drugu čašu i klizi niz njezinu stijenku */
  landed: boolean;
  /**
   * preko razmaka (4–7): udaljenost od osi čaše (jedinice čaše) i put od ruba čaše iz koje curi prema drugoj (px),
   * brzina pada, gdje je na rubu krenula i koliko daleko preko usne visi, rub visi/nit (napredak, trajanje), trzaj
   * repa nakon pucanja (px, brzina), utapanje (s od udara), brzina klizanja nakon udara u stijenku
   */
  a: number;
  e: number;
  ev: number;
  e0: number;
  eH: number;
  ht: number;
  hT: number;
  tl: number;
  tlv: number;
  sq: number;
  boost: number;
  side: number;
  q: number;
  qv: number;
  /**
   * polumjer (px), koliko vina nosi, koliko se skupilo (0–1), koliko je puta prešla (0–1: toliko je njenog vina već
   * u drugoj čaši, pa se jedna čaša prazni, a druga puni jednoliko) i koliko se stopila; vraća li se u svoju čašu
   */
  r: number;
  amt: number;
  out: number;
  prog: number;
  into: number;
  back: boolean;
  tongue: Tongue | null;
  /** skupljanje (s) */
  gt: number;
  /** vrat: duljina, brzina, mirovna duljina (raste u potezima), kad pukne, vuče li se i do kada, brzina poteza */
  n: number;
  nv: number;
  n0: number;
  nBreak: number;
  pulling: boolean;
  pullUntil: number;
  pv: number;
  /** čelo i rep (px, put), brzina repa, drži li se rep stakla i dokle se kap tada smije izdužiti */
  head: number;
  tail: number;
  tv: number;
  pin: boolean;
  lmax: number;
  /** brzina, osnovna brzina, koliko je puta sada želi (0 = zapela) i do kada, faza titranja */
  v: number;
  base: number;
  want: number;
  until: number;
  ph: number;
  /** stapanje: napredak, trajanje, gdje je bilo čelo i koliko je puta prešla kad je počelo; odakle je puzala */
  m: number;
  mt: number;
  mHead: number;
  mProg: number;
  from: number;
  /** koliko je dugo pod vinom svoje čaše (s) */
  wet: number;
  trail: Trail;
};

export type Hourglass = {
  /** Jedan korak i crtanje (poslije crtanja čaša): dt je vrijeme od prošle sličice, t isto vrijeme kao za drawWine. */
  frame: (g: CanvasRenderingContext2D, dt: number, t: number) => void;
};

/**
 * Pješčani sat na karti w × h: `low` (uspravna) i `up` (okrenuta oko sredine karte) imaju isti oblik i mjerilo S
 * (px po jedinici čaše) i na početku jednako vina; `level` je puna razina (udio visine posude), `colour` boja kapi.
 */
export function hourglass(w: number, h: number, S: number, low: CardGlass, up: CardGlass, level: number, colour: string): Hourglass {
  const sh = low.wine.shape;
  const wall = wallOf(sh);
  const total = low.wine.amount;
  // veličine (px): srednja kap, najveća (ne šira od trećine otvora – vitka flûte – ni prevelika za plitku coupe),
  // debljina jezička, mokri trag
  const k = clamp(S / 0.62, 0.8, 1.2);
  const R_MED = 3 * k;
  const R_CAP = clamp(Math.min(sh.rw, sh.bh * 0.4) * S * 0.3, 1.8, 4.8 * k);
  const TW = 1.15 * k;
  const TRAIL_W = 1.3 * k;
  // površina pune čaše (uspravno): tragovi suza ne smiju biti iznad mjesta do kojeg je vino bilo
  const cFull = sh.bowlY - (sh.bowlY - sh.rimY) * level;
  // na početku je vino nasumično u jednoj od dviju čaša
  let src = Math.random() < 0.5 ? low : up;
  let dst = src === low ? up : low;
  dst.wine.amount = 0;
  // vino kapi koje su se već stopile s drugom čašom
  let done = 0;
  let rest = 1.5;
  let clk = 0;
  let wait = 0;
  let lastSide = Math.random() < 0.5 ? -1 : 1;
  // koliko dugo nijedna kap nije krenula (s): pri dugom drmanju jezičci i kapi smiju dulje ostati pod vinom (od 1 do
  // najviše 6 s), da pješčani sat nikad ne stane
  let stall = 0;
  const tol = () => Math.min(6, 1 + Math.max(0, stall - 15) / 10);
  // tragovi suza u čaši koja se puni (ne svaki put, i samo ako je ta čaša već bila puna – suze nikad ne kreću iznad
  // mjesta do kojeg je vino bilo)
  let tears = Math.random() < 0.5;
  const wasFull = new Set<CardGlass>([src]);
  const tongues: Tongue[] = [];
  const drops: Drop[] = [];
  const trails: Trail[] = [];
  const stubs: Stub[] = [];

  // ——— površina vina (kao u drawWine: s valovima, da jezičac i kap točno dodiruju nacrtanu crtu vina) ———
  type Surf = { gx: number; gy: number; c: number; ex: number; ey: number; x0: number; x1: number; calm: number; tt: number };
  const mk = (): Surf => ({ gx: 0, gy: 1, c: 0, ex: 1, ey: 0, x0: -1, x1: 1, calm: 1, tt: 0 });
  const SL = mk();
  const SU = mk();
  const surfOf = (gl: CardGlass) => (gl === low ? SL : SU);
  const readSurf = (gl: CardGlass, t: number) => {
    const wn = gl.wine;
    const s = surfOf(gl);
    s.gx = wn.gx;
    s.gy = wn.gy;
    s.c = wn.c;
    s.ex = Math.cos(wn.ea);
    s.ey = -Math.sin(wn.ea);
    let a = Infinity;
    let b = -Infinity;
    for (const p of sh.bowl) {
      const u = p[0] * s.ex + p[1] * s.ey;
      if (u < a) a = u;
      if (u > b) b = u;
    }
    s.x0 = a - 6;
    s.x1 = b + 6;
    const room = clamp((wn.crit.a - Math.abs(wn.ea)) / 0.35, 0, 1);
    s.calm = room * room * (3 - 2 * room);
    s.tt = t + wn.tw;
  };
  const rawAt = (wn: Wine, s: Surf, i: number, n: number) => {
    const q = (2 * i) / (n - 1) - 1;
    return (-wn.wh[i] * 10 + Math.sin(s.tt * 1.3 + i * 0.5) * 0.8 - wn.spin * 10 * (q * q - 1 / 3)) * s.calm;
  };
  /** Koliko je točka (jedinice čaše) ispod nacrtane površine vina čaše gl (< 0: iznad). */
  const under = (gl: CardGlass, lx: number, ly: number) => {
    const wn = gl.wine;
    const s = surfOf(gl);
    const n = wn.wh.length;
    const f = clamp(((lx * s.ex + ly * s.ey - s.x0) / (s.x1 - s.x0)) * (n - 1), 0, n - 1);
    const i = Math.min(n - 2, Math.floor(f));
    const r0 = rawAt(wn, s, i, n);
    const wave = (r0 + (rawAt(wn, s, i + 1, n) - r0) * (f - i)) * wn.wf;
    return lx * s.gx + ly * s.gy - s.c - wave;
  };

  // ——— put po stijenci: s (px) od spoja rubova, < 0 u čaši iz koje curi, > 0 u čaši koja se puni ———

  /** Točka na putu s, strana zaslona `side`, udio širine q → P (zaslon: x, y, normala prema unutra); L ostaje lokalno. */
  const spot = (s: number, side: number, q: number): CardGlass => {
    const gl = s < 0 ? src : dst;
    const flip = gl === up;
    wallPt(wall, Math.abs(s) / S, flip ? -side : side, q);
    const X = gl.fx + L[0] * S;
    const Y = gl.fy + L[1] * S;
    if (flip) {
      P[0] = w - X;
      P[1] = h - Y;
      P[2] = -L[2];
      P[3] = -L[3];
    } else {
      P[0] = X;
      P[1] = Y;
      P[2] = L[2];
      P[3] = L[3];
    }
    return gl;
  };
  /** Koliko je točka na putu s, `ins` px od stakla prema unutra, ispod vina svoje čaše (jedinice čaše; < 0 iznad). */
  const depthAt = (s: number, side: number, q: number, ins: number) => {
    const gl = spot(s, side, q);
    const i = ins / S;
    return under(gl, L[0] + L[2] * i, L[1] + L[3] * i);
  };
  /** Put (px, s predznakom čaše) do mjesta gdje površina vina čaše gl dodiruje stijenku na strani `side`. */
  const contact = (gl: CardGlass, side: number, q: number, ins: number): number => {
    const ls = gl === up ? -side : side;
    const sg = gl === src ? -1 : 1;
    const i = ins / S;
    const F = (d: number) => {
      wallPt(wall, d, ls, q);
      return under(gl, L[0] + L[2] * i, L[1] + L[3] * i);
    };
    if (F(0) >= 0) return 0;
    if (F(wall.len) < 0) return sg * wall.len * S;
    let lo = 0;
    let hi = wall.len;
    for (let it = 0; it < 12; it++) {
      const m = (lo + hi) / 2;
      if (F(m) < 0) lo = m;
      else hi = m;
    }
    return (sg * (lo + hi) * S) / 2;
  };

  // ——— razmak između rubova: kap visi s ruba, rasteže se u nit i pada ravno prema drugoj čaši ———
  // os čaša, rubovi na zaslonu i razmak između njih (px)
  const AX = low.fx;
  const RIM_LOW = low.fy + sh.rimY * S;
  const RIM_UP = h - RIM_LOW;
  const GAP = RIM_LOW - RIM_UP;
  /** Točka u zraku: strana zaslona, udaljenost od osi a (jedinice čaše), put e od ruba čaše iz koje curi (px) → P. */
  const air = (side: number, a: number, e: number) => {
    P[0] = AX + side * a * S;
    P[1] = src === low ? RIM_LOW - e : RIM_UP + e;
  };
  /** Pola širine posude na visini ly (jedinice čaše) → HW[0], put po stijenci od ruba do te visine → HW[1]. */
  const halfAt = (ly: number) => {
    const n = wall.y.length;
    if (ly <= wall.y[0] || ly >= wall.y[n - 1]) {
      const i = ly <= wall.y[0] ? 0 : n - 1;
      HW[0] = -wall.x[i];
      HW[1] = wall.at[i];
      return;
    }
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (wall.y[m] <= ly) lo = m;
      else hi = m;
    }
    const f = (ly - wall.y[lo]) / Math.max(1e-6, wall.y[hi] - wall.y[lo]);
    HW[0] = -(wall.x[lo] + (wall.x[hi] - wall.x[lo]) * f);
    HW[1] = wall.at[lo] + (wall.at[hi] - wall.at[lo]) * f;
  };

  // ——— vino: koliko je još slobodno za nove kapi i koliko je u kojoj čaši ———
  // kapi s vinom (sitne kapljice od niti se ne broje)
  const live = () => {
    let n = 0;
    for (const d of drops) if (!d.sat) n++;
    return n;
  };
  const avail = () => {
    let a = total - done;
    for (const d of drops) if (!d.back) a -= d.amt;
    return a;
  };
  // koliko je puta kap prešla, toliko je njenog vina već u drugoj čaši (zbroj obiju čaša je uvijek isti); količina
  // se mijenja u sitnim skokovima (0,2 % vina, ne vidi se), jer svaka promjena u stepWine iznova traži kut do ruba
  const settle = () => {
    let f = done;
    for (const d of drops) f += d.amt * d.prog;
    f = Math.min(total, f);
    if (drops.length && Math.abs(f - dst.wine.amount) < total * 0.002) return;
    dst.wine.amount = f;
    src.wine.amount = Math.max(0, total - f);
  };

  // ——— jezičci i kapi ———
  const trailOf = (): Trail => ({ x: [], y: [], t: [], head: [0, 0], live: false });
  const startTongue = () => {
    // vino nagnuto na jednu stranu (na njoj je do ruba puno bliže): jezičac samo s te strane, nikad iz suhog dijela;
    // inače naizmjence (prednost ima druga strana od prošle)
    const rl = -contact(src, -1, 0.985, TW);
    const rd = -contact(src, 1, 0.985, TW);
    const lean = Math.abs(rl - rd) > Math.max(4, 0.15 * Math.max(rl, rd)) ? (rl < rd ? -1 : 1) : 0;
    const first = lean || (Math.random() < 0.8 ? -lastSide : lastSide);
    for (let k2 = 0; k2 < (lean ? 1 : 2); k2++) {
      const side = k2 ? -first : first;
      const had = tongues.find((T) => T.side === side);
      if (had && (!had.back || had.bead)) continue;
      const q = had ? had.q : rr(0.97, 1);
      const base = contact(src, side, q, TW);
      // do ruba mora biti mjesta za jezičac, a vino mora dodirivati stijenku na toj strani
      const room = -base;
      if (room < 3 || room > wall.len * S - 1) continue;
      const reach = clamp(room * rr(0.22, 0.42), Math.min(3, room - 1.5), room - 1.5);
      const more = Math.random() < 0.35 ? 1 : 0;
      if (had) {
        // jezičac koji se upravo povlačio ponovno krene prema rubu
        had.back = false;
        had.wet = 0;
        had.reach = Math.max(reach, had.tip - base);
        had.v = pick(TONGUE_V);
        had.more = more;
        had.pause = rr(0.5, 2);
      } else tongues.push({ side, q, base, tip: base, reach, v: pick(TONGUE_V), ph: Math.random() * 6.3, back: false, snap: 0, snapV: 0, bead: null, more, pause: rr(0.5, 2), wet: 0 });
      lastSide = side;
      return true;
    }
    return false;
  };
  /** Nova kap (većina puže malo sporije, poneka malo brže). */
  const blank = (side: number, q: number, r: number, amt: number, sat: boolean): Drop => ({
    phase: 0,
    sat,
    landed: false,
    a: 0,
    e: 0,
    ev: 0,
    e0: 0,
    eH: 0,
    ht: 0,
    hT: 1,
    tl: 0,
    tlv: 0,
    sq: 0,
    boost: 0,
    side,
    q,
    qv: 0,
    r,
    amt,
    out: 0,
    prog: 0,
    into: 0,
    back: false,
    tongue: null,
    gt: 1,
    n: 0,
    nv: 0,
    n0: 0,
    nBreak: 1,
    pulling: false,
    pullUntil: 0,
    pv: 0,
    head: 0,
    tail: 0,
    tv: 0,
    pin: false,
    lmax: 0,
    v: 0,
    base: CRAWL * (0.7 + 0.6 * Math.random() ** 1.6),
    want: 1,
    until: 0,
    ph: Math.random() * 6.3,
    m: 0,
    mt: pick(MERGE_S),
    mHead: 0,
    mProg: 0,
    from: 0,
    wet: 0,
    trail: trailOf(),
  });
  const newBead = (T: Tongue) => {
    const left = avail();
    if (left <= total * 0.004) return false;
    // male, srednje i poneka velika; veća kap nosi više vina (zadnja ponese sve što je ostalo)
    const u = Math.random();
    let r = Math.min(R_CAP, R_MED * (u < 0.4 ? rr(0.68, 0.84) : u < 0.8 ? rr(0.92, 1.12) : rr(1.3, 1.6)));
    let amt = total * SHARE * (r / R_MED) ** 2;
    if (amt > left || left - amt < total * SHARE * 0.35) {
      amt = left;
      r = clamp(R_MED * Math.sqrt(amt / (total * SHARE)), 1.6 * k, R_CAP * 1.1);
    }
    const d = blank(T.side, T.q, r, amt, false);
    d.tongue = T;
    d.gt = pick(GROW_S) * (0.75 + 0.25 * (r / R_MED));
    d.nBreak = Math.min(r * rr(2.4, 3.8) + 3, Math.max(4, -T.tip - r * 1.3));
    T.bead = d;
    drops.push(d);
    return true;
  };
  // raspoloženje kapi koja puže: dalje, neko vrijeme brže, sporije ili zapne; ponekad malo skrene (češće natrag
  // prema samom obrisu nego dalje od njega)
  const mood = (d: Drop) => {
    const r = Math.random();
    if (r < 0.18) {
      d.want = 0;
      d.until = clk + rr(4, 12);
    } else if (r < 0.36) {
      d.want = rr(1.6, 2.4);
      d.until = clk + rr(4, 10);
    } else if (r < 0.54) {
      d.want = rr(0.35, 0.65);
      d.until = clk + rr(5, 12);
    } else {
      d.want = rr(0.8, 1.25);
      d.until = clk + rr(6, 14);
    }
    if (Math.random() < 0.6) d.qv = (Math.random() - 0.5) * 0.02 + (0.95 - d.q) * 0.02;
    else d.qv *= 0.4;
  };
  // kap se otkinula s vrata: dalje puže sama, rep (ostatak vrata) se trzne prema njoj, a na jezičcu ostane šiljak
  const detach = (d: Drop, T: Tongue) => {
    const c = T.tip + d.r * 0.35 + d.n;
    d.phase = 2;
    d.head = c;
    d.from = c;
    stall = 0;
    d.tail = T.tip + d.n * 0.5;
    d.tv = 0;
    d.pin = false;
    d.v = clamp(d.nv, 0, d.base);
    d.want = 1;
    d.until = clk + rr(3, 8);
    d.trail.live = true;
    trails.push(d.trail);
    d.tongue = null;
    T.bead = null;
    T.snap = d.n * 0.45;
    T.snapV = 0;
    if (T.more > 0) {
      T.more--;
      T.pause = rr(2, 5);
    } else retract(T);
  };
  // jezičac se povlači u vino; za njim ostane mokar trag
  const retract = (T: Tongue) => {
    if (T.back) return;
    T.back = true;
    const tr = trailOf();
    const n = Math.max(2, Math.ceil((T.tip - T.base) / 2));
    for (let i = 0; i <= n; i++) {
      spot(T.base + ((T.tip - T.base) * i) / n, T.side, T.q);
      tr.x.push(P[0] + P[2] * (TW - 0.45));
      tr.y.push(P[1] + P[3] * (TW - 0.45));
      tr.t.push(clk);
    }
    trails.push(tr);
  };
  // kap se počinje stapati s vinom (druge čaše ili, ako ju je vino dohvatilo, svoje)
  const merge = (d: Drop, back: boolean) => {
    d.phase = 3;
    d.back = back;
    d.m = 0;
    d.mHead = d.head;
    d.mProg = d.prog;
    if (back) d.mt = 1.2;
    d.trail.live = false;
    const gl = spot(d.head, d.side, d.q);
    ripple(gl, L[0], L[1], d.r / R_MED);
    if (!back && !d.sat) wetDst();
  };
  // ponekad se u čaši koja se puni pokažu tragovi suza – nikad iznad mjesta do kojeg je vino bilo (puna čaša)
  const wetDst = () => {
    if (!tears || !wasFull.has(dst) || dst.wine.amount / total <= 0.35) return;
    tears = false;
    const wn = dst.wine;
    const climb = Math.min(0.55 * Math.max(0, wn.c - sh.rimY - 3), wn.c - cFull);
    if (climb > 2) wetWall(wn, climb);
  };
  // kap je stigla do ruba: prevali se preko usne i visi (dalje se crta u zraku, ravno prema drugoj čaši)
  const hang = (d: Drop) => {
    spot(d.head, d.side, d.q);
    const off = d.r - 0.45;
    const x = P[0] + P[2] * off;
    const y = P[1] + P[3] * off;
    d.phase = 4;
    d.a = Math.min(Math.abs(x - AX) / S, sh.rw - (d.r - 0.45) / S);
    d.e = src === low ? RIM_LOW - y : y - RIM_UP;
    d.e0 = d.e;
    d.eH = d.r * rr(0.45, 0.65);
    d.ht = 0;
    d.hT = pick(HANG_S);
    d.trail.live = false;
  };
  // nit pukne: gornji dio se kao guma povuče natrag na rub (i upije), donji ostatak postane sitna kapljica, a kap pada
  const born: Drop[] = [];
  const snap = (d: Drop) => {
    stall = 0;
    air(d.side, d.a, -0.3);
    stubs.push({ x: P[0], y: P[1], dy: src === low ? -1 : 1, len: d.n * 0.45, v: 0, r: Math.max(0.55, d.r * 0.3), life: 1 });
    const b = blank(d.side, d.q, Math.max(0.6, d.r * 0.26), 0, true);
    b.phase = 6;
    b.a = d.a;
    b.e = d.e - d.r * 1.3 - d.n * 0.25;
    b.mt = 0.7;
    born.push(b);
    d.phase = 6;
    d.ev = Math.max(0, d.nv * 0.5);
    d.tl = d.n * 0.3;
    d.tlv = 0;
  };
  /** Kap pada u drugoj čaši: udari u površinu vina ili u stijenku (inače pada dalje). */
  const land = (d: Drop) => {
    const lx = (dst === up ? -d.side : d.side) * d.a;
    const ly = sh.rimY + (d.e - GAP) / S;
    const ru = d.r / S;
    if (under(dst, lx, ly + ru) > -0.15 / S) {
      // u vino: spljošti se (ne šire od posude na toj visini), zatitra površina, pa polako utone
      halfAt(ly + ru);
      d.phase = 7;
      d.sq = 0;
      d.m = 0;
      d.mt = d.sat ? 0.7 : pick(SINK_S);
      d.mProg = d.prog;
      d.lmax = Math.max(d.r, (HW[0] - d.a) * S - 0.45);
      ripple(dst, lx, ly + ru, d.r / R_MED);
      if (!d.sat) wetDst();
      return;
    }
    halfAt(ly + ru * 0.5);
    if (d.a + ru < HW[0] - 0.45 / S && ly + ru < sh.bowlY) return;
    // u stijenku: razmaže se niz nju (čelo odleti naprijed, rep zaostane), ostavlja trag i klizi do vina
    d.phase = 2;
    d.landed = true;
    d.q = clamp((d.a + (d.r - 0.45) / S) / Math.max(1e-3, HW[0]), Q_LO, Q_HI);
    const s0 = HW[1] * S;
    d.head = s0 + d.r * 1.1;
    d.tail = Math.max(0, s0 - d.r * 0.6);
    d.tv = 0;
    d.pin = false;
    d.from = d.head;
    d.boost = clamp(d.ev * 0.1, SLIDE_V[0], SLIDE_V[1]);
    d.v = d.boost;
    d.want = 1;
    d.until = clk + rr(3, 8);
    d.wet = 0;
    d.trail = trailOf();
    d.trail.live = true;
    trails.push(d.trail);
  };
  // sitni val na mjestu gdje se kap stopila s vinom (jedinice čaše)
  const ripple = (gl: CardGlass, lx: number, ly: number, f: number) => {
    const wn = gl.wine;
    const s = surfOf(gl);
    const n = wn.wv.length;
    const i = clamp(Math.round(((lx * s.ex + ly * s.ey - s.x0) / (s.x1 - s.x0)) * (n - 1)), 0, n - 1);
    wn.wv[i] += 1.4 * f;
    if (i > 0) wn.wv[i - 1] += 0.7 * f;
    if (i < n - 1) wn.wv[i + 1] += 0.7 * f;
  };

  const stepTongues = (dt: number) => {
    let j = 0;
    for (let i = 0, n = tongues.length; i < n; i++) {
      const T = tongues[i];
      // korijen je uvijek na površini vina (prati njihanje i valove), vrh se drži stakla; kad vino na toj strani
      // posve ode od stijenke, jezičac ostane gdje je bio
      const b = contact(src, T.side, T.q, TW);
      if (b > -(wall.len * S - 1)) T.base = b;
      if (!T.back) {
        // lijeno raste prema rubu; kad se vino spusti, predug jezičac se polako slegne za njim
        if (T.tip - T.base < T.reach) T.tip = Math.min(T.base + T.reach, T.tip + T.v * (0.6 + 0.4 * Math.sin(clk * 0.45 + T.ph)) * dt);
        else if (T.tip - T.base > T.reach + 3) T.tip -= TONGUE_BACK * 0.5 * dt;
        T.tip = Math.min(T.tip, -1);
        if (!T.bead) {
          if (T.pause > 0) T.pause -= dt;
          else if (T.tip - T.base > 2 && live() < MAX_DROPS && !newBead(T)) retract(T);
        }
      } else T.tip -= (TONGUE_BACK + 0.08 * (T.tip - T.base)) * dt;
      // šiljak koji je ostao od vrata trzne se natrag (malo preskoči)
      if (T.snap > 0 || T.snapV !== 0) {
        T.snapV += (-4.5 * T.snap - 1.4 * T.snapV) * dt;
        T.snap += T.snapV * dt;
        if (T.snap <= 0) {
          T.snap = 0;
          T.snapV = 0;
        }
      }
      // povukao se, ili ga je vino prekrilo (nagib) dulje od prolaznog vala: nestane, a kap koja se skupljala
      // vrati se u vino
      const covered = T.tip - T.base < (T.back ? 0.6 : -0.3);
      T.wet = covered ? T.wet + dt : 0;
      if ((covered && T.back) || T.wet > tol()) {
        if (T.bead) {
          const d = T.bead;
          d.head = T.tip + d.r * 0.35 + d.n;
          d.tail = d.head - d.r * TAIL_L;
          d.tongue = null;
          merge(d, true);
        }
        continue;
      }
      tongues[j++] = T;
    }
    tongues.length = j;
  };

  // dokle kap mora puzati: gdje vino čaše koja se puni dodiruje stijenku (po strani; jednom po sličici, kad zatreba)
  const ends = [0, 0];
  let endsAt = -1;
  let fno = 0;
  const endOf = (side: number) => {
    if (endsAt !== fno) {
      endsAt = fno;
      ends[0] = contact(dst, -1, 0.95, R_MED - 0.45);
      ends[1] = contact(dst, 1, 0.95, R_MED - 0.45);
    }
    return ends[side > 0 ? 1 : 0];
  };
  const stepDrops = (dt: number) => {
    let j = 0;
    for (let i = 0, n = drops.length; i < n; i++) {
      const d = drops[i];
      const T = d.tongue;
      if (d.phase === 0 && T) {
        // skuplja se na vrhu jezička (vino iz čaše ulazi u kap)
        d.out = Math.min(1, d.out + dt / d.gt);
        d.prog = Math.max(d.prog, 0.12 * d.out);
        if (d.out >= 1) {
          d.phase = 1;
          d.pullUntil = clk + rr(0.8, 2.5);
        }
      } else if (d.phase === 1 && T) {
        // visi na vratu: vrat se rasteže u potezima, između njih zastane, ponekad se malo vrati; sama duljina ide
        // za tim kao opruga (napola gumena), pa se kap malo zanjiše
        if (clk >= d.pullUntil) {
          if (d.pulling) {
            d.pulling = false;
            d.pullUntil = clk + rr(0.8, 2.6);
            if (Math.random() < 0.35) {
              d.n0 = Math.max(0, d.n0 - rr(0.5, 1.2));
              d.nv -= 0.5;
            }
          } else {
            d.pulling = true;
            d.pullUntil = clk + rr(1.5, 3.5);
            d.pv = pick(PULL_V);
            d.nv += rr(0.5, 1.3);
          }
        }
        if (d.pulling) d.n0 += d.pv * dt;
        d.nv += (NECK_K * (d.n0 - d.n) - NECK_C * d.nv) * dt;
        d.n = Math.max(0, d.n + d.nv * dt);
        d.prog = Math.max(d.prog, 0.12 + 0.08 * Math.min(1, d.n / d.nBreak));
        const c = T.tip + d.r * 0.35 + d.n;
        // vrat pukne kad se dovoljno istanji (ili je kap već na rubu)
        if (d.n >= d.nBreak || c >= -d.r * 0.6) detach(d, T);
      } else if (d.phase === 2) {
        // puže: osnovna brzina × raspoloženje, uz sitno titranje; zapne brzo, a kreće mekše
        if (clk >= d.until) mood(d);
        let aim = d.base * d.want * (1 + 0.12 * Math.sin(clk * 0.25 + d.ph));
        // nakon udara u stijenku druge čaše najprije sklizne, pa se uspori do puzanja
        if (d.boost > 0) {
          aim += d.boost;
          d.boost = d.boost > 0.05 ? d.boost * Math.exp(-SLIDE_FADE * dt) : 0;
        }
        d.v += (aim - d.v) * Math.min(1, dt * (aim < d.v ? 0.7 : 0.3));
        const L0 = d.r * TAIL_L;
        // dok se rep drži stakla, kap se izdužuje i čelo ide sve teže
        const st = d.pin ? clamp((d.head - d.tail - L0) / Math.max(0.1, d.lmax - L0), 0, 1) : 0;
        d.head += d.v * (1 - 0.6 * st) * dt;
        // skreće samo dok se kreće
        d.q += d.qv * dt * Math.min(1, d.v / d.base);
        if (d.q > Q_HI || d.q < Q_LO) {
          d.q = clamp(d.q, Q_LO, Q_HI);
          d.qv *= -0.6;
        }
        if (d.pin) {
          d.tv = 0;
          // rep se odlijepi i dostigne čelo (gumeno: malo preskoči)
          if (d.head - d.tail > d.lmax) d.pin = false;
        } else {
          d.tv += (TAIL_K * (d.head - L0 - d.tail) - TAIL_C * d.tv) * dt;
          d.tail += d.tv * dt;
          // (u drugoj čaši rep ne ide preko ruba natrag)
          if (d.landed && d.tail < 0) d.tail = 0;
          // smirio se: ponekad se rep opet uhvati za staklo
          if (Math.abs(d.head - L0 - d.tail) < 0.25 && Math.abs(d.tv) < 0.3 && Math.random() < dt * 0.2) {
            d.pin = true;
            d.lmax = L0 + d.r * rr(0.9, 2);
          }
        }
        const rh = d.r;
        const rt = d.r * TAIL_R;
        if (!d.landed) {
          d.prog = Math.max(d.prog, 0.2 + 0.25 * clamp((d.head - d.from) / Math.max(1, -d.from), 0, 1));
          // stigla do ruba čaše: prevali se preko usne
          if (d.head >= -d.r * 0.6) hang(d);
          else {
            // vino njene čaše ju je prekrilo (nagib) dulje od prolaznog vala: vrati se u vino
            const under = (d.tail < 0 && depthAt(d.tail, d.side, d.q, rt - 0.45) > 0) || depthAt(d.head, d.side, d.q, rh - 0.45) > 0;
            d.wet = under ? d.wet + dt : 0;
            if (d.wet > tol()) merge(d, true);
          }
        } else {
          // klizi u drugoj čaši do njenog vina (ili do dna prazne)
          const end = endOf(d.side);
          d.prog = Math.max(d.prog, 0.8 + 0.15 * clamp((d.head - d.from) / Math.max(1, end - d.from), 0, 1));
          if (d.head >= wall.len * S - rh * 0.6 || depthAt(d.head + rh * 0.8, d.side, d.q, rh - 0.45) > -0.2 / S) merge(d, false);
        }
      } else if (d.phase === 3) {
        // stapa se: kap utone u vino i vino prijeđe u čašu (ili se vrati u svoju)
        d.m = Math.min(1, d.m + dt / d.mt);
        d.into = d.m * d.m * (3 - 2 * d.m);
        d.prog = d.back ? d.mProg * (1 - d.into) : d.mProg + (1 - d.mProg) * d.into;
        if (!d.back) d.head = Math.min(wall.len * S, d.mHead + d.r * 0.9 * d.m);
        d.tv += (TAIL_K * (d.head - d.r * TAIL_L - d.tail) - TAIL_C * d.tv) * dt;
        d.tail += d.tv * dt;
        if (d.landed && d.tail < 0) d.tail = 0;
        if (d.m >= 1) {
          if (!d.back) done += d.amt;
          continue;
        }
      } else if (d.phase === 4) {
        // visi na rubu: lijeno se prevali preko usne i naraste (rep se uvuče u nju)
        d.ht = Math.min(1, d.ht + dt / d.hT);
        const f = d.ht * d.ht * (3 - 2 * d.ht);
        d.e = d.e0 + (d.eH - d.e0) * f;
        d.tv += (TAIL_K * (-d.r * 0.4 - d.tail) - TAIL_C * d.tv) * dt;
        d.tail += d.tv * dt;
        d.prog = Math.max(d.prog, 0.45 + 0.05 * f);
        if (d.ht >= 1) {
          d.phase = 5;
          d.n = 0;
          d.nv = 0;
          d.n0 = 0;
          d.nBreak = Math.max(3, Math.min(GAP * pick(STRETCH_TO), GAP - d.eH - d.r * 1.6 - 1.5));
          // (rasteže se u prosjeku oko 2/3 te brzine, pa ukupno traje koliko je izvučeno)
          d.pv = (1.5 * d.nBreak) / pick(STRETCH_S);
        }
      } else if (d.phase === 5) {
        // nit preko razmaka: rasteže se lijeno, a sve brže kako se tanji (kao med); gumena je, pa se kap malo zanjiše
        const f = clamp(d.n / d.nBreak, 0, 1);
        d.n0 += d.pv * (0.45 + 1.1 * f) * (0.75 + 0.25 * Math.sin(clk * 1.7 + d.ph)) * dt;
        d.nv += (THREAD_K * (d.n0 - d.n) - THREAD_C * d.nv) * dt;
        d.n = Math.max(0, d.n + d.nv * dt);
        d.e = d.eH + d.n;
        d.prog = Math.max(d.prog, 0.5 + 0.1 * f);
        if (d.n >= d.nBreak) snap(d);
      } else if (d.phase === 6) {
        // pada sve brže ravno prema drugoj čaši; ostatak niti na njoj se trzne u kap
        d.ev += (FALL_G - FALL_DRAG * d.ev) * dt;
        d.e += d.ev * dt;
        d.tlv += (-TAIL_K * 3 * d.tl - TAIL_C * 2 * d.tlv) * dt;
        d.tl += d.tlv * dt;
        d.prog = Math.max(d.prog, 0.6 + 0.2 * clamp(d.e / GAP, 0, 1));
        if (d.e + d.r >= GAP) land(d);
      } else if (d.phase === 7) {
        // utapa se u vinu: spljošti se pri udaru, pa polako utone
        d.sq += dt;
        d.m = Math.min(1, d.m + dt / d.mt);
        d.into = d.m * d.m * (3 - 2 * d.m);
        d.prog = d.mProg + (1 - d.mProg) * d.into;
        if (d.m >= 1) {
          done += d.amt;
          continue;
        }
      }
      drops[j++] = d;
    }
    drops.length = j;
    if (born.length) {
      for (const b of born) drops.push(b);
      born.length = 0;
    }
  };
  // ostaci niti na rubu: trzaj natrag (gumeno, malo preskoči) i upijanje
  const stepStubs = (dt: number) => {
    let j = 0;
    for (const b of stubs) {
      b.v += (-STUB_K * b.len - STUB_C * b.v) * dt;
      b.len += b.v * dt;
      b.life -= dt / STUB_S;
      if (b.life > 0) stubs[j++] = b;
    }
    stubs.length = j;
  };

  // ——— crtanje: kružići i pruge uz stijenku, svi u istom smjeru obilaska (zbrajaju se u jedan oblik) ———
  const glint: number[] = [];
  let rec: number[] | null = null;
  /** Kružić kapi na putu c, polumjer r; uz staklo (vanjski rub tik uz crtu) ili, dalje od obrisa, `hmax` od stakla. */
  const ball = (g: CanvasRenderingContext2D, c: number, r: number, side: number, q: number, sym: number, hmax: number, shine: boolean) => {
    spot(c, side, q);
    const off = (1 - sym) * (r - 0.45) + sym * (hmax - 0.45);
    const x = P[0] + P[2] * off;
    const y = P[1] + P[3] * off;
    g.moveTo(x + r, y);
    g.arc(x, y, r, 0, Math.PI * 2);
    if (shine && r >= 1.4) glint.push(x - r * 0.32, y - r * 0.36, r * 0.3);
    if (rec) for (let a = 0; a < 12; a++) rec.push(x + r * Math.cos(a * 0.5236), y + r * Math.sin(a * 0.5236));
  };
  /**
   * Pruga uz stijenku od a do b (px po putu), pola širine od ra do rb. Oblik `wn`: < 0 ravno (jezičac); 0…
   * nit debela wn koja se pri početku širi u konus (ra), a pri kraju u rame kapi (rb), kao med koji se rasteže;
   * NaN je suza (od repa ra glatko do čela rb). Proširenje fl na početku (fd > 0) ili kraju (fd < 0) gubi se kroz
   * |fd| px; `pinch` stanji sredinu (rastegnuta kap).
   */
  const strip = (g: CanvasRenderingContext2D, a: number, b: number, side: number, q: number, ra: number, rb: number, wn: number, fl: number, fd: number, sym: number, hmax: number, pinch = 0) => {
    if (b - a < 0.2) return;
    const n = Math.min(63, Math.max(3, Math.ceil((b - a) / 1.8)));
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const s = a + (b - a) * u;
      spot(s, side, q);
      let hw = ra + (rb - ra) * u;
      if (wn !== wn) hw = (ra + (rb - ra) * Math.sin(u * 1.5708)) * (1 - pinch * Math.sin(u * 3.1416));
      else if (wn >= 0) hw = wn + (ra - wn) * Math.exp(-((s - a) / 1.6)) + (rb - wn) * Math.exp(-((b - s) / (1.1 * rb + 0.4)));
      if (fl > 0) hw += fl * Math.exp(-(fd > 0 ? s - a : b - s) / Math.abs(fd));
      hw = Math.max(0.2, hw);
      const off = (1 - sym) * (hw - 0.45) + sym * (hmax - 0.45);
      const cx = P[0] + P[2] * off;
      const cy = P[1] + P[3] * off;
      OX[i] = cx - P[2] * hw;
      OY[i] = cy - P[3] * hw;
      IX[i] = cx + P[2] * hw;
      IY[i] = cy + P[3] * hw;
    }
    emit(g, n);
  };
  /** Obris pruge iz OX/OY (jedan rub) i IX/IY (drugi), n + 1 točaka. */
  const emit = (g: CanvasRenderingContext2D, n: number) => {
    // smjer obilaska: isti kao kod arc (pozitivna površina), inače bi se preklapanja izbušila
    let area = 0;
    for (let i = 0; i < n; i++) area += OX[i] * OY[i + 1] - OX[i + 1] * OY[i];
    area += OX[n] * IY[n] - IX[n] * OY[n];
    for (let i = n; i > 0; i--) area += IX[i] * IY[i - 1] - IX[i - 1] * IY[i];
    area += IX[0] * OY[0] - OX[0] * IY[0];
    if (area >= 0) {
      g.moveTo(OX[0], OY[0]);
      for (let i = 1; i <= n; i++) g.lineTo(OX[i], OY[i]);
      for (let i = n; i >= 0; i--) g.lineTo(IX[i], IY[i]);
    } else {
      g.moveTo(IX[0], IY[0]);
      for (let i = 1; i <= n; i++) g.lineTo(IX[i], IY[i]);
      for (let i = n; i >= 0; i--) g.lineTo(OX[i], OY[i]);
    }
    g.closePath();
    if (rec) for (let i = 0; i <= n; i++) rec.push(OX[i], OY[i], IX[i], IY[i]);
  };
  /**
   * Ravna pruga na zaslonu od A do B (nit preko razmaka, rep kapi u padu), pola širine kao kod strip: wn < 0 ravno od
   * ra do rb; inače nit debela wn koja se na početku širi u konus ra (kroz ka px), a na kraju u rame kapi rb.
   */
  const rope = (g: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, ra: number, rb: number, wn: number, ka = 1.6) => {
    const len = Math.hypot(bx - ax, by - ay);
    if (len < 0.2) return;
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    const n = Math.min(63, Math.max(3, Math.ceil(len / 1.8)));
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const s = len * u;
      const x = ax + (bx - ax) * u;
      const y = ay + (by - ay) * u;
      const hw = Math.max(0.2, wn < 0 ? ra + (rb - ra) * u : wn + (ra - wn) * Math.exp(-s / ka) + (rb - wn) * Math.exp(-(len - s) / (1.1 * rb + 0.4)));
      OX[i] = x - nx * hw;
      OY[i] = y - ny * hw;
      IX[i] = x + nx * hw;
      IY[i] = y + ny * hw;
    }
    emit(g, n);
  };
  /** Kap u zraku (ili spljoštena u vinu): elipsa, rx vodoravno, ry uspravno. */
  const blob = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, shine: boolean) => {
    g.moveTo(x + rx, y);
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    const m = Math.min(rx, ry);
    if (shine && m >= 1.4) glint.push(x - rx * 0.32, y - ry * 0.36, m * 0.3);
    if (rec) for (let a = 0; a < 12; a++) rec.push(x + rx * Math.cos(a * 0.5236), y + ry * Math.sin(a * 0.5236));
  };
  // kap dalje od samog obrisa (na stražnjoj stijenci) je okrugla sa svih strana, uz obris se drži crte
  const symOf = (q: number) => clamp(((1 - q) * sh.rw * S - 0.4) / 1.6, 0, 1);

  const drawTongue = (g: CanvasRenderingContext2D, T: Tongue) => {
    // od površine (malo uronjen, da se ne vidi šav) do vrha: deblji pri korijenu, kao vino koje se popelo uz staklo
    strip(g, T.base - 1.2, T.tip, T.side, T.q, TW * 1.05, TW * 0.85, -1, TW * 0.9, 2.4, 0, 0);
    ball(g, T.tip, TW * 0.85, T.side, T.q, 0, 0, false);
    if (T.snap > 0.25) strip(g, T.tip, T.tip + T.snap, T.side, T.q, TW * 0.85, 0.3, -1, 0, 0, 0, 0);
  };
  const drawDrop = (g: CanvasRenderingContext2D, d: Drop) => {
    if (d.phase >= 4) {
      drawAir(g, d);
      return;
    }
    const T = d.tongue;
    if (d.phase <= 1 && T) {
      // kap na vrhu jezička: raste, pa visi na vratu koji se rasteže i tanji
      const rb = d.r * Math.sqrt(Math.max(0.02, d.out));
      const c = T.tip + d.r * 0.35 * Math.sqrt(d.out) + d.n;
      if (d.n > 0.2) {
        // nit se tanji što je dulja
        const f = clamp(d.n / d.nBreak, 0, 1);
        strip(g, T.tip, c, d.side, d.q, TW * 0.85, rb * 0.95, Math.max(0.3, Math.min(TW * 0.8, rb * (0.5 - 0.38 * Math.pow(f, 0.7)))), 0, 0, 0, 0);
      }
      ball(g, c, rb, d.side, d.q, 0, rb, true);
      return;
    }
    // kap sama na stijenci: izdužena suza (okruglo čelo, rep se glatko sužava); rastegnuta se u sredini stanji (gumeno)
    const shrink = d.phase === 3 ? Math.pow(1 - d.m, 0.7) : 1;
    const len = d.head - d.tail;
    const st = clamp((len - d.r * TAIL_L) / (d.r * 2.2), 0, 1);
    const rh = d.r * (1 - 0.12 * st) * shrink;
    const rt = d.r * TAIL_R * (1 - 0.35 * st) * shrink;
    const sym = symOf(d.q);
    if (rh < 0.25) return;
    if (len > rh - rt + 0.2) {
      ball(g, d.tail, rt, d.side, d.q, sym, rh, false);
      strip(g, d.tail, d.head, d.side, d.q, rt, rh, NaN, 0, 0, sym, rh, 0.4 * st);
    }
    ball(g, d.head, rh, d.side, d.q, sym, rh, true);
    // mokri trag za repom
    if (d.phase === 2) {
      spot(d.tail, d.side, d.q);
      const off = (1 - sym) * (rt - 0.45) + sym * (rh - 0.45);
      const x = P[0] + P[2] * off;
      const y = P[1] + P[3] * off;
      const tr = d.trail;
      const n = tr.x.length;
      if (!n || Math.abs(x - tr.x[n - 1]) + Math.abs(y - tr.y[n - 1]) > 2.5) {
        tr.x.push(x);
        tr.y.push(y);
        tr.t.push(clk);
      }
      tr.head[0] = x;
      tr.head[1] = y;
    }
  };
  // kap na rubu, u niti, u padu i u vinu (smjer prema drugoj čaši na zaslonu je dy)
  const drawAir = (g: CanvasRenderingContext2D, d: Drop) => {
    const dy = src === low ? -1 : 1;
    if (d.phase === 4) {
      // visi na rubu: ostatak tijela uz stijenku do usne, a kap se prevaljuje preko nje i raste
      const f = d.ht * d.ht * (3 - 2 * d.ht);
      const r = d.r * (0.88 + 0.12 * f);
      if (d.tail < -0.5) strip(g, d.tail, -0.2, d.side, d.q, d.r * TAIL_R, d.r * 0.55, NaN, 0, 0, 0, 0);
      air(d.side, d.a, d.e);
      blob(g, P[0], P[1], r, r * (1 + 0.08 * f), true);
    } else if (d.phase === 5) {
      // nit: na usni debelo podnožje, nit se tanji što je dulja, a kap se izdužuje
      const f = clamp(d.n / d.nBreak, 0, 1);
      const rx = d.r * (1 - 0.14 * f);
      const ry = d.r * (1 + 0.32 * f);
      const foot = d.r * (0.62 - 0.2 * f);
      air(d.side, d.a, -d.r * 0.3);
      const ax = P[0];
      const ay = P[1];
      air(d.side, d.a, d.e);
      blob(g, ax, ay, foot, foot, false);
      rope(g, ax, ay, P[0], P[1] - dy * ry * 0.3, foot, rx * 0.85, Math.max(0.3, d.r * (0.42 - 0.34 * Math.pow(f, 0.7))), 2 + d.r * 0.6);
      blob(g, P[0], P[1], rx, ry, true);
    } else if (d.phase === 6) {
      // pada: malo izdužena, a ostatak niti se trzne u nju
      const el = Math.min(0.16, d.ev / 300);
      const rx = d.r * (1 - el * 0.5);
      const ry = d.r * (1 + el);
      air(d.side, d.a, d.e);
      if (d.tl > 0.3) rope(g, P[0], P[1], P[0], P[1] - dy * (ry * 0.6 + d.tl), rx * 0.8, 0.3, -1);
      blob(g, P[0], P[1], rx, ry, !d.sat);
    } else {
      // u vinu: pri udaru se spljošti (dno ostaje na površini), pa se smanjuje i tone
      const fl = d.sq < 0.12 ? d.sq / 0.12 : Math.max(0, 1 - (d.sq - 0.12) / 0.5);
      const vis = Math.pow(1 - d.m, 0.7);
      const ry = d.r * (1 - 0.45 * fl);
      const rx = Math.min(d.r * (1 + 0.55 * fl), d.lmax) * vis;
      if (rx < 0.25) return;
      air(d.side, d.a, d.e + (d.r - ry) + d.r * 0.8 * d.into);
      blob(g, P[0], P[1], rx, ry * vis, false);
    }
  };
  // ostatak niti na rubu: kratak šiljak s kapljicom koji se trzne natrag i upije
  const drawStub = (g: CanvasRenderingContext2D, b: Stub) => {
    const lf = Math.sqrt(b.life);
    const r = b.r * lf;
    if (r < 0.2) return;
    blob(g, b.x, b.y, r * 1.25, r * 1.25, false);
    const len = Math.max(0, b.len);
    if (len > 0.3) {
      rope(g, b.x, b.y, b.x, b.y + b.dy * len, r * 1.1, r * 0.7, -1);
      blob(g, b.x, b.y + b.dy * len, r, r, false);
    }
  };
  // mokri tragovi: svježa polovica jasnija, starija blijeda (dva poteza za sve tragove)
  const drawTrails = (g: CanvasRenderingContext2D) => {
    const e0 = clk - TRAIL_S / 2;
    let j = 0;
    for (const tr of trails) {
      let k2 = 0;
      while (k2 < tr.t.length && tr.t[k2] < clk - TRAIL_S) k2++;
      if (k2) {
        tr.x.splice(0, k2);
        tr.y.splice(0, k2);
        tr.t.splice(0, k2);
      }
      if (tr.t.length || tr.live) trails[j++] = tr;
    }
    trails.length = j;
    if (!j) return;
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'bevel';
    g.lineWidth = TRAIL_W;
    g.strokeStyle = colour;
    for (let band = 0; band < 2; band++) {
      g.beginPath();
      let any = false;
      for (const tr of trails) {
        const n = tr.t.length;
        let c0 = 0;
        while (c0 < n && tr.t[c0] <= e0) c0++;
        // starija polovica (s prvom točkom svježe, da se nastavlja) ili svježa do same kapi
        const a = band === 0 ? 0 : Math.min(c0, n - 1);
        const z = band === 0 ? Math.min(c0, n - 1) : n - 1;
        const head = band === 1 && tr.live ? tr.head : null;
        if (a < 0 || (z <= a && !(head && n))) continue;
        g.moveTo(tr.x[a], tr.y[a]);
        for (let i = a + 1; i <= z; i++) g.lineTo(tr.x[i], tr.y[i]);
        if (head) g.lineTo(head[0], head[1]);
        any = true;
      }
      if (!any) continue;
      g.globalAlpha = band === 0 ? 0.09 : 0.22;
      g.stroke();
    }
    g.restore();
  };

  // samo u testnoj verziji: stanje kapi za provjere, obrisi nacrtanih oblika i ubrzani sat kapi
  const STRESS = process.env.EXPO_PUBLIC_STRESS === '1' && typeof window !== 'undefined';
  const win = (STRESS ? window : {}) as unknown as Record<string, unknown>;
  let shapes: number[][] = [];
  const ms = { step: 0, trails: 0, shapes: 0, n: 0 };
  if (STRESS) {
    const ids = new WeakMap<object, number>();
    let nid = 0;
    const id = (o: object) => {
      let v = ids.get(o);
      if (!v) ids.set(o, (v = ++nid));
      return v;
    };
    const PH = ['skuplja', 'vrat', 'puze', 'stapa', 'rub', 'nit', 'pada', 'utapa'];
    const nm = (gl: CardGlass) => (gl === up ? 'gore' : 'dolje');
    win.__kapi = () => {
      let moved = 0;
      for (const d of drops) moved += d.amt * d.prog;
      return {
        smjer: src === up ? 'gore→dolje' : 'dolje→gore',
        odmor: rest,
        sat: clk,
        gore: up.wine.amount / total,
        dolje: low.wine.amount / total,
        gotovo: done / total,
        putuje: moved / total,
        geo: { w, h, S, fx: low.fx, fy: low.fy, kind: sh.kind, bowl: sh.bowl, rimY: sh.rimY, bowlY: sh.bowlY, rw: sh.rw, razmak: GAP, rubGore: RIM_UP, rubDolje: RIM_LOW },
        ostaci: stubs.length,
        // koliko je od vina do ruba čaše iz koje curi uz lijevu i desnu stijenku (px; manje = vino je nagnuto tamo)
        doRuba: [-contact(src, -1, 0.985, TW), -contact(src, 1, 0.985, TW)],
        jezici: tongues.map((T) => ({ id: id(T), strana: T.side, korijen: T.base, vrh: T.tip, duljina: T.tip - T.base, natrag: T.back, kap: T.bead ? id(T.bead) : 0 })),
        kapi: drops.map((d) => {
          if (d.phase >= 4) {
            air(d.side, d.a, d.e);
            return { id: id(d), faza: PH[d.phase], sitna: d.sat, strana: d.side, r: d.r, a: d.a, e: d.e, brzina: d.ev, nit: d.n, puca: d.nBreak, preslo: d.prog, udio: d.amt / total, casa: d.e < 0 ? nm(src) : d.e > GAP ? nm(dst) : 'razmak', x: P[0], y: P[1] };
          }
          const s = d.phase <= 1 && d.tongue ? d.tongue.tip + d.r * 0.35 * Math.sqrt(d.out) + d.n : d.head;
          const gl = spot(s, d.side, d.q);
          const ins = (d.r - 0.45) / S;
          const dub = under(gl, L[0] + L[2] * ins, L[1] + L[3] * ins) * S;
          return { id: id(d), faza: PH[d.phase], sitna: d.sat, palo: d.landed, strana: d.side, s, rep: d.tail, r: d.r, v: d.v, osnovna: d.base, zeli: d.want, q: d.q, drzi: d.pin, vrat: d.n, puca: d.nBreak, izaslo: d.out, preslo: d.prog, uslo: d.into, natrag: d.back, udio: d.amt / total, casa: nm(gl), x: P[0], y: P[1], dubina: dub };
        }),
        oblici: shapes,
        ms,
      };
    };
  }

  return {
    frame(g, dt, t) {
      const dd = (STRESS ? dt * (Number(win.__kapiBrzina) || 1) : dt) * TEMPO;
      const t0 = STRESS ? performance.now() : 0;
      fno++;
      readSurf(low, t);
      readSurf(up, t);
      // (u više kraćih koraka: gumene opruge ostaju mirne i kad je sličica duga)
      for (let left = dd; left > 1e-6; ) {
        const st = Math.min(left, 0.05);
        left -= st;
        clk += st;
        // pješčani sat: odmor (puna čaša se njiše), pa jezičci i kapi u drugu čašu; kad sve prijeđe, uloge se zamijene
        if (rest > 0) rest -= st;
        else if (avail() > total * 0.004) {
          wait -= st;
          stall += st;
          let growing = 0;
          for (const T of tongues) if (!T.back) growing++;
          if (wait <= 0 && live() < MAX_DROPS && growing < 2) wait = startTongue() ? pick(TONGUE_EVERY) : 1;
        } else if (!drops.length && !tongues.length) {
          const was = src;
          src = dst;
          dst = was;
          wasFull.add(src);
          done = 0;
          stall = 0;
          rest = REST;
          wait = rr(0.5, 2);
          tears = Math.random() < 0.5;
        }
        stepTongues(st);
        stepDrops(st);
        stepStubs(st);
      }
      settle();
      const t1 = STRESS ? performance.now() : 0;
      // crtanje
      drawTrails(g);
      const t2 = STRESS ? performance.now() : 0;
      if (STRESS) {
        ms.step += t1 - t0;
        ms.trails += t2 - t1;
        ms.n++;
      }
      if (!tongues.length && !drops.length && !stubs.length) return;
      rec = STRESS && win.__kapiObrisi ? [] : null;
      if (rec) shapes = [];
      glint.length = 0;
      g.fillStyle = colour;
      g.beginPath();
      for (const T of tongues) {
        drawTongue(g, T);
        if (rec) {
          shapes.push(rec);
          rec = [];
        }
      }
      for (const d of drops) {
        drawDrop(g, d);
        if (rec) {
          shapes.push(rec);
          rec = [];
        }
      }
      for (const b of stubs) {
        drawStub(g, b);
        if (rec) {
          shapes.push(rec);
          rec = [];
        }
      }
      g.fill();
      if (glint.length) {
        g.fillStyle = 'rgba(255,250,240,.5)';
        g.beginPath();
        for (let i = 0; i < glint.length; i += 3) {
          g.moveTo(glint[i] + glint[i + 2], glint[i + 1]);
          g.arc(glint[i], glint[i + 1], glint[i + 2], 0, Math.PI * 2);
        }
        g.fill();
      }
      if (STRESS) ms.shapes += performance.now() - t2;
    },
  };
}
