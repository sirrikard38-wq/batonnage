// Vino u čaši za pozadine Traži: čaša je nacrtana na zaslonu, a vino „sjedi” prema stvarnom dolje, kao u pravoj
// čaši – površina je vodoravna. Kad je mobitel nagnut toliko da vino dođe do ruba, malo vina iscuri preko nižeg
// dijela ruba (najviše oko četvrtine), a ostatak ostane uz rub; kad se mobitel uspravi, čaša se polako ponovno
// napuni. Kad je mobitel naopako (180°), iz čaše kapa: točno 15 kapljica u minuti, u nasumičnim trenucima
// (svaka minuta ima svoj raspored), dokle god je mobitel naopako.
// Vinske suze kao u pravoj čaši: staklo je mokro samo dokle je nacrtano vino stvarno došlo (nagib, valovi,
// vrtnja). Iznad vina ostane tanak, povezan sloj zalijepljen za staklo koji se polako povlači prema vinu; kad se
// vino smiri, na njegovu gornjem rubu nastanu meki lukovi, a iz njih cure suze s kapljicom na dnu (vidi `Wall`).

import { GLASSES } from '../../data/glasses';

export type Pt = [number, number];
/** Prvih šest su ručno oblikovani; ostali (iso…kristal) izvedeni su iz crteža u data/glasses.ts (`fromDrawing`). */
export type GlassKind = 'bordeaux' | 'burgundy' | 'bijelo' | 'flute' | 'coupe' | 'desert' | 'iso' | 'tulipan' | 'bez_stalka' | 'dekanter' | 'kristal' | 'desertna';
type HandKind = 'bordeaux' | 'burgundy' | 'bijelo' | 'flute' | 'coupe' | 'desert';

/** Oblik čaše (mjere u jedinicama čaše; ishodište = sredina stope, gore je negativno). */
const SHAPES: Record<HandKind, { rw: number; mw: number; bh: number; sl: number; fw: number }> = {
  bordeaux: { rw: 40, mw: 44, bh: 120, sl: 95, fw: 32 },
  burgundy: { rw: 36, mw: 58, bh: 112, sl: 88, fw: 34 },
  bijelo: { rw: 30, mw: 37, bh: 112, sl: 96, fw: 29 },
  flute: { rw: 16, mw: 20, bh: 150, sl: 70, fw: 26 },
  coupe: { rw: 54, mw: 54, bh: 38, sl: 96, fw: 32 },
  desert: { rw: 24, mw: 31, bh: 72, sl: 62, fw: 24 },
};

function bez(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n: number, out: Pt[]) {
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
}

export type GlassShape = {
  kind: GlassKind;
  /** Obris posude (zatvoren crtom ruba), u jedinicama čaše. */
  bowl: Pt[];
  rimY: number;
  bowlY: number;
  rw: number;
  mw: number;
  bh: number;
  sl: number;
  fw: number;
  /** Čaša bez stalka i stope (bez stalka, dekanter): crta se samo posuda. */
  noStem?: boolean;
  /** Brušene crte na posudi (kristal), u jedinicama čaše. */
  cuts?: Pt[][];
};

// Čaše izvedene iz crteža (data/glasses.ts, 120 × 200): jedinica čaše = 1,1 točke crteža, ishodište je sredina stope.
// foot = visina stope u crtežu, fw = polovica širine stope (jedinice crteža); bez stope čaša stoji na dnu posude.
const DRAWN: Record<string, { foot?: number; fw?: number }> = {
  iso: { foot: 179, fw: 20 },
  tulipan: { foot: 187, fw: 18 },
  bez_stalka: {},
  dekanter: {},
  kristal: { foot: 184, fw: 22 },
  desertna: { foot: 179, fw: 16 },
};
const DK = 1.1;

/** Točke puta (M, L, H, V, C, Z; apsolutne koordinate): kubne krivulje uzorkovane u poligon. */
function samplePath(d: string, steps = 22): Pt[][] {
  const subs: Pt[][] = [];
  let cur: Pt[] = [];
  let x = 0;
  let y = 0;
  const tok = d.match(/[MLHVCZ]|-?\d*\.?\d+/g) || [];
  let i = 0;
  const num = () => parseFloat(tok[i++]);
  let cmd = '';
  while (i < tok.length) {
    if (/[A-Z]/.test(tok[i])) cmd = tok[i++];
    if (cmd === 'Z') continue;
    if (cmd === 'M') {
      x = num();
      y = num();
      cur = [[x, y]];
      subs.push(cur);
      cmd = 'L';
    } else if (cmd === 'L') {
      x = num();
      y = num();
      cur.push([x, y]);
    } else if (cmd === 'H') {
      x = num();
      cur.push([x, y]);
    } else if (cmd === 'V') {
      y = num();
      cur.push([x, y]);
    } else if (cmd === 'C') {
      const a: Pt = [num(), num()];
      const b: Pt = [num(), num()];
      const e: Pt = [num(), num()];
      bez([x, y], a, b, e, steps, cur);
      x = e[0];
      y = e[1];
    }
  }
  return subs;
}

/** Oblik posude iz crteža čaše u data/glasses.ts: unutarnji put (`inner`) postane poligon posude. */
function fromDrawing(kind: GlassKind): GlassShape {
  const g = GLASSES.find((q) => q.id === kind);
  const dr = DRAWN[kind];
  if (!g || !dr) return glassShape('bordeaux');
  const pts = samplePath(g.inner)[0];
  let top = Infinity;
  let bot = -Infinity;
  for (const p of pts) {
    top = Math.min(top, p[1]);
    bot = Math.max(bot, p[1]);
  }
  const noStem = dr.foot === undefined;
  const foot = noStem ? bot + 2 : (dr.foot as number);
  const map = (p: Pt): Pt => [(p[0] - 60) * DK, (p[1] - foot) * DK];
  const bowl = pts.map(map);
  let mw = 0;
  let rw = 0;
  for (const p of bowl) {
    mw = Math.max(mw, Math.abs(p[0]));
    if (Math.abs(p[1] - bowl[0][1]) < 1e-6) rw = Math.max(rw, Math.abs(p[0]));
  }
  const cuts = g.extra && kind === 'kristal' ? samplePath(g.extra).map((c) => c.map(map)) : undefined;
  return { kind, bowl, rimY: (top - foot) * DK, bowlY: (bot - foot) * DK, rw, mw, bh: (bot - top) * DK, sl: (foot - bot) * DK, fw: (dr.fw || 0) * DK, noStem, cuts };
}

export function glassShape(kind: GlassKind): GlassShape {
  if (!(kind in SHAPES)) return fromDrawing(kind);
  const S = SHAPES[kind as HandKind];
  const top = -(S.sl + S.bh);
  const bot = -S.sl;
  const bowl: Pt[] = [[-S.rw, top]];
  if (kind === 'coupe') {
    bez([-S.rw, top], [-S.rw, top + S.bh * 0.9], [-8, bot], [0, bot], 20, bowl);
    bez([0, bot], [8, bot], [S.rw, top + S.bh * 0.9], [S.rw, top], 20, bowl);
  } else {
    bez([-S.rw, top], [-S.mw, top + S.bh * 0.5], [-S.rw, bot - S.bh * 0.17], [-6, bot], 24, bowl);
    bowl.push([6, bot]);
    bez([6, bot], [S.rw, bot - S.bh * 0.17], [S.mw, top + S.bh * 0.5], [S.rw, top], 24, bowl);
  }
  return { kind, bowl, rimY: top, bowlY: bot, ...S };
}

const area = (p: Pt[]) => {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[i];
    const r = p[(i + 1) % p.length];
    a += q[0] * r[1] - r[0] * q[1];
  }
  return Math.abs(a) / 2;
};

/** Dio mnogokuta gdje je točka·g ≥ c (Sutherland–Hodgman s jednom poluravninom). */
function clipHalf(poly: Pt[], gx: number, gy: number, c: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = a[0] * gx + a[1] * gy - c;
    const db = b[0] * gx + b[1] * gy - c;
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

/** Stanje vina u jednoj čaši. */
export type Wine = {
  shape: GlassShape;
  /** Koliko vina (površina u jedinicama čaše²). */
  amount: number;
  /** Kut prema kojem vino „sjedi” (radijani, glatko, s malo ljuljanja). */
  ang: { a: number; v: number };
  /** Valovi na površini (visine i brzine). */
  wh: Float32Array;
  wv: Float32Array;
  /** Zadnje izračunato: smjer gravitacije i položaj površine (za mjehuriće, talog…). */
  gx: number;
  gy: number;
  c: number;
  /** Kut na kojem vino (ova količina) dođe do ruba; računa se kad se količina promijeni. */
  crit: { amount: number; a: number };
  /** Uz koju je stranu vino kad je mobitel nagnut preko ruba (+1 / −1) – da se kod 180° ne prebacuje. */
  side: number;
  /** Puna čaša (do ove količine se čaša ponovno napuni kad se uspravi). */
  full: number;
  /** Koliko je vina iscurilo preko ruba, a još nije pretvoreno u kapljice (troši ga scena). */
  spilled: number;
  /** Koliko su valovi trenutno smanjeni da ne prijeđu rub (1 = slobodni, 0 = potpuno ravno). */
  wf: number;
  /** Isto za vino uz prednju stijenku pri vrtnji (val koji se popne uz staklo). */
  lf: number;
  /** Koliko jako valovi udaraju u rub (0 = nimalo) – pri jakom drmanju prelije se pokoja kap. */
  slosh: number;
  /** Brzo naginjanje ili njihanje mobitela (0 = mirno, 1 = jako): vino tada nakratko teče brže. */
  fast: number;
  /** Dodatno vrijeme sitnih valova skupljeno dok je vino ubrzano (da i oni tada idu brže). */
  tw: number;
  /**
   * Vrtnja kao čaša u ruci: vodoravno njihanje vina u dvije osi (x lijevo-desno po zaslonu, z prema korisniku i
   * od njega; kut nagiba površine u radijanima i brzine). Njihanje u x vidi se kao nagib površine, a u z kao vino
   * koje se uz prednju (ili stražnju) stijenku popne više nego u sredini; kad se njihanje vrti (mobitel ide u
   * malom krugu), vino se zavrti.
   */
  sw: { x: number; z: number; vx: number; vz: number };
  /** Koliko se vino vrti (0 = mirno, 1 = jako), glatko. */
  spin: number;
  /** Nagib površine za crtanje i gravitaciju: nagib čaše + njihanje od vrtnje (radijani). */
  ea: number;
  /** Mokra stijenka: sloj vina koji ostane gdje je vino bilo i suze iz njega (vidi `Wall`). */
  wall: Wall;
  /** Kakve su suze ovog vina (iz analize): broj, brzina (jedinice čaše/s), debljina i koliko dugo sloj ostaje (s). */
  tears: Tears;
  /** Bez mokre stijenke (npr. čaša pješčanog sata iz koje kapa: tamo suze vodi `hourglass` u kapi.ts, prema rubu). */
  noWall?: boolean;
  /** Koliko se mokra stijenka vidi (0–1, zadano 1): da se osuši postupno, a ne odjednom. */
  wallA?: number;
};

export type Tears = { n: number; speed: number; width: number; hold: number };

// ——— Vinske suze ———
// Kao u pravoj čaši (Marangonijev učinak): staklo je mokro do najviše razine do koje je vino stvarno došlo (po
// stupcima, u koordinatama ČAŠE – sloj je zalijepljen za staklo, pa ostaje na mjestu i kad se mobitel nagne).
// Sloj se polako povlači prema vinu. Za crtanje i suze koristi se zaglađen rub: rupe i krajevi do stijenki
// popune se susjedima, pa Gaussovo zaglađivanje visine i prozirnosti – sloj je uvijek jedna povezana cjelina od
// stijenke do stijenke, bez šiljaka, bez „V” loma pri njihanju i bez rupa; prozirnost traga ima donju granicu, pa
// trag ne nestane dok se ne povuče u vino. Oko svake suze rub se meko spusti u luk (zbroj Gaussovih izbočina).
// Suze nastaju tek kad se vino smiri, na mjestima gdje je sloj dovoljno iznad vina: kap raste na vrhu luka,
// ljepljivo klizi (zastaje i kreće) i vuče blijedu nogu, a pri dnu napravi val. Svaka kap ima svoju brzinu;
// kapi krenu otprilike sekundu nakon što se oblikuje linija suza (lukovi su gotovi baš tada).

/** Koliko stupaca stijenke se prati (preko cijele širine čaše). */
const COLS = 96;
/** „Nema” (stupac bez vina ili bez sloja). */
const NONE = 1e6;
/** Zaglađivanje ruba sloja: σ u stupcima (oko 0,16 širine čaše) i jezgra do 3σ. */
const SIG = 16;
const KER = Float32Array.from({ length: 3 * SIG + 1 }, (_, j) => Math.exp(-(j * j) / (2 * SIG * SIG)));
/** Poluširina posude u odobrenom prototipu (px): po njoj se duljine suza preslikavaju u jedinice čaše. */
const PROTO_R = 122;
/** Koliko se dugo vino mora smiriti (s) da se iz sloja oblikuje linija suza, i za koliko su lukovi gotovi. */
const CALM0 = 0.4;
const ARCH_T = 1.4;

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const c01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** Suza (kap s nogom): mjesto na grebenu (x0), faza (wait/grow/slide/cool), položaj i veličina kapi, brzina… */
type Site = { x0: number; x: number; phase: 'wait' | 'grow' | 'slide' | 'cool'; wait: number; r: number; y: number; v: number; trailA: number; rmax: number; seed: number; spd: number; top: number; dead: boolean };
type Ripple = { x: number; a: number };
/** Svojstva suza (jedinice čaše): razmak, najmanja visina sloja, veličina kapi, brzina, trajanje sloja… */
type Look = { lam: number; gapMin: number; rmax: number; vmax: number; life: number; depth: number; cool: number; recede: number; film: number; k: number };

/** Mokra stijenka po stupcima preko čaše (jedinice čaše, y prema dolje). */
export type Wall = {
  /** x sredine svakog stupca, razmak stupaca i najveća poluširina posude. */
  cx: Float32Array;
  dx: number;
  xm: number;
  /** Mjerilo (poluširina posude / poluširina u prototipu): sve duljine suza množe se njime. */
  f: number;
  /** Poluširina posude na visini y (po jedinicu od ruba). */
  rad: Float32Array;
  rimY: number;
  bowlY: number;
  /** Vrh nacrtanog vina u stupcu u ovoj sličici (NONE: vina tu nema). */
  lq: Float32Array;
  /** Najviša razina do koje je vino došlo (NONE: stupac nikad nije bio mokar) i starost sloja u stupcu (s). */
  top: Float32Array;
  age: Float32Array;
  /** Zaglađen rub sloja i prozirnost sloja (za crtanje i suze), te radna polja zaglađivanja. */
  topS: Float32Array;
  aS: Float32Array;
  fillT: Float32Array;
  fillA: Float32Array;
  /** Zbroj izbočina lukova oko suza po stupcima. */
  bump: Float32Array;
  p: Look;
  sites: Site[];
  ripples: Ripple[];
  /** Koliko se dugo vino ne miče (s) i treba li nove suze (vino je stiglo više nego prije). */
  calm: number;
  dirty: boolean;
  /** Vrijeme zadnje sličice (s), brojač sličica (zaglađivanje svaku drugu) i koliko je puta stijenka namjerno smočena. */
  t: number;
  tick: number;
  traces: number;
};

const colOf = (W: Wall, x: number) => Math.max(0, Math.min(COLS - 1, Math.floor((x - W.cx[0]) / W.dx + 0.5)));
/** Poluširina posude na visini y. */
const radAt = (W: Wall, y: number) => {
  const f = Math.max(0, Math.min(W.rad.length - 1.001, y - W.rimY));
  const i = Math.floor(f);
  return W.rad[i] + (W.rad[i + 1] - W.rad[i]) * (f - i);
};
/** Je li točka unutar posude (malo od stijenke). */
const insideAt = (W: Wall, x: number, y: number) => y < W.bowlY && Math.abs(x) < radAt(W, y) - 1.5 * W.f;
/** Vrijednost po stupcima na mjestu x (linearno između stupaca). */
const atCol = (W: Wall, a: Float32Array, x: number) => {
  const f = Math.max(0, Math.min(COLS - 1, (x - W.cx[0]) / W.dx));
  const j = Math.min(COLS - 2, Math.floor(f));
  return a[j] + (a[j + 1] - a[j]) * (f - j);
};

/** Svojstva suza iz opisa suza (analiza): više i gušće suze, deblje kapi, sporije, dulje traju – kao jači alkohol. */
function lookOf(t: Tears, f: number, p: Look) {
  const nn = c01((t.n - 3) / 12);
  const sl = c01((22 - t.speed) / 16);
  const wd = c01((t.width - 0.9) / 1.9);
  const hl = c01((t.hold - 6) / 14);
  p.k = (nn + sl + wd + hl) / 4;
  p.lam = mix(28, 11, nn) * f;
  p.gapMin = mix(14, 8, nn) * f;
  p.rmax = mix(1.8, 3.4, wd) * f;
  p.vmax = mix(18, 5, sl) * f;
  p.life = mix(14, 60, hl);
  p.depth = mix(1.5, 4, wd) * f;
  p.cool = mix(7, 2.2, nn);
  p.recede = mix(0.9, 0.12, hl) * f;
  p.film = mix(0.5, 1, wd);
}

function makeWall(s: GlassShape, t: Tears): Wall {
  let xm = 0;
  for (const p of s.bowl) xm = Math.max(xm, Math.abs(p[0]));
  const dx = (2 * xm) / COLS;
  const cx = new Float32Array(COLS);
  for (let j = 0; j < COLS; j++) cx[j] = -xm + (j + 0.5) * dx;
  // poluširina posude po visini (presjek obrisa s vodoravnom crtom)
  const rad = new Float32Array(Math.ceil(s.bowlY - s.rimY) + 2);
  for (let k = 0; k < rad.length; k++) {
    const y = Math.min(s.bowlY - 0.01, s.rimY + k + 0.01);
    let r = 0;
    for (let i = 0; i < s.bowl.length; i++) {
      const a = s.bowl[i];
      const b = s.bowl[(i + 1) % s.bowl.length];
      if (a[1] > y !== b[1] > y) r = Math.max(r, Math.abs(a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])));
    }
    rad[k] = r;
  }
  const arr = (v: number) => new Float32Array(COLS).fill(v);
  const f = xm / PROTO_R;
  const p: Look = { lam: 0, gapMin: 0, rmax: 0, vmax: 0, life: 0, depth: 0, cool: 0, recede: 0, film: 0, k: 0 };
  lookOf(t, f, p);
  return { cx, dx, xm, f, rad, rimY: s.rimY, bowlY: s.bowlY, lq: arr(NONE), top: arr(NONE), age: arr(0), topS: arr(NONE), aS: arr(0), fillT: arr(0), fillA: arr(0), bump: arr(0), p, sites: [], ripples: [], calm: 0, dirty: false, t: -1, tick: 0, traces: 0 };
}

/** Gdje bi bila površina uspravne čaše s ovoliko vina (y čaše). */
function levelOf(s: GlassShape, amount: number) {
  let lo = s.rimY;
  let hi = s.bowlY;
  for (let it = 0; it < 24; it++) {
    const m = (lo + hi) / 2;
    if (area(clipHalf(s.bowl, 0, 1, m)) > amount) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

/**
 * Namjerni trag suza (npr. čaša u pješčanom satu koja se puni): stijenka mokra do `climb` iznad površine, sloj
 * ostaje i cijedi se u suzama. Nikad iznad pune mjere čaše – do tamo je vino u njoj već bilo.
 */
export function wetWall(w: Wine, climb: number) {
  if (w.gy < 0.3) return;
  const W = w.wall;
  const ceil = levelOf(w.shape, w.full);
  const ph = Math.random() * 6.28;
  for (let j = 0; j < COLS; j++) {
    const x = W.cx[j];
    // površina (bez valova) na tom mjestu i blago nepravilan gornji rub traga – samo niže od zadane visine
    const ys = (w.c - x * w.gx) / w.gy;
    const up = Math.max(ceil, ys - climb);
    const want = up + (ys - up) * 0.18 * (0.5 + 0.5 * Math.sin(j * 0.17 + ph));
    if (Math.abs(x) >= radAt(W, want) - 1.5 * W.f) continue;
    if (want < W.top[j]) {
      if (W.top[j] >= NONE || want < W.top[j] - 3 * W.f) W.dirty = true;
      W.top[j] = want;
      W.age[j] = 0;
    }
  }
  W.traces++;
}

/** Stijenka je opet suha (npr. čaša koja je bila izvor pa se počinje puniti). */
export function resetWall(w: Wine) {
  const W = w.wall;
  W.lq.fill(NONE);
  W.top.fill(NONE);
  W.age.fill(0);
  W.topS.fill(NONE);
  W.aS.fill(0);
  W.bump.fill(0);
  W.sites.length = 0;
  W.ripples.length = 0;
  W.calm = 0;
  W.dirty = false;
  W.t = -1;
  W.tick = 0;
}

/** Obične suze (kad analiza ne kaže drukčije). */
export const TEARS: Tears = { n: 9, speed: 14, width: 1.4, hold: 8 };

/** Kakve suze ostavlja ovo vino (npr. kad se promijeni odgovor u analizi). */
export function setTears(w: Wine, t: Tears) {
  const o = w.tears;
  if (o.n === t.n && Math.abs(o.speed - t.speed) < 0.2 && Math.abs(o.width - t.width) < 0.05 && Math.abs(o.hold - t.hold) < 0.2) return;
  w.tears = t;
  lookOf(t, w.wall.f, w.wall.p);
}

/** Vino napunjeno do `level` (0–1 visine posude) dok je čaša uspravna. */
export function makeWine(shape: GlassShape, level: number, waves = 32): Wine {
  const c = shape.bowlY - (shape.bowlY - shape.rimY) * level;
  const amount = area(clipHalf(shape.bowl, 0, 1, c));
  return { shape, amount, ang: { a: 0, v: 0 }, wh: new Float32Array(waves), wv: new Float32Array(waves), gx: 0, gy: 1, c, crit: { amount: -1, a: Math.PI }, side: 1, full: amount, spilled: 0, fast: 0, tw: 0, wf: 1, lf: 1, slosh: 0, sw: { x: 0, z: 0, vx: 0, vz: 0 }, spin: 0, ea: 0, wall: makeWall(shape, TEARS), tears: TEARS };
}

/** Promijeni količinu (npr. točenje): `level` kao kod makeWine. */
export function setLevel(w: Wine, level: number) {
  const c = w.shape.bowlY - (w.shape.bowlY - w.shape.rimY) * Math.max(0, Math.min(0.95, level));
  w.amount = area(clipHalf(w.shape.bowl, 0, 1, c));
  w.full = w.amount;
}

/** Koliko vina stane u čašu nagnutu za kut a, a da površina ne prijeđe niži kraj ruba. */
function capacity(s: GlassShape, a: number) {
  const gx = Math.sin(a);
  const gy = Math.cos(a);
  const c = Math.max(-s.rw * gx + s.rimY * gy, s.rw * gx + s.rimY * gy);
  return area(clipHalf(s.bowl, gx, gy, c));
}
/** Kut (0…π) na kojem vino zadane količine dođe do ruba. */
function criticalAngle(w: Wine) {
  if (Math.abs(w.crit.amount - w.amount) < 1e-6) return w.crit.a;
  let lo = 0;
  let hi = Math.PI;
  for (let it = 0; it < 26; it++) {
    const m = (lo + hi) / 2;
    if (capacity(w.shape, m) > w.amount) lo = m;
    else hi = m;
  }
  w.crit = { amount: w.amount, a: lo };
  return lo;
}

/**
 * Pomakni vino za dt: `roll` je okret mobitela (radijani; 0 uspravno, π naopako).
 * `wave` je jačina valova (0 = mirno, 1 = izraženi valovi); `spill` koliki dio vina smije iscuriti
 * preko ruba kad je mobitel nagnut preko ruba (0 = ništa).
 */
// Brzo naginjanje ili njihanje mobitela: od koje brzine (rad/s) vino počne teći brže, pri kojoj je ubrzanje puno,
// koliko je tada brže (1 + FAST_X puta) i za koliko se sekundi nakon toga opet smiri.
const FAST_FROM = 1.0;
const FAST_FULL = 3.5;
const FAST_X = 1.6;
const FAST_FADE = 0.5;

/**
 * Jedan korak vina. `rate` je brzina stvarnog naginjanja mobitela (rad/s), `rawRoll` nagib bez izglađivanja:
 * kad se mobitel brzo nagne ili zanjiše, vino nakratko poteče brže – ide za stvarnim nagibom i ljulja se u bržem
 * ritmu – pa se za manje od sekunde vrati u svoje lagano njihanje.
 */
// Vrtnja: vlastita frekvencija vodoravnog njihanja (rad/s, ~1,1 Hz), prigušenje, koliko ubrzanje (u g) nagne
// površinu, najveći nagib od njihanja (rad), kutni zamah pri kojem je vrtnja puna i dubina vrtloga (jedinice
// čaše). Dokle se vino pri tome popne uz stijenku, vidi se na nacrtanoj površini – do tamo ostane mokro.
const SW_W = 7;
const SW_Z = 0.09;
const SW_G = 1;
const SW_MAX = 0.55;
const SW_SPIN = 0.6;
const DIP = 10;

export function stepWine(w: Wine, roll: number, dt: number, wave = 0.3, spill = 0, rate = 0, rawRoll = roll, ax = 0, az = 0) {
  const h0 = Math.min(dt, 0.05);
  const want = Math.max(0, Math.min(1, (rate - FAST_FROM) / (FAST_FULL - FAST_FROM)));
  if (want > w.fast) w.fast += (want - w.fast) * Math.min(1, h0 * 14);
  else w.fast *= Math.exp(-h0 / FAST_FADE);
  if (w.fast < 0.002) w.fast = 0;
  const sp = 1 + FAST_X * w.fast;
  const hs = h0 * sp;
  w.tw += h0 * (sp - 1);
  // (ubrzano vino ide prema stvarnom nagibu, ne prema izglađenom)
  let ahead = rawRoll - roll;
  ahead -= Math.round(ahead / (2 * Math.PI)) * 2 * Math.PI;
  roll += ahead * w.fast;
  roll -= Math.round(roll / (2 * Math.PI)) * 2 * Math.PI;
  if (spill > 0 && h0 > 0) {
    const ar = Math.abs(roll);
    const atRim = Math.abs(w.ang.a) > criticalAngle(w) - 0.06;
    const floor = w.full * (1 - spill);
    // vino je uz rub, a mobitel je nagnut još jače: što ne stane ispod ruba, polako iscuri (najviše `spill`)
    const cap = atRim && ar > criticalAngle(w) ? capacity(w.shape, ar) : Infinity;
    if (w.amount > cap && w.amount > floor) {
      const out = Math.min(w.amount - Math.max(cap, floor), w.full * 0.3 * h0);
      w.amount -= out;
      w.spilled += out;
    } else if (w.slosh > 0.35 && w.amount > floor) {
      // jako drmanje: valovi udaraju u rub i prelije se pokoja kap
      const out = Math.min(w.amount - floor, w.full * 0.06 * w.slosh * h0);
      w.amount -= out;
      w.spilled += out;
    } else if (ar < 0.35 && w.amount < w.full && w.slosh < 0.1) {
      // gotovo uspravno i mirno: čaša se polako ponovno napuni
      w.amount = Math.min(w.full, w.amount + w.full * 0.07 * h0);
    }
  }
  // kao u pravoj čaši: površina prati stvarno vodoravno dok vino ne dođe do ruba; jače od toga vino
  // ostane uz rub (oko 180° ostaje uz istu stranu, da ne preskače kad se mobitel ljulja naopako)
  const crit = criticalAngle(w);
  if (Math.abs(roll) <= crit) w.side = roll >= 0 ? 1 : -1;
  else {
    if (Math.abs(roll) < Math.PI - 0.35) w.side = roll >= 0 ? 1 : -1;
    roll = w.side * crit;
  }
  // najkraćim putem do cilja, s malo ljuljanja
  let d = roll - w.ang.a;
  d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
  const before = w.ang.v;
  // (opruga dovoljno brza da vino ne kasni za nagibom, a i dalje se malo zaljulja)
  w.ang.v += (30 * d - 3.8 * w.ang.v) * hs;
  w.ang.a += w.ang.v * hs;
  // tvrda granica: vino najviše dotakne sam kut ruba – ljuljanje ga nikad ne prebaci preko
  if (Math.abs(w.ang.a) > crit) {
    w.ang.a = Math.sign(w.ang.a) * crit;
    if (w.ang.v * w.ang.a > 0) w.ang.v = 0;
  }
  // Vrtnja (kao čaša u ruci): vodoravno ubrzanje mobitela njiše vino u dvije osi. Vino zaostaje za čašom
  // (tromost), pa se pri guranju u stranu popne uz suprotnu stijenku; kad mobitel ide u malom krugu, njihanje se
  // vrti i vino se zavrti – penje se uz stijenke, a gdje je bilo, ponekad ostane tanak sloj iz kojeg cure suze.
  const sw = w.sw;
  const bx = sw.vx;
  const parts = Math.max(1, Math.ceil(h0 / 0.008));
  const hq = h0 / parts;
  for (let k = 0; k < parts; k++) {
    sw.vx += (-SW_W * SW_W * (sw.x + (ax / 9.81) * SW_G) - 2 * SW_Z * SW_W * sw.vx) * hq;
    sw.vz += (-SW_W * SW_W * (sw.z + (az / 9.81) * SW_G) - 2 * SW_Z * SW_W * sw.vz) * hq;
    sw.x += sw.vx * hq;
    sw.z += sw.vz * hq;
  }
  const rr = Math.hypot(sw.x, sw.z);
  if (rr > SW_MAX) {
    const k = SW_MAX / rr;
    sw.x *= k;
    sw.z *= k;
    sw.vx *= k;
    sw.vz *= k;
  }
  // koliko se vino vrti: kutni zamah njihanja (njihanje tamo-amo ga nema, kruženje ga ima)
  const spinTo = Math.min(1, Math.abs(sw.x * sw.vz - sw.z * sw.vx) / SW_SPIN);
  w.spin += (spinTo - w.spin) * Math.min(1, h0 * (spinTo > w.spin ? 5 : 2.6));
  if (w.spin < 0.003) w.spin = 0;
  // nagib površine za crtanje i gravitaciju: nagib čaše + njihanje (nikad preko ruba)
  w.ea = Math.max(-crit, Math.min(crit, w.ang.a + sw.x));
  // promjena kutne brzine gura valove
  const kick = (w.ang.v - before + (sw.vx - bx) * 0.6) * wave;
  const n = w.wh.length;
  for (let i = 0; i < n; i++) w.wv[i] += -kick * (i / (n - 1) - 0.5) * 6;
  // (ubrzano vino računa se u više kraćih koraka, da valovi ostanu mirni)
  const iters = Math.max(2, Math.ceil(hs / 0.025));
  const h = hs / iters;
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < n; i++) {
      const l = w.wh[Math.max(0, i - 1)];
      const r = w.wh[Math.min(n - 1, i + 1)];
      w.wv[i] += ((l + r - 2 * w.wh[i]) * 260 - w.wh[i] * 6) * h;
      w.wv[i] *= 1 - 1.6 * h;
    }
    for (let i = 0; i < n; i++) w.wh[i] += w.wv[i] * h;
  }
  // i najjače drmanje daje samo razumno velike valove
  for (let i = 0; i < n; i++) {
    w.wh[i] = Math.max(-1.6, Math.min(1.6, w.wh[i]));
    w.wv[i] = Math.max(-14, Math.min(14, w.wv[i]));
  }
  // gravitacija na zaslonu i položaj površine za zadanu količinu (raspolavljanjem)
  w.gx = Math.sin(w.ea);
  w.gy = Math.cos(w.ea);
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of w.shape.bowl) {
    const k = p[0] * w.gx + p[1] * w.gy;
    lo = Math.min(lo, k);
    hi = Math.max(hi, k);
  }
  for (let it = 0; it < 22; it++) {
    const mid = (lo + hi) / 2;
    if (area(clipHalf(w.shape.bowl, w.gx, w.gy, mid)) > w.amount) lo = mid;
    else hi = mid;
  }
  w.c = (lo + hi) / 2;
}

/** Je li točka (u jedinicama čaše) u vinu. */
export function inWine(w: Wine, x: number, y: number) {
  return x * w.gx + y * w.gy >= w.c && pointIn(w.shape.bowl, x, y);
}

export function pointIn(poly: Pt[], x: number, y: number) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

const bowlPath = (s: GlassShape) => {
  const p = new Path2D();
  s.bowl.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])));
  p.closePath();
  return p;
};
const PATHS = new WeakMap<GlassShape, Path2D>();
/** Obris posude kao put (zatvoren crtom ruba), u jedinicama čaše; isti put za isti oblik. */
export const pathOf = (s: GlassShape) => {
  let p = PATHS.get(s);
  if (!p) PATHS.set(s, (p = bowlPath(s)));
  return p;
};

// radno polje za visine valova i za vino uz prednju stijenku u jednoj sličici (da se ne stvara novo svaki put)
const RAW = new Float32Array(128);
const LIFT = new Float32Array(128);

/**
 * Dodatni slojevi vina (npr. izgled iz analize u bg/vino.ts): crtaju se preko ispune, ispod crte površine. g je na
 * površini (os y prema stvarnom dolje) i odrezan posudom; površina je `n` točaka od `x0` do `x1` na visini `y(i)`.
 */
export type WineLayers = (g: CanvasRenderingContext2D, x0: number, x1: number, n: number, y: (i: number) => number) => void;

/**
 * Nacrtaj vino (g je već pomaknut i skaliran na čašu). `fill`/`edge` su boje vina i površine;
 * `waveAmp` koliko su valovi vidljivi. Uz vino se crta i mokra stijenka (sloj i suze, vidi `Wall`); `light` kaže
 * koliko je svijetlo iza čaše (0 tamno – 1 bijela posuda), jer se tanak sloj na svijetlom vidi po boji, a na
 * tamnom po odsjaju; `layers` su dodatni slojevi preko ispune.
 */
export function drawWine(g: CanvasRenderingContext2D, w: Wine, fill: string, edge: string, t: number, waveAmp = 1, scale = 1, edgeW = 1.2, light = 0, layers?: WineLayers) {
  const s = w.shape;
  // koliko posuda seže uz površinu: površina se crta točno preko posude, pa se vino nigdje ne odreže; i gdje
  // površina siječe posudu (tetiva xa–xb)
  const ex = Math.cos(w.ea);
  const ey = -Math.sin(w.ea);
  let x0 = Infinity;
  let x1 = -Infinity;
  let xa = Infinity;
  let xb = -Infinity;
  const bl = s.bowl;
  let pu = 0;
  let pv = 0;
  for (let i = 0; i <= bl.length; i++) {
    const p = bl[i % bl.length];
    const u = p[0] * ex + p[1] * ey;
    const v = p[0] * w.gx + p[1] * w.gy - w.c;
    if (u < x0) x0 = u;
    if (u > x1) x1 = u;
    if (i && pv < 0 !== v < 0) {
      const uc = pu + ((u - pu) * pv) / (pv - v);
      if (uc < xa) xa = uc;
      if (uc > xb) xb = uc;
    }
    pu = u;
    pv = v;
  }
  x0 -= 6;
  x1 += 6;
  const n = w.wh.length;
  const X = (i: number) => x0 + (i / (n - 1)) * (x1 - x0);
  // što je vino bliže rubu, to su valovi manji: uz sam rub površina je ravna i dotiče samo kut ruba
  const room = Math.max(0, Math.min(1, (w.crit.a - Math.abs(w.ea)) / 0.35));
  const calm = room * room * (3 - 2 * room);
  // vrtlog: dok se vino vrti, uz stijenke je više, a u sredini niže (prosjek ostaje isti)
  const dip = w.spin * DIP;
  // Vino uz prednju (i stražnju) stijenku: pri vrtnji se uz staklo popne svuda okolo do visine uz bočne
  // stijenke, a njihanje prema korisniku i od njega ga podigne uz prednju stijenku u luku. Sa strane se to vidi
  // kao vino iznad površine, prema vrhu sve prozirnije (LIFT) – i do tamo je staklo mokro.
  const bz = xb > xa ? Math.tan(Math.min(0.6, Math.abs(w.sw.z))) : 0;
  const mid = (xa + xb) / 2;
  const half = (xb - xa) / 2;
  const qm = (x0 + x1) / 2;
  const qh = (x1 - x0) / 2;
  const qw = xb > xa ? Math.min(Math.abs(xa - qm), Math.abs(xb - qm)) / qh : 0;
  let lifted = false;
  for (let i = 0; i < n; i++) {
    const q = (2 * i) / (n - 1) - 1;
    const d = X(i) - mid;
    RAW[i] = (-w.wh[i] * 10 * waveAmp + Math.sin((t + w.tw) * 1.3 + i * 0.5) * 0.8 - dip * (q * q - 1 / 3)) * calm;
    LIFT[i] = (dip * Math.max(0, qw * qw - q * q) + bz * Math.sqrt(Math.max(0, half * half - d * d))) * calm;
    if (LIFT[i] > 0.05) lifted = true;
  }
  // Površina se nigdje u otvoru čaše ne smije dići iznad crte ruba – inače bi je rub „odrezao”. Zato se svi
  // valovi zajedno smanje (isti oblik, samo niži) točno toliko da najviša točka ostane ispod ruba; i pri
  // najjačem drmanju vino najviše dotakne rub u jednoj točki.
  const sa = Math.sin(w.ea);
  const ca = Math.cos(w.ea);
  const ox = w.gx * w.c;
  const oy = w.gy * w.c;
  const lim = s.rimY + 0.5;
  const fits = (f: number) => {
    for (let i = 0; i < n; i++) {
      for (let q = 0; q < 3; q++) {
        if (q && i === n - 1) break;
        const u = q / 3;
        const x = q ? X(i) + (X(i + 1) - X(i)) * u : X(i);
        const v = (q ? RAW[i] + (RAW[i + 1] - RAW[i]) * u : RAW[i]) * f;
        if (Math.abs(ox + x * ca + v * sa) > s.rw + 1) continue;
        const base = oy - x * sa;
        if (base + v * ca < lim && (base >= lim || v * ca < -1e-4)) return false;
      }
    }
    return true;
  };
  let f = 1;
  if (ca > 0.05 && !fits(1)) {
    let lo = 0;
    let hi = 1;
    for (let it = 0; it < 9; it++) {
      const m = (lo + hi) / 2;
      if (fits(m)) lo = m;
      else hi = m;
    }
    f = lo;
  }
  w.slosh = 1 - f;
  // smanji odmah, a vrati postupno (da površina ne treperi)
  w.wf = f < w.wf ? f : Math.min(f, w.wf + 0.05);
  const wf = w.wf;
  const y = (i: number) => RAW[i] * wf;
  // ni val uz prednju stijenku ne ide preko ruba: smanji se koliko treba (isto odmah, a vraća se postupno)
  let fl = lifted && ca > 0.05 ? 1 : 0;
  if (fl) {
    for (let i = 0; i < n; i++) {
      const e = LIFT[i] * ca;
      if (e < 1e-4 || Math.abs(ox + X(i) * ca + y(i) * sa) > s.rw + 1) continue;
      fl = Math.min(fl, Math.max(0, (oy - X(i) * sa + y(i) * ca - lim) / e));
    }
  }
  w.lf = fl < w.lf ? fl : Math.min(fl, w.lf + 0.05);
  const lf = w.lf;
  // vrh vina (val uz prednju stijenku, inače površina) u koordinatama površine
  const top = (i: number) => y(i) - LIFT[i] * lf;
  g.save();
  g.clip(pathOf(s));
  // mokra stijenka: dokle je nacrtano vino došlo u svakom stupcu, sloj i suze (na staklu, u koordinatama čaše)
  if (!w.noWall) {
    wallLevels(w.wall, X, top, n, ox, oy, ca, sa);
    stepWall(w, t);
    drawWall(g, w, fill, edge, scale, light);
  }
  // ishodište na površini, os y prema stvarnom dolje
  g.translate(ox, oy);
  g.rotate(-w.ea);
  g.fillStyle = fill;
  if (lf > 0 && lifted) {
    // vino uz prednju stijenku: kroz njega se gleda sve tanji klin vina, pa je pri vrhu prozirnije; gornji rub
    // je crta gdje vino dodiruje staklo
    let ym = 0;
    for (let i = 0; i < n; i++) ym = Math.min(ym, top(i) - y(i));
    // (sasvim nizak val se ne vidi kao val – samo kao malo deblji rub vina)
    const vis = Math.max(0, Math.min(1, (-ym - 1.5) / 5));
    if (vis > 0) {
      const [r, gg, b, a] = rgbaOf(fill);
      const gr = g.createLinearGradient(0, ym, 0, 0);
      gr.addColorStop(0, `rgba(${r},${gg},${b},${(a * 0.3 * vis).toFixed(3)})`);
      gr.addColorStop(1, `rgba(${r},${gg},${b},${(a * 0.78 * vis).toFixed(3)})`);
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(X(0), y(0));
      for (let i = 1; i < n; i++) g.lineTo(X(i), y(i));
      for (let i = n - 1; i >= 0; i--) g.lineTo(X(i), top(i));
      g.closePath();
      g.fill();
      g.fillStyle = fill;
      g.globalAlpha = vis * vis * 0.55;
      g.beginPath();
      for (let i = 0; i < n; i++) {
        if (i) g.lineTo(X(i), top(i));
        else g.moveTo(X(i), top(i));
      }
      g.strokeStyle = edge;
      g.lineWidth = (edgeW * 0.8) / scale;
      g.stroke();
      g.globalAlpha = 1;
    }
  }
  g.beginPath();
  g.moveTo(x0, 4000);
  for (let i = 0; i < n; i++) g.lineTo(X(i), y(i));
  g.lineTo(x1, 4000);
  g.closePath();
  g.fill();
  layers?.(g, x0, x1, n, y);
  g.beginPath();
  for (let i = 0; i < n; i++) {
    if (i) g.lineTo(X(i), y(i));
    else g.moveTo(X(i), y(i));
  }
  g.strokeStyle = edge;
  g.lineWidth = edgeW / scale;
  g.stroke();
  g.restore();
}

/** Vrh nacrtanog vina u svakom stupcu stijenke (y čaše): profil prebačen iz koordinata površine. */
function wallLevels(W: Wall, X: (i: number) => number, y: (i: number) => number, n: number, ox: number, oy: number, ca: number, sa: number) {
  const lq = W.lq;
  lq.fill(NONE);
  // (vino gotovo naopako uz rub: stijenka se ne prati)
  if (ca < 0.05) return;
  const c0 = W.cx[0];
  let ax = ox + X(0) * ca + y(0) * sa;
  let ay = oy - X(0) * sa + y(0) * ca;
  for (let i = 1; i < n; i++) {
    const bx = ox + X(i) * ca + y(i) * sa;
    const by = oy - X(i) * sa + y(i) * ca;
    const lo = Math.min(ax, bx);
    const hi = Math.max(ax, bx);
    const j1 = Math.min(COLS - 1, Math.floor((hi - c0) / W.dx));
    for (let j = Math.max(0, Math.ceil((lo - c0) / W.dx)); j <= j1; j++) {
      const py = hi > lo ? ay + ((by - ay) * (W.cx[j] - ax)) / (bx - ax) : Math.min(ay, by);
      if (py < lq[j]) lq[j] = py;
    }
    ax = bx;
    ay = by;
  }
}

/** Rub sloja za crtanje i suze (zaglađen, bez rupa) i prozirnost sloja: vidi opis iznad. */
function smoothTop(W: Wall) {
  const { top, age, fillT, fillA, topS, aS } = W;
  const life = W.p.life;
  let first = -1;
  let last = -1;
  for (let i = 0; i < COLS; i++)
    if (top[i] < NONE) {
      if (first < 0) first = i;
      last = i;
    }
  if (first < 0) {
    topS.fill(NONE);
    aS.fill(0);
    return;
  }
  // rupe i krajevi do stijenki popune se susjedima (rupe linearno), prozirnost ima donju granicu 0,35
  let prev = -1;
  for (let i = first; i <= last; i++) {
    if (top[i] >= NONE) continue;
    fillT[i] = top[i];
    fillA[i] = Math.max(0.35, 1 - age[i] / life);
    for (let k = prev + 1; k < i && prev >= 0; k++) {
      const u = (k - prev) / (i - prev);
      fillT[k] = mix(top[prev], top[i], u);
      fillA[k] = mix(fillA[prev], fillA[i], u);
    }
    prev = i;
  }
  for (let k = 0; k < first; k++) {
    fillT[k] = fillT[first];
    fillA[k] = fillA[first];
  }
  for (let k = last + 1; k < COLS; k++) {
    fillT[k] = fillT[last];
    fillA[k] = fillA[last];
  }
  for (let i = 0; i < COLS; i++) {
    let sw = 0;
    let sy = 0;
    let sa = 0;
    const a = Math.max(0, i - 3 * SIG);
    const b = Math.min(COLS - 1, i + 3 * SIG);
    for (let k = a; k <= b; k++) {
      const w = KER[k > i ? k - i : i - k];
      sw += w;
      sy += w * fillT[k];
      sa += w * fillA[k];
    }
    topS[i] = sy / sw;
    aS[i] = sa / sw;
  }
}

/** Izbočine lukova: oko svake suze rub se meko spusti (zbroj Gaussovih izbočina, σ = 0,32·razmak). */
function bumps(W: Wall) {
  const B = W.bump;
  B.fill(0);
  const sg = W.p.lam * 0.32;
  for (const s of W.sites) {
    if (s.dead) continue;
    const c = colOf(W, s.x0);
    const r = Math.ceil((3 * sg) / W.dx);
    for (let j = Math.max(0, c - r); j <= Math.min(COLS - 1, c + r); j++) {
      const d = (W.cx[j] - s.x0) / sg;
      if (d > -3 && d < 3) B[j] += Math.exp(-d * d);
    }
  }
}
const archOf = (W: Wall) => W.p.depth * Math.min(1, W.calm / ARCH_T);
/** Visina grebena (vrha luka) na mjestu x: zaglađen rub plus lukovi. */
const ridgeAt = (W: Wall, x: number) => {
  const tp = atCol(W, W.topS, x);
  return tp >= NONE ? NONE : tp + archOf(W) * Math.min(1, atCol(W, W.bump, x));
};
const lqAt = (W: Wall, x: number) => W.lq[colOf(W, x)];
const gapAt = (W: Wall, x: number) => {
  const j = colOf(W, x);
  return W.topS[j] >= NONE || W.lq[j] >= NONE ? 0 : W.lq[j] - W.topS[j];
};

/** Suze na mjestima gdje je sloj dovoljno iznad vina; svaka čeka 1–1,2 s (pravih) pa kreće, svaka svojom brzinom. */
function makeSites(W: Wall) {
  const p = W.p;
  const S = W.sites;
  let n = 0;
  for (const s of S) if (s.phase === 'slide') S[n++] = s;
  S.length = n;
  let x = -W.xm;
  while (x < W.xm) {
    x += p.lam * (0.7 + Math.random() * 0.6);
    if (gapAt(W, x) > p.gapMin && insideAt(W, x, atCol(W, W.topS, x) + p.gapMin) && !S.some((s) => Math.abs(s.x0 - x) < p.lam * 0.6)) {
      const spd = Math.round(13 + Math.random() * 9) / 10;
      S.push({ x0: x, x, phase: 'wait', wait: (1 + Math.random() * 0.2) * spd, r: 0, y: 0, v: 0, trailA: 0, rmax: 0, seed: Math.random() * 99, spd, top: 0, dead: false });
    }
  }
  S.sort((a, b) => a.x0 - b.x0);
  bumps(W);
}

function stepSite(W: Wall, w: Wine, s: Site, dt: number) {
  const p = W.p;
  const f = W.f;
  const t = W.t;
  if (s.dead) {
    s.trailA = Math.max(0, s.trailA - dt * 0.5);
    return;
  }
  if (s.phase === 'wait') {
    s.wait -= dt;
    if (s.wait <= 0) {
      if (gapAt(W, s.x0) > p.gapMin && W.aS[colOf(W, s.x0)] > 0.2) {
        s.phase = 'grow';
        s.r = 0.3 * f;
        s.x = s.x0;
        s.rmax = p.rmax * (0.75 + Math.random() * 0.5);
        s.trailA = 0;
      } else s.dead = true;
    }
    return;
  }
  if (s.phase === 'grow') {
    // kap se skuplja na vrhu luka (dno grebena) dok ne postane preteška
    s.r += dt * mix(0.35, 0.6, p.k) * f * (0.6 + Math.random() * 0.8);
    s.y = ridgeAt(W, s.x0) + s.r * 0.8;
    s.x = s.x0;
    if (s.r >= s.rmax) {
      s.phase = 'slide';
      s.v = 0;
      s.top = s.y;
    }
    return;
  }
  if (s.phase === 'slide') {
    // klizi lijeno, zastaje i kreće (ljepljivo), lagano vijuga; smjer prati težu (nagib)
    const stick = 0.35 + 0.65 * Math.max(0, Math.sin(t * 1.3 + s.seed) * 0.5 + 0.5 + 0.25 * Math.sin(t * 3.1 + s.seed * 2));
    s.v += (p.vmax * (s.r / p.rmax) * stick - s.v) * Math.min(1, dt * 1.5);
    s.y += s.v * dt * w.gy;
    s.x += (Math.sin(t * 0.9 + s.seed) * 0.6 * f + w.gx * s.v * 0.6) * dt;
    s.r = Math.max(0.9 * f, s.r - s.v * dt * 0.006);
    s.trailA = Math.min(1, s.trailA + dt * 2);
    const cy = lqAt(W, s.x);
    if (!insideAt(W, s.x, s.y) || s.y + s.r >= cy - 0.5 * f) {
      if (cy < NONE && W.ripples.length < 24) W.ripples.push({ x: s.x, a: 0 });
      s.phase = 'cool';
      s.wait = p.cool * (0.6 + Math.random() * 0.9);
    }
    return;
  }
  s.trailA = Math.max(0, s.trailA - dt * 0.45);
  s.wait -= dt;
  if (s.wait <= 0 && s.trailA < 0.05) {
    s.phase = 'wait';
    s.wait = 0;
  }
}

/**
 * Mokra stijenka u ovoj sličici: vino koje dođe više smoči staklo (samo tako raste najviša razina); sloj se polako
 * povlači prema vinu; kad se vino smiri, u sloju se oblikuju lukovi i iz njih cure suze.
 */
function stepWall(w: Wine, t: number) {
  const W = w.wall;
  const p = W.p;
  const f = W.f;
  const gap = W.t < 0 ? 0 : t - W.t;
  const dt = Math.max(0, Math.min(0.1, gap));
  W.t = t;
  // dugo se nije crtalo (skrivena stranica): sloj se u međuvremenu povlačio, a suze su se izgubile
  const away = gap > 0.25 ? gap - dt : 0;
  if (away > 0) {
    W.sites.length = 0;
    W.ripples.length = 0;
    W.dirty = true;
  }
  // vino je mirno kad se ne njiše, ne vrti i ne ljulja
  const moving = Math.abs(w.ang.v) > 0.08 || w.spin > 0.04 || Math.abs(w.sw.vx) > 0.2 || Math.abs(w.sw.vz) > 0.2 || w.fast > 0.05 || w.slosh > 0.05;
  W.calm = moving ? 0 : W.calm + dt;
  const lq = W.lq;
  const S = W.sites;
  const ad = dt + away;
  // smočena stijenka: najviša razina do koje je vino stvarno došlo, po stupcima
  for (let j = 0; j < COLS; j++) {
    const cy = lq[j];
    if (cy >= NONE || !insideAt(W, W.cx[j], cy)) continue;
    if (cy < W.top[j] - 0.4 * f) {
      if (W.top[j] >= NONE || cy < W.top[j] - 3 * f) W.dirty = true;
      W.top[j] = cy;
      W.age[j] = 0;
      for (const s of S) if (Math.abs(s.x - W.cx[j]) < W.dx * 2) s.dead = true;
    } else if (W.top[j] < NONE) {
      W.age[j] += ad;
      // sloj se polako povlači prema vinu (brže kad je star)
      W.top[j] = Math.min(cy - f, W.top[j] + p.recede * ad * (1 + W.age[j] / p.life));
    }
  }
  let n = 0;
  for (const s of S) if (!s.dead || s.trailA > 0.02) S[n++] = s;
  S.length = n;
  // (zaglađivanje svaku drugu sličicu; i prije nastanka suza, da se temelje na svježem rubu sloja)
  if ((W.tick++ & 1) === 0 || away > 0 || (W.dirty && W.calm > CALM0)) {
    smoothTop(W);
    bumps(W);
  }
  if (W.dirty && W.calm > CALM0) {
    makeSites(W);
    W.dirty = false;
  }
  for (const s of S) stepSite(W, w, s, dt * s.spd);
  n = 0;
  for (const r of W.ripples) if ((r.a += dt) < 0.7) W.ripples[n++] = r;
  W.ripples.length = n;
}

// boja iz „rgba(r,g,b,a)” (zadnje pročitane se pamte – iste se crtaju u svakoj sličici)
const RGBA = new Map<string, [number, number, number, number]>();
function rgbaOf(s: string): [number, number, number, number] {
  let v = RGBA.get(s);
  if (!v) {
    const m = /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)/.exec(s);
    v = m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : [139, 35, 67, 0.6];
    if (RGBA.size > 64) RGBA.clear();
    RGBA.set(s, v);
  }
  return v;
}
// radna polja crtanja: vrh vina po stupcima (s popunjenim rupama), greben i prozirnost sloja
const CYD = new Float32Array(COLS);
const RDG = new Float32Array(COLS);
const RAL = new Float32Array(COLS);

/**
 * Sloj na stijenci (g je na čaši, koordinate čaše): jedna povezana proziran cjelina od stijenke do stijenke, od
 * grebena do vina; na vrhu tanka crta grebena s lukovima (blijedi gdje se sloj spaja s vinom), a iz lukova cure
 * suze – kap s blijedom nogom. Na bijeloj posudi u boji vina, na tamnoj u svjetlijoj boji ruba (odsjaj).
 */
function drawWall(g: CanvasRenderingContext2D, w: Wine, fill: string, edge: string, scale: number, light: number) {
  const W = w.wall;
  const p = W.p;
  const f = W.f;
  const lq = W.lq;
  let any = false;
  for (let j = 0; j < COLS; j++) {
    CYD[j] = lq[j];
    if (lq[j] < NONE) any = true;
  }
  if (!any || W.topS[0] >= NONE) return;
  // (stupci bez nacrtanog vina dobiju vrijednost susjeda)
  for (let j = 1; j < COLS; j++) if (CYD[j] >= NONE) CYD[j] = CYD[j - 1];
  for (let j = COLS - 2; j >= 0; j--) if (CYD[j] >= NONE) CYD[j] = CYD[j + 1];
  // boja: na bijelom boja vina, na tamnom svjetlija boja ruba (odsjaj); blijeda vina na bijelom malo jače
  const [r1, g1, b1] = rgbaOf(fill);
  const [r2, g2, b2] = rgbaOf(edge);
  const lr = r2 + (255 - r2) * 0.45;
  const lg = g2 + (255 - g2) * 0.45;
  const lb = b2 + (255 - b2) * 0.45;
  const R = Math.round(lr + (r1 - lr) * light);
  const G = Math.round(lg + (g1 - lg) * light);
  const B = Math.round(lb + (b1 - lb) * light);
  const seen = w.wallA ?? 1;
  const boost = (1 + light * 2 * Math.max(0, (0.3 * R + 0.59 * G + 0.11 * B) / 255 - 0.45)) * (1 + light * 0.4) * seen;
  const pre = `rgba(${R},${G},${B},`;
  const solid = pre + '1)';
  const ar = archOf(W);
  let y0 = Infinity;
  let y1 = -Infinity;
  let am = 0;
  for (let j = 0; j < COLS; j++) {
    const cy = CYD[j];
    const ry = Math.min(W.topS[j] + ar * Math.min(1, W.bump[j]), cy - 0.3 * f);
    RDG[j] = ry;
    RAL[j] = W.aS[j] * p.film * Math.min(1, (cy - ry) / (6 * f));
    am += RAL[j];
    if (ry < y0) y0 = ry;
    if (cy > y1) y1 = cy;
  }
  am /= COLS;
  y1 = Math.min(y1, W.bowlY);
  g.save();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  // sloj na staklu (jedva vidljiv): od grebena do vina, jedna cjelina
  if (y1 > y0 + 0.5) {
    g.beginPath();
    for (let j = 0; j < COLS; j++) (j ? g.lineTo : g.moveTo).call(g, W.cx[j], RDG[j]);
    for (let j = COLS - 1; j >= 0; j--) g.lineTo(W.cx[j], CYD[j]);
    g.closePath();
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, pre + Math.min(1, 0.13 * am * boost).toFixed(3) + ')');
    gr.addColorStop(0.2, pre + Math.min(1, 0.05 * am * boost).toFixed(3) + ')');
    gr.addColorStop(1, pre + Math.min(1, 0.09 * am * boost).toFixed(3) + ')');
    g.fillStyle = gr;
    g.fill();
  }
  // crta grebena u komadićima, svaki sa svojom prozirnošću (blijedi glatko gdje se sloj spaja s vinom)
  g.strokeStyle = solid;
  g.lineWidth = 1.5 / scale;
  for (let j = 0; j < COLS - 1; j += 3) {
    const e = Math.min(COLS - 1, j + 3);
    const qa = (RAL[j] + RAL[e]) / 2;
    if (qa < 0.01) continue;
    g.globalAlpha = Math.min(1, 0.5 * qa * boost);
    g.beginPath();
    g.moveTo(W.cx[j], RDG[j]);
    for (let k = j + 1; k <= e; k++) g.lineTo(W.cx[k], RDG[k]);
    g.stroke();
  }
  // suze: noga (trag) od vrha luka do kapi, kap sa sjajem
  for (const s of W.sites) {
    const a = (W.aS[colOf(W, s.x0)] * 0.6 + 0.4) * seen;
    if (s.phase !== 'wait' && s.trailA > 0.02 && s.top) {
      const cusp = ridgeAt(W, s.x0);
      g.beginPath();
      g.moveTo(s.x0, cusp);
      g.quadraticCurveTo((s.x0 + s.x) / 2 + Math.sin(s.seed) * 1.2 * f, (cusp + s.y) / 2, s.x, s.y);
      g.strokeStyle = solid;
      g.globalAlpha = Math.min(1, 0.32 * s.trailA * a * boost);
      g.lineWidth = Math.max(0.8 / scale, s.r * 0.75);
      g.stroke();
    }
    if (s.phase === 'grow' || s.phase === 'slide') {
      const st = s.phase === 'slide' ? Math.min(0.5, s.v / (p.vmax * 2)) : 0;
      g.beginPath();
      g.ellipse(s.x, s.y, s.r * (1 - st * 0.25), s.r * (1 + st), -w.ea, 0, Math.PI * 2);
      g.fillStyle = solid;
      g.globalAlpha = Math.min(1, 0.78 * a * boost);
      g.fill();
      g.globalAlpha = 0.6 * a;
      g.strokeStyle = solid;
      g.lineWidth = 0.6 / scale;
      g.stroke();
      if (s.r * scale > 1) {
        g.beginPath();
        g.arc(s.x - s.r * 0.35, s.y - s.r * 0.4, Math.max(0.35 / scale, s.r * 0.3), 0, Math.PI * 2);
        g.fillStyle = '#FFFFFF';
        g.globalAlpha = 0.55 * a;
        g.fill();
      }
    }
  }
  // val gdje je kap stigla do vina
  g.strokeStyle = '#FFFFFF';
  g.lineWidth = 0.8 / scale;
  for (const r of W.ripples) {
    const k = r.a / 0.7;
    const cy = lqAt(W, r.x);
    if (cy >= NONE) continue;
    g.globalAlpha = 0.22 * (1 - k) * seen;
    g.beginPath();
    g.ellipse(r.x, cy, (2 + k * 9) * f, (1 + k * 2) * f, -w.ea, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();
}

/** Obris čaše u tankoj crti (g je već na stopi čaše, mjerilo 1 = jedinice čaše). */
export function drawGlass(g: CanvasRenderingContext2D, s: GlassShape, alpha = 0.55, scale = 1) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = `rgba(244,230,206,${alpha})`;
  g.lineWidth = 1.4 / scale;
  g.stroke(pathOf(s));
  g.beginPath();
  g.ellipse(0, s.rimY, s.rw, Math.max(2, s.rw * 0.12), 0, 0, Math.PI * 2);
  g.stroke();
  if (!s.noStem) {
    g.beginPath();
    g.moveTo(0, s.bowlY);
    g.lineTo(0, 0);
    g.stroke();
    g.beginPath();
    g.ellipse(0, 0, s.fw, 4.5, 0, 0, Math.PI * 2);
    g.stroke();
  }
  if (s.cuts) {
    g.lineWidth = 0.9 / scale;
    g.strokeStyle = `rgba(244,230,206,${alpha * 0.55})`;
    g.beginPath();
    for (const c of s.cuts) c.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
    g.stroke();
  }
  g.strokeStyle = `rgba(255,255,255,${alpha * 0.4})`;
  g.lineWidth = 2.4 / scale;
  g.beginPath();
  g.moveTo(-(s.rw - 6), s.rimY + 14);
  g.quadraticCurveTo(-(s.mw - 4), s.rimY + s.bh * 0.42, -(s.rw - 10), s.rimY + s.bh * 0.66);
  g.stroke();
}

/** Je li mobitel naopako (dovoljno blizu 180°) – tada vino kapa. */
export const upsideDown = (rollDeg: number) => Math.abs(rollDeg) >= 170;

/**
 * Sat kapanja: dok je mobitel naopako, svake minute točno 15 kapljica u nasumičnim trenucima
 * (svaka minuta ima novi raspored). Vraća koliko kapljica treba pustiti u ovom koraku.
 */
export function dripClock(perMinute = 15) {
  let up = 0;
  let minute = -1;
  let times: number[] = [];
  let next = 0;
  return (dt: number, isUp: boolean): number => {
    if (!isUp) {
      up = 0;
      minute = -1;
      return 0;
    }
    up += dt;
    let n = 0;
    for (;;) {
      const m = Math.floor(up / 60);
      if (m !== minute) {
        minute = m;
        times = Array.from({ length: perMinute }, () => Math.random() * 60).sort((a, b) => a - b);
        next = 0;
      }
      if (next < times.length && minute * 60 + times[next] <= up) {
        next++;
        n++;
        continue;
      }
      return n;
    }
  };
}

export type Drop = { x: number; y: number; vx: number; vy: number; age: number };

/** Nova kapljica s ruba čaše (u koordinatama zaslona): s nižeg kraja ruba, prema stvarnom dolje. */
export function dropFromRim(rimL: Pt, rimR: Pt, gx: number, gy: number): Drop {
  const dx = rimR[0] - rimL[0];
  const dy = rimR[1] - rimL[1];
  const len = Math.hypot(dx, dy) || 1;
  // niži kraj ruba (uz stvarno dolje) dobiva više kapljica
  const side = Math.max(-0.4, Math.min(0.4, ((dx / len) * gx + (dy / len) * gy) * 3));
  const u = Math.max(0.08, Math.min(0.92, 0.5 + side + (Math.random() - 0.5) * 0.5));
  return { x: rimL[0] + dx * u, y: rimL[1] + dy * u, vx: 0, vy: 0, age: 0 };
}

/** Pomakni i nacrtaj kapljice (zaslon); vraća one koje su još na ekranu. */
export function stepDrops(g: CanvasRenderingContext2D, drops: Drop[], gx: number, gy: number, dt: number, w: number, h: number, colour: string): Drop[] {
  const keep: Drop[] = [];
  for (const d of drops) {
    d.age += dt;
    // kapljica se prvo malo „objesi” na rubu, pa padne
    if (d.age > 0.35) {
      d.vx += gx * 1400 * dt;
      d.vy += gy * 1400 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
    }
    if (d.x < -20 || d.x > w + 20 || d.y < -20 || d.y > h + 20) continue;
    const grow = Math.min(1, d.age / 0.35);
    const sp = Math.hypot(d.vx, d.vy);
    const stretch = 1 + Math.min(1.2, sp / 900);
    g.save();
    g.translate(d.x, d.y);
    g.rotate(Math.atan2(gx, gy) * -1);
    g.beginPath();
    const r = 3.2 * grow;
    g.moveTo(0, -r * 2.2 * stretch);
    g.bezierCurveTo(r * 0.9, -r * 0.6, r, r * 0.4, 0, r);
    g.bezierCurveTo(-r, r * 0.4, -r * 0.9, -r * 0.6, 0, -r * 2.2 * stretch);
    g.fillStyle = colour;
    g.fill();
    g.restore();
    keep.push(d);
  }
  return keep;
}
