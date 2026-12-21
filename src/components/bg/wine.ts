// Vino u čaši za pozadine Traži: čaša je nacrtana na zaslonu, a vino „sjedi” prema stvarnom dolje, kao u pravoj
// čaši – površina je vodoravna. Kad je mobitel nagnut toliko da vino dođe do ruba, malo vina iscuri preko nižeg
// dijela ruba (najviše oko četvrtine), a ostatak ostane uz rub; kad se mobitel uspravi, čaša se polako ponovno
// napuni. Kad je mobitel naopako (180°), iz čaše kapa: točno 15 kapljica u minuti, u nasumičnim trenucima
// (svaka minuta ima svoj raspored), dokle god je mobitel naopako.
// Vinske suze kao u pravoj čaši: staklo je mokro samo dokle je nacrtano vino stvarno došlo (nagib, valovi,
// vrtnja). Kad se vino povuče, iznad njega ostane tanak sloj zalijepljen za staklo – ne miče se s vinom i nikad
// se ne diže sam – koji se polako cijedi i suši; ostaje samo ponekad i samo na dijelovima stijenke, a iz njih s
// gornjeg ruba cure tanke suze s kapljicom na dnu (vidi `Wall`).

import { GLASSES } from '../../data/glasses';

export type Pt = [number, number];
/** Prvih šest su ručno oblikovani; ostali (iso…kristal) izvedeni su iz crteža u data/glasses.ts (`fromDrawing`). */
export type GlassKind = 'bordeaux' | 'burgundy' | 'bijelo' | 'flute' | 'coupe' | 'desert' | 'iso' | 'tulipan' | 'bez_stalka' | 'dekanter' | 'kristal';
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
};

export type Tears = { n: number; speed: number; width: number; hold: number };

// ——— Vinske suze ———
// Kao u pravoj čaši (Marangonijev učinak): nakon vrtnje je staklo do visine do koje je vino došlo prevučeno tankim,
// gotovo nevidljivim slojem. Na njegovu gornjem rubu se za sekundu-dvije skupi deblji vodoravni rub (greben), koji
// se objesi u lukove („gotički prozori”); iz podnožja lukova narastu kapi koje lijeno kliznu natrag u vino kao suze
// (uska prozirna pruga s okruglom kapljicom na dnu). Dok sloja ima, nastaju nove; greben se polako spušta i suši.
// Stijenka se prati u stupcima preko cijele širine čaše, u koordinatama ČAŠE: sloj je zalijepljen za staklo, pa
// ostaje na istom mjestu i kad se mobitel nagne (ne klizi s vinom). Za svaki stupac: vrh nacrtanog vina u toj
// sličici, gornji rub mokrog dijela i vodostaj (najviše do kuda je vino stvarno došlo). Rub sloja nikad nije
// iznad vodostaja i nikad se ne diže sam – samo vino koje dođe više podigne ga. Sloj ostaje samo ponekad i samo na
// dijelovima stijenke (ostalo se osuši za manje od sekunde).

/** Koliko stupaca stijenke se prati (preko cijele širine čaše). */
const COLS = 40;
/** „Nema” (stupac bez vina ili bez sloja). */
const NONE = 1e6;
/** Koliko često sloj (i suze) ostane kad se vino povuče – samo ponekad; inače se stijenka brzo osuši. */
const KEEP = 0.8;
// koliko blizu ruba sloja vino mora biti da ga „dotiče” (jedinice čaše), i od koje visine se sloj uopće vidi (niži
// trag je samo rub vina koji se njiše – bez toga bi oko površine uvijek bila „aura”)
const TOUCH = 0.3;
const SEEN0 = 4;
// sloj se vidi tek kad se vino popelo bar toliko iznad razine koju bi imalo (mirno ili nagnuto) – sitni valovi i
// preljev nakon nagiba ne ostavljaju ništa; do pune jačine za još nekoliko jedinica
const REACH0 = 9;
const REACH1 = 14;

/**
 * Suza (noga): mjesto na staklu (sin i cos kuta oko čaše – uz rubove posude su zbog perspektive gušće i uže),
 * dubina luka, podnožje luka u ovoj sličici (x, y; `act` = ima ga), vrh kapljice (x, y; `off` = pomak u stranu
 * kad je čaša nagnuta), brzina, debljina, starost, koliko se dugo kapljica skuplja, koliko još stoji (zastane) i
 * kad se stopila s vinom (0 = još curi). `root` = podnožje (x) za provjeru u testnoj verziji.
 */
type Leg = { s: number; c: number; d: number; act: boolean; root: number; fy: number; on: boolean; at: number; x: number; y: number; off: number; v: number; w: number; age: number; bead: number; stop: number; done: number };

/** Mokra stijenka po stupcima preko čaše (jedinice čaše, y prema dolje). */
export type Wall = {
  /** x sredine svakog stupca, razmak stupaca i najveća poluširina posude. */
  cx: Float32Array;
  dx: number;
  xm: number;
  /** Poluširina posude na visini y (po jedinicu od ruba) – suze idu niz stijenku, pa se uz rubove pomiču prema sredini. */
  rad: Float32Array;
  rimY: number;
  /** Vrh nacrtanog vina u stupcu u ovoj sličici (NONE: vina tu nema). */
  lq: Float32Array;
  /** Gornji rub mokrog dijela (sloja) – nikad iznad vodostaja. */
  top: Float32Array;
  /** Vodostaj: najviše do kuda je vino došlo otkad je stupac zadnji put bio suh. */
  hw: Float32Array;
  /** Koliko sloja još ima (1 svjež – 0 suho), sekunde otkad se vino povuklo i koliko sloj ondje traje (s). */
  th: Float32Array;
  left: Float32Array;
  life: Float32Array;
  /** Gornji rub sloja u trenutku kad se vino povuklo (odatle se sloj suši prema dolje). */
  rel: Float32Array;
  /** Razina mirnog vina u uspravnoj čaši (y čaše) i za koliko vina je izračunata. */
  calmY: number;
  calmA: number;
  /**
   * Trajanje sloja za ovu priliku (vrtnja, zapljuskivanje), po stupcima: kratko (osuši se) i dugo (ostane), i gdje
   * ostane – 1–2 dijela (sredina, poluširina, mekoća) unutar pojasa stijenke na kojem se vino stvarno popelo iznad
   * mirne razine (nikad drugdje).
   */
  qk: Float32Array;
  lg: Float32Array;
  pk: Float32Array;
  /** Do kuda se sloj vidi (y čaše): mirna razina ili srednja površina sada, što je više – niže će vino opet poplaviti. */
  ref: Float32Array;
  /** Koliko se sloj u stupcu vidi u ovoj sličici (0 = nimalo; za provjeru u testnoj verziji). */
  vis: Float32Array;
  /** Gornji rub sloja (greben) za crtanje – zaglađen samo prema dolje, nikad iznad vodostaja; lukovi su ispod njega. */
  edge: Float32Array;
  /** Koliko dugo sloj ove prilike traje (s) – po tome se greben spušta. */
  hold: number;
  /** Ostaje li sloj ovaj put, traje li prilika i koliko se dugo već ništa ne vidi; vrti li se vino. */
  keep: boolean;
  on: boolean;
  quiet: number;
  spun: boolean;
  /** Vrijeme zadnje sličice (s) i koliko je puta stijenka namjerno smočena (`wetWall`). */
  t: number;
  traces: number;
  /** Suze, s lijeva na desno. */
  legs: Leg[];
  /** Prijelaz boje sloja preko stijenke: složi se iznova tek kad se jačina negdje vidljivo promijeni. */
  grad: CanvasGradient | null;
  gradKey: string;
  gradA: Float32Array;
};

const colOf = (W: Wall, x: number) => Math.max(0, Math.min(COLS - 1, Math.floor((x - W.cx[0]) / W.dx + 0.5)));
/** Poluširina posude na visini y. */
const radAt = (W: Wall, y: number) => {
  const f = Math.max(0, Math.min(W.rad.length - 1.001, y - W.rimY));
  const i = Math.floor(f);
  return W.rad[i] + (W.rad[i + 1] - W.rad[i]) * (f - i);
};
const sm = (x: number) => {
  const u = x < 0 ? 0 : x > 1 ? 1 : x;
  return u * u * (3 - 2 * u);
};

/** Mjesta na stijenci odakle cure suze: prilično pravilno oko čaše (u bočnom pogledu uz rubove gušće). */
function makeLegs(t: Tears): Leg[] {
  const n = Math.max(7, Math.min(18, Math.round(5 + t.n * 0.9)));
  const A = 1.32;
  return Array.from({ length: n }, (_, i) => {
    const a = -A + ((i + 0.5 + (Math.random() - 0.5) * 0.45) / n) * 2 * A;
    return { s: Math.sin(a), c: Math.cos(a), d: 0.75 + Math.random() * 0.5, act: false, root: 0, fy: 0, on: false, at: 0, x: 0, y: 0, off: 0, v: t.speed, w: t.width, age: 0, bead: 1, stop: 0, done: 0 };
  });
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
  return { cx, dx, xm, rad, rimY: s.rimY, lq: arr(NONE), top: arr(NONE), hw: arr(NONE), th: arr(0), left: arr(0), life: arr(0.6), rel: arr(NONE), calmY: 0, calmA: -1, qk: arr(0.6), lg: arr(0.6), pk: new Float32Array(6), ref: arr(NONE), vis: arr(0), edge: arr(NONE), hold: t.hold, keep: false, on: false, quiet: 0, spun: false, t: -1, traces: 0, legs: makeLegs(t), grad: null, gradKey: '', gradA: arr(-1) };
}

/**
 * Nova prilika (vino se zavrtjelo ili zapljusnulo stijenku): ostaje li sloj ovaj put i gdje – na 1–2 široka dijela
 * stijenke mekih rubova traje `hold` sekundi (malo različito po stijenci); drugdje se osuši za manje od sekunde.
 */
function newChance(W: Wall, t: Tears, sure = false, p = KEEP) {
  let keep = sure || Math.random() < p;
  // (testna verzija: provjera smije odrediti ostaje li sloj)
  if (!sure && process.env.EXPO_PUBLIC_STRESS === '1' && typeof window !== 'undefined') {
    const f = (window as unknown as { __suzeKeep?: boolean }).__suzeKeep;
    if (typeof f === 'boolean') keep = f;
  }
  W.keep = keep;
  W.hold = t.hold;
  W.on = true;
  W.quiet = 0;
  // gdje ostane: 1–2 dijela pojasa koji je vino smočilo (rubovi meki) – sloj je djelomičan, ali kad ostane, vidi se
  const K = W.pk;
  K.fill(0);
  if (keep) {
    const two = Math.random() < 0.3;
    for (let m = 0; m < (two ? 2 : 1); m++) {
      K[3 * m] = two ? 0.12 + 0.45 * m + Math.random() * 0.3 : 0.3 + Math.random() * 0.4;
      K[3 * m + 1] = (two ? 0.2 : 0.32) + Math.random() * 0.16;
      K[3 * m + 2] = 0.08 + Math.random() * 0.06;
    }
  }
  const ph = Math.random() * 6.28;
  const fq = 5 + Math.random() * 6;
  for (let j = 0; j < COLS; j++) {
    const u = (j + 0.5) / COLS;
    W.qk[j] = 0.45 + 0.4 * (0.5 + 0.5 * Math.sin(u * fq * 1.7 + ph));
    W.lg[j] = t.hold * (0.8 + 0.4 * (0.5 + 0.5 * Math.sin(u * fq + ph)));
    // (sloj koji se upravo stvara dobiva novo trajanje)
    if (W.left[j] < 0.25) W.life[j] = W.qk[j];
  }
  // suze nastanu tek kad se greben skupi, i ne sve odjednom
  for (const L of W.legs) if (!L.on) L.at = Math.max(L.at, W.t + 1.4 + Math.random() * 1.8);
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
  newChance(W, w.tears, true);
  W.traces++;
  const ceil = levelOf(w.shape, w.full);
  const ph = Math.random() * 6.28;
  for (let j = 0; j < COLS; j++) {
    const x = W.cx[j];
    // površina (bez valova) na tom mjestu i blago nepravilan gornji rub traga – samo niže od zadane visine
    const ys = (w.c - x * w.gx) / w.gy;
    const up = Math.max(ceil, ys - climb);
    const want = up + (ys - up) * 0.18 * (0.5 + 0.5 * Math.sin(j * 0.42 + ph));
    if (want < W.top[j]) W.top[j] = want;
    W.hw[j] = Math.min(W.hw[j], W.top[j]);
    W.rel[j] = W.top[j];
    W.th[j] = 1;
    W.left[j] = 0.01;
  }
  // (namjerni trag: sloj ostane gdje se vino popelo iznad sadašnje razine)
  W.calmA = -1;
  lifeFor(W, w, true);
}

/**
 * Koliko dugo sloj traje u stupcima koje vino sada dotiče (ili sve, `all`): dugo samo na odabranim dijelovima pojasa
 * na kojem je vodostaj bar 5 jedinica iznad mirne razine (i to više što se vino popelo više), drugdje se brzo osuši.
 */
function lifeFor(W: Wall, w: Wine, all = false) {
  if (Math.abs(W.calmA - w.amount) > 1e-6) {
    W.calmA = w.amount;
    W.calmY = levelOf(w.shape, w.amount);
  }
  // (pojas: gdje se vino popelo bar 5 jedinica i bar do petine najviše visine)
  let most = 0;
  for (let j = 0; j < COLS; j++) if (W.hw[j] < NONE) most = Math.max(most, W.calmY - W.hw[j]);
  const lim = Math.max(REACH0, most * 0.2);
  let a = -1;
  let b = -1;
  for (let j = 0; j < COLS; j++)
    if (W.hw[j] < NONE && W.calmY - W.hw[j] > lim) {
      if (a < 0) a = j;
      b = j;
    }
  const K = W.pk;
  for (let j = 0; j < COLS; j++) {
    if (!all && !(W.lq[j] < NONE && W.lq[j] <= W.top[j] + TOUCH)) continue;
    let m = 0;
    if (W.keep && a >= 0 && j >= a && j <= b && W.hw[j] < NONE) {
      const u = (j - a + 0.5) / (b - a + 1);
      for (let q = 0; q < 2; q++) if (K[3 * q + 1] > 0) m = Math.max(m, sm((K[3 * q + 1] - Math.abs(u - K[3 * q])) / K[3 * q + 2]));
      // (i to više što se vino ondje popelo više: mali zapljusak natrag na drugu stranu ne ostavi ništa)
      const up = W.calmY - W.hw[j];
      m *= sm((up - REACH0) / 5) * sm((up - 0.25 * most) / (0.25 * most + 1e-3));
    }
    W.life[j] = W.qk[j] + (W.lg[j] - W.qk[j]) * m;
  }
}
/** Obične suze (kad analiza ne kaže drukčije). */
export const TEARS: Tears = { n: 9, speed: 14, width: 1.4, hold: 8 };

/** Kakve suze ostavlja ovo vino (npr. kad se promijeni odgovor u analizi). */
export function setTears(w: Wine, t: Tears) {
  const o = w.tears;
  if (o.n === t.n && Math.abs(o.speed - t.speed) < 0.2 && Math.abs(o.width - t.width) < 0.05 && Math.abs(o.hold - t.hold) < 0.2) return;
  w.tears = t;
  w.wall.legs = makeLegs(t);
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
  wallLevels(w.wall, X, top, n, ox, oy, ca, sa);
  stepWall(w, t);
  const drawn = drawWall(g, w, fill, edge, scale, light);
  // (testna verzija: provjera prati vino, sloj i nacrtani rub sloja u svakoj sličici)
  if (process.env.EXPO_PUBLIC_STRESS === '1' && typeof window !== 'undefined') {
    const hook = (window as unknown as { __suze?: (w: Wine, g: CanvasRenderingContext2D, px: Float32Array, py: Float32Array, n: number) => void }).__suze;
    if (hook) hook(w, g, PX, PY, drawn);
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

/** Koliko dugo trag suze ostane na staklu nakon što se kapljica stopi s vinom (s). */
const TRAIL = 1.1;

/**
 * Mokra stijenka u ovoj sličici: vino koje dođe više smoči staklo (samo tako raste vodostaj); gdje se povuklo,
 * sloj ostane na staklu, cijedi se i suši; suze cure iz sloja prema vinu.
 */
function stepWall(w: Wine, t: number) {
  const W = w.wall;
  const gap = W.t < 0 ? 0 : t - W.t;
  const dt = Math.max(0, Math.min(0.1, gap));
  W.t = t;
  // dugo se nije crtalo (prazna čaša u pješčanom satu, skrivena stranica): sloj se u međuvremenu sušio
  const away = gap > 0.25 ? gap - dt : 0;
  if (away > 0) for (const L of W.legs) L.on = false;
  // svaka vrtnja je nova prilika da sloj ostane
  if (w.spin > 0.3) {
    if (!W.spun) {
      W.spun = true;
      newChance(W, w.tears);
    }
  } else if (w.spin < 0.12) W.spun = false;
  // Cijeđenje: greben polako klizi niz staklo prema razini mirnog vina (isprva sporo, pa brže; do kraja prilike
  // prijeđe oko dvije trećine puta) – svuda jednako, pa zadrži oblik; gdje sloja nestane, samo izblijedi.
  // Brzina ne ovisi o tome gdje je vino sada: kad se čaša nagne, sloj ostaje na staklu.
  if (Math.abs(W.calmA - w.amount) > 1e-6) {
    W.calmA = w.amount;
    W.calmY = levelOf(w.shape, w.amount);
  }
  // Sloj se vidi samo iznad mirne razine (i iznad srednje površine sada, ako je ondje više): niže je vino tek
  // otišlo i opet će ga poplaviti – kad se čaša nagne na jednu stranu, na drugoj se zato ništa ne pojavi.
  for (let j = 0; j < COLS; j++) W.ref[j] = w.gy > 0.05 ? Math.min(W.calmY, (w.c - W.cx[j] * w.gx) / w.gy) : W.calmY;
  const v0 = w.tears.speed * 0.012;
  let most = 0;
  for (let j = 0; j < COLS; j++) {
    const lq = W.lq[j];
    if (lq < NONE && lq <= W.top[j] + TOUCH) {
      // vino je ovdje: staklo je mokro do njega
      if (lq < W.top[j]) W.top[j] = lq;
      W.th[j] = 1;
      W.left[j] = 0;
      W.rel[j] = W.top[j];
    } else {
      W.left[j] += dt + away;
      const k = Math.min(1, W.left[j] / W.life[j]);
      W.th[j] = k >= 1 ? 0 : 1 - k * k * k;
      const kd = Math.min(1, W.left[j] / W.hold);
      if (W.rel[j] < NONE) W.top[j] = Math.max(W.top[j] + v0 * dt, W.rel[j] + Math.max(0, W.calmY - W.rel[j]) * 0.7 * kd * Math.sqrt(kd));
      if (lq < NONE) W.top[j] = Math.min(lq, W.top[j]);
    }
    if (lq >= NONE) continue;
    // suho: mokro je samo ispod vina, a vodostaj kreće od njega
    if (W.th[j] <= 0) W.top[j] = lq;
    W.hw[j] = W.th[j] <= 0 ? lq : Math.min(W.hw[j], lq);
    if (W.th[j] > 0.05 && Math.min(lq, W.ref[j]) - W.top[j] > most) most = Math.min(lq, W.ref[j]) - W.top[j];
  }
  // Zapljuskivanje (vino se popelo iznad mirne razine ili se povuklo i ostavilo vidljiv trag) je isto nova prilika –
  // počinje čim se vino počne penjati, pa i sloj koji se stvara pri penjanju pripada njoj.
  let rise = 0;
  for (let j = 0; j < COLS; j++) if (W.lq[j] < NONE) rise = Math.max(rise, W.calmY - W.lq[j]);
  if (most > REACH0 || rise > REACH0) {
    W.quiet = 0;
    if (!W.on) newChance(W, w.tears, false, 0.5);
  } else if (W.on && (W.quiet += dt) > 0.8) W.on = false;
  // gdje vino sada dotiče stijenku: koliko će sloj ondje trajati kad se povuče
  if (W.on) lifeFor(W, w);
  // Suze: samo kad sloj ostaje, iz podnožja lukova (kad se greben skupi). Kapljica se skupi, pa lijeno klizi niz
  // staklo prema vinu – svaka svojom brzinom, ponekad malo zastane – i iza sebe ostavi tanak trag; kad se stopi s
  // vinom, trag se brzo izgubi, a iz istog podnožja (dok sloja ima) poslije krene nova.
  for (const L of W.legs) {
    if (!L.on) {
      if (!W.keep || !L.act || t < L.at) continue;
      const j = colOf(W, L.root);
      if (W.th[j] > 0.5 && W.life[j] > 2.5 && W.left[j] > 1.2 && W.lq[j] < NONE && Math.min(W.lq[j], W.ref[j]) - L.fy > 6) {
        L.on = true;
        L.age = 0;
        L.done = 0;
        L.stop = 0;
        L.off = 0;
        L.bead = 0.4 + Math.random() * 0.8;
        L.x = L.root;
        L.y = L.fy;
        L.v = w.tears.speed * (0.3 + 0.45 * Math.random());
        L.w = w.tears.width * (0.8 + 0.4 * Math.random());
      }
      continue;
    }
    if (L.done) {
      if (t - L.done > TRAIL) {
        L.on = false;
        L.at = t + 0.4 + Math.random() * 2.2;
      }
      continue;
    }
    // podnožja više nema (sloj se ondje osušio) ili ga je vino opet dohvatilo: kapljica se razlije, bez traga
    if (L.act && W.lq[colOf(W, L.root)] <= L.fy + 0.5) {
      L.on = false;
      L.at = t + 0.4 + Math.random() * 2.2;
      continue;
    }
    if (!L.act) {
      L.done = Math.max(t, 1e-3);
      continue;
    }
    L.age += dt;
    if (L.age < L.bead) {
      // kapljica se skuplja u podnožju luka
      L.x = L.root;
      L.y = Math.max(L.y, L.fy);
      continue;
    }
    // klizi prema stvarnom dolje, niz stijenku (uz rubove posude zato prema sredini); ponekad malo zastane
    if (L.stop > 0) L.stop -= dt;
    else if (L.age - L.bead > 0.6 && Math.random() < dt * 0.4) L.stop = 0.25 + Math.random() * 0.7;
    const sp = L.stop > 0 ? 0 : L.v * Math.min(1, 0.25 + (L.age - L.bead) * 0.6);
    L.y = Math.max(L.fy, L.y + sp * w.gy * dt);
    L.off += sp * w.gx * dt;
    L.x = radAt(W, L.y) * L.s + L.off;
    // stigla do vina (ili se sloj ondje osušio): stopi se, bez pljuska
    const jc = colOf(W, L.x);
    if (W.lq[jc] >= NONE || L.y >= W.lq[jc] - 0.4 || W.th[jc] < 0.02) {
      L.done = Math.max(t, 1e-3);
      if (W.lq[jc] < NONE) L.y = Math.min(L.y, W.lq[jc]);
    }
  }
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
// po stupcima: gornji rub prije zaglađivanja, jačina sloja (i zaglađena – bez pruga, a rubovi dijelova meki),
// koliko se skupio greben i koliko su se razvili lukovi; greben i lukovi gušće uzorkovani (SUB točaka po stupcu);
// podnožja lukova (x, dubina) s lijeva na desno
const TOPS = new Float32Array(COLS);
const SHOW = new Float32Array(COLS);
const SOFT = new Float32Array(COLS);
const FL = new Float32Array(COLS);
const RID = new Float32Array(COLS);
const ARCH = new Float32Array(COLS);
const SUB = 4;
const PX = new Float32Array(COLS * SUB * 2);
const PY = new Float32Array(COLS * SUB * 2);
const FX = new Float32Array(32);
const FD = new Float32Array(32);
// koliko se vide (dio jačine boje): sloj, greben (pojas iznad lukova i njegov gornji rub), lukovi, trag suze,
// kapljica, njen gušći donji dio i sjaj – na tamnom i na bijelom
const A_FILM = [0.045, 0.06];
const A_BAND = [0.09, 0.1];
const A_RIDGE = [0.34, 0.3];
const A_ARCH = [0.34, 0.3];
const A_LEG = [0.46, 0.52];
const A_DROP = [0.55, 0.62];
const A_DEEP = 0.3;
const A_SHINE = 0.8;

/**
 * Sloj na stijenci (g je na čaši, koordinate čaše): gotovo nevidljiv proziran sloj od grebena do vina; kad se vino
 * povuče, na gornjem rubu se skupi greben (malo tamniji pojas) koji se objesi u lukove, a iz podnožja lukova cure
 * suze – uska prozirna pruga s okruglom, sjajnom kapljicom na dnu. Sve je uvijek ispod vodostaja (greben se
 * zaglađuje i spušta samo prema dolje, lukovi i suze su ispod njega). Na bijeloj posudi u boji vina, na tamnoj u
 * svjetlijoj boji ruba (odsjaj). Vraća koliko točaka grebena i lukova je u PX/PY (za provjeru u testnoj verziji).
 */
function drawWall(g: CanvasRenderingContext2D, w: Wine, fill: string, edge: string, scale: number, light: number): number {
  const W = w.wall;
  const E = W.edge;
  const lq = W.lq;
  const legs = W.legs;
  let j0 = -1;
  let j1 = -1;
  for (let j = 0; j < COLS; j++) {
    TOPS[j] = lq[j] < NONE && W.th[j] > 0.02 && W.top[j] < lq[j] ? W.top[j] : lq[j];
    // (sloj se vidi samo do mirne razine – vidi `ref`)
    FL[j] = lq[j] < NONE ? Math.min(lq[j], W.ref[j]) : NONE;
    W.vis[j] = 0;
    if (lq[j] < NONE) {
      if (j0 < 0) j0 = j;
      j1 = j;
    }
  }
  for (const L of legs) L.act = false;
  if (j0 < 0) return 0;
  // gornji rub bez oštrih vrhova (zaglađen preko susjeda samo prema dolje – nikad iznad vodostaja)
  let any = false;
  for (let j = 0; j < COLS; j++) {
    if (lq[j] >= NONE) {
      E[j] = NONE;
      SHOW[j] = 0;
      continue;
    }
    let sum = 3 * TOPS[j];
    for (let m = 1; m <= 2; m++) sum += (3 - m) * (TOPS[Math.max(j0, j - m)] + TOPS[Math.min(j1, j + m)]);
    E[j] = Math.min(lq[j], Math.max(TOPS[j], sum / 9));
    // (koliko se vino ovdje popelo iznad razine, a sloj još nije posve spušten)
    SHOW[j] = W.th[j] * sm((W.ref[j] - W.hw[j] - REACH0) / (REACH1 - REACH0)) * sm((FL[j] - E[j] - 1) / 3);
  }
  let rs = 0;
  let rw = 0;
  for (let j = 0; j < COLS; j++) {
    let sum = 0;
    for (let m = -3; m <= 3; m++) sum += SHOW[Math.max(0, Math.min(COLS - 1, j + m))] * (4 - Math.abs(m));
    // (zaglađeno preko susjeda: bez pruga, a prema rubu dijela sloj postupno blijedi)
    const b = sum / 16;
    SOFT[j] = b * b;
    if (SOFT[j] > 0.01) any = true;
    // greben se skupi u sekundi-dvije nakon što se vino povuče, a lukovi malo poslije – samo gdje sloj ostaje
    const keep = W.keep && W.life[j] > 2 ? 1 : 0;
    RID[j] = keep * sm((W.left[j] - 0.2) / 1.1);
    ARCH[j] = keep * sm((W.life[j] - 1.5) / 2) * sm((W.left[j] - 0.6) / 1.4);
    rs += RID[j] * SOFT[j];
    rw += SOFT[j];
  }
  if (!any) return 0;
  const rid = rw > 0 ? rs / rw : 0;
  // crta se samo dio stijenke na kojem sloja ima (uz jedan stupac sa svake strane)
  let ja = j1;
  let jb = j0;
  for (let j = j0; j <= j1; j++)
    if (SOFT[j] > 0.004) {
      if (j < ja) ja = j;
      jb = j;
    }
  ja = Math.max(j0, ja - 1);
  jb = Math.min(j1, jb + 1);
  for (let j = ja; j <= jb; j++) if (FL[j] - E[j] > 0.3) W.vis[j] = SOFT[j];
  // vrijednost po stupcima na mjestu x (linearno između stupaca)
  const at = (a: Float32Array, x: number) => {
    const f = Math.max(ja, Math.min(jb, (x - W.cx[0]) / W.dx));
    const j = Math.min(jb, Math.floor(f));
    const jn = Math.min(jb, j + 1);
    return a[j] + (a[jn] - a[j]) * (f - j);
  };
  // podnožja lukova (odakle cure suze): na grebenu, prilično pravilno oko čaše; luk je to dublji što je razmak veći
  const nom = (2 * W.xm) / legs.length;
  let nf = 0;
  for (const L of legs) {
    const x = radAt(W, E[colOf(W, W.xm * L.s)]) * L.s;
    const j = colOf(W, x);
    if (j < ja || j > jb || SOFT[j] < 0.05 || FL[j] - E[j] < SEEN0) continue;
    L.act = true;
    L.root = x;
    FX[nf++] = x;
  }
  let k = 0;
  for (const L of legs) {
    if (!L.act) continue;
    const gap = Math.min(nom * 1.6, ((k + 1 < nf ? FX[k + 1] : FX[k] + nom) - (k > 0 ? FX[k - 1] : FX[k] - nom)) / 2);
    const e = at(E, L.root);
    const l = at(FL, L.root);
    const d = at(ARCH, L.root) * Math.max(0, Math.min(gap * (0.45 + 0.45 * L.d), (l - e) * 0.4, 7));
    // (podnožje je na stijenci na svojoj visini – uz rubove posude malo bliže sredini)
    L.root = radAt(W, e + d) * L.s;
    L.fy = Math.min(at(FL, L.root) - 1, at(E, L.root) + d);
    FX[k] = L.root;
    FD[k] = Math.max(0, L.fy - at(E, L.root));
    k++;
  }
  // greben (PY) i lukovi ispod njega (PY + np) gusto uzorkovani
  let np = 0;
  const x0 = W.cx[ja];
  const span = W.cx[jb] - x0;
  const nn = Math.max(2, Math.round((jb - ja) * SUB) + 1);
  const half = nn;
  k = 0;
  for (let i = 0; i < nn; i++) {
    const x = x0 + (span * i) / (nn - 1);
    const e = at(E, x);
    const l = at(FL, x);
    let a = e;
    while (k < nf - 1 && FX[k + 1] <= x) k++;
    if (nf > 1 && x >= FX[k] && k < nf - 1) {
      const wd = FX[k + 1] - FX[k];
      if (wd > 0.3 && wd < nom * 2.2) {
        const s = (x - FX[k]) / wd;
        const u = Math.abs(2 * s - 1);
        // luk kao gotički prozor: uz podnožja okomito, na vrhu (dotiče greben) blago zašiljen
        const p = 1 - Math.sqrt(Math.max(0, 1 - Math.pow(u, 1.3)));
        a = e + (FD[k] + (FD[k + 1] - FD[k]) * s) * p;
      }
    }
    PX[np] = x;
    PY[np] = e;
    PX[half + np] = x;
    PY[half + np] = Math.max(PY[np], Math.min(l - 0.6, a));
    np++;
  }
  // boja: na bijelom boja vina, na tamnom svjetlija boja ruba (odsjaj); blijeda vina na bijelom malo jače
  const [r1, g1, b1, a1] = rgbaOf(fill);
  const [r2, g2, b2] = rgbaOf(edge);
  const lr = r2 + (255 - r2) * 0.45;
  const lg = g2 + (255 - g2) * 0.45;
  const lb = b2 + (255 - b2) * 0.45;
  const R = Math.round(lr + (r1 - lr) * light);
  const G = Math.round(lg + (g1 - lg) * light);
  const B = Math.round(lb + (b1 - lb) * light);
  const boost = 1 + light * 2 * Math.max(0, (0.3 * R + 0.59 * G + 0.11 * B) / 255 - 0.45);
  const li = light > 0.5 ? 1 : 0;
  const a0 = Math.max(0.6, a1);
  const pre = `rgba(${R},${G},${B},`;
  const key = pre + ja + ',' + jb;
  let fresh = key !== W.gradKey || !W.grad;
  if (!fresh) for (let j = ja; j <= jb && !fresh; j += 2) fresh = Math.abs(W.gradA[j] - a0 * SOFT[j]) > 0.008;
  if (fresh) {
    const gn = g.createLinearGradient(W.cx[ja], 0, W.cx[jb] + 1e-3, 0);
    for (let j = ja; ; j = Math.min(jb, j + 2)) {
      W.gradA[j] = a0 * SOFT[j];
      gn.addColorStop((j - ja) / Math.max(1, jb - ja), pre + W.gradA[j].toFixed(3) + ')');
      if (j === jb) break;
    }
    W.grad = gn;
    W.gradKey = key;
  }
  const gr = W.grad as CanvasGradient;
  g.save();
  g.fillStyle = gr;
  g.strokeStyle = gr;
  g.lineJoin = 'round';
  // gotovo nevidljiv sloj od grebena do vina
  g.globalAlpha = Math.min(1, A_FILM[li] * boost);
  g.beginPath();
  g.moveTo(PX[0], PY[0]);
  for (let i = 1; i < np; i++) g.lineTo(PX[i], PY[i]);
  // (donji rub je pod vinom – dovoljna je svaka druga točka)
  for (let j = jb; j >= ja; j -= j > ja + 1 ? 2 : 1) g.lineTo(W.cx[j], Math.max(E[j], lq[j] <= W.ref[j] ? lq[j] + 1.2 : W.ref[j]));
  g.closePath();
  g.fill();
  if (rid > 0.01) {
    // greben: deblji pojas iznad lukova (između gornjeg ruba i lukova)
    g.globalAlpha = Math.min(1, A_BAND[li] * boost * rid);
    g.beginPath();
    g.moveTo(PX[0], PY[0]);
    for (let i = 1; i < np; i++) g.lineTo(PX[i], PY[i]);
    for (let i = np - 1; i >= 0; i--) g.lineTo(PX[i], PY[half + i]);
    g.closePath();
    g.fill();
    // gornji rub grebena (mekša crta) i lukovi (tanja, jasnija) – samo po vrhu, ne niz strmu stranu dijela sloja
    for (let pass = 0; pass < 2; pass++) {
      const o = pass ? half : 0;
      const lw = (pass ? 0.9 : 1.6) / scale;
      g.globalAlpha = Math.min(1, (pass ? A_ARCH : A_RIDGE)[li] * boost * rid);
      g.lineWidth = lw;
      g.beginPath();
      // (samo komadi dulji od tri stupca – kratak komadić ruba izgledao bi kao crtica koja lebdi)
      let i0 = -1;
      for (let i = 0; i <= np; i++) {
        const j = Math.min(jb, ja + Math.floor(i / SUB));
        const jn = Math.min(jb, j + 1);
        const ok = i < np && Math.abs(E[jn] - E[j]) <= W.dx * 1.1 && SOFT[j] >= 0.03 && SHOW[j] >= 0.02;
        if (ok) {
          if (i0 < 0) i0 = i;
          continue;
        }
        if (i0 >= 0 && i - i0 >= 3 * SUB) {
          // (crta je tik ispod ruba – ni njen vanjski rub nije iznad vodostaja)
          g.moveTo(PX[i0], PY[o + i0] + lw / 2);
          for (let q = i0 + 1; q < i; q++) g.lineTo(PX[q], PY[o + q] + lw / 2);
        }
        i0 = -1;
      }
      g.stroke();
    }
  }
  // suze: kapljica se skupi u podnožju luka, pa klizi prema vinu; za sobom ostavi tanak trag koji se brzo izgubi
  for (const T of legs) {
    if (!T.on) continue;
    const j = colOf(W, T.root);
    const fade = T.done ? Math.max(0, 1 - (W.t - T.done) / TRAIL) : 1;
    const kk = boost * a0 * SOFT[j] * fade;
    if (kk <= 0.01) continue;
    // (uz rubove posude suza je zbog perspektive uža)
    const pw = 0.55 + 0.45 * T.c;
    const bead = T.age < T.bead;
    const rx = Math.max(1.3 / scale, T.w * 0.75 * pw) * (bead ? 0.35 + (0.65 * T.age) / T.bead : 1);
    const ry = rx * (bead ? 1.05 : 1.3);
    // kapljica visi ispod podnožja luka (nikad iznad njega)
    if (!T.done && T.y < T.fy + ry) T.y = T.fy + ry;
    // (ni kad je čaša nagnuta pa kapljica ide u stranu – nikad iznad grebena na mjestu gdje je)
    if (!T.done) {
      const jc = colOf(W, T.x);
      if (E[jc] < NONE) T.y = Math.max(T.y, Math.max(E[jc], at(E, T.x)) + ry);
    }
    const yb = T.done ? T.y : T.y - ry * 0.45;
    if (yb > T.fy + 0.3) {
      // trag: uska pruga od podnožja do kapljice, prema gore tanja i prozirnija (sloj se cijedi i tanji)
      const thin = T.done ? 0.5 : Math.max(0.7, Math.exp(-(T.age - T.bead) / 4));
      const wt = Math.max(0.35 / scale, rx * 0.26 * thin);
      const wb = T.done ? wt : rx * 0.7;
      const ym = (T.fy + yb) / 2;
      const xm = radAt(W, ym) * T.s + T.off * 0.5;
      const qx = 2 * xm - (T.root + T.x) / 2;
      const lg2 = g.createLinearGradient(0, T.fy, 0, yb);
      lg2.addColorStop(0, pre + (A_LEG[li] * kk * 0.75 * thin).toFixed(3) + ')');
      lg2.addColorStop(1, pre + (A_LEG[li] * kk * (T.done ? 0.5 : 1)).toFixed(3) + ')');
      g.globalAlpha = 1;
      g.fillStyle = lg2;
      g.beginPath();
      g.moveTo(T.root - wt, T.fy);
      g.quadraticCurveTo(qx - (wt + wb) / 2, ym, T.x - wb, yb);
      g.lineTo(T.x + wb, yb);
      g.quadraticCurveTo(qx + (wt + wb) / 2, ym, T.root + wt, T.fy);
      g.closePath();
      g.fill();
    }
    if (T.done) continue;
    // kapljica: okrugla, najdeblja dolje, sa sjajnom točkom
    g.fillStyle = pre + '1)';
    g.globalAlpha = Math.min(1, A_DROP[li] * kk);
    g.beginPath();
    g.ellipse(T.x, T.y, rx, ry, -w.ea, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = Math.min(1, A_DEEP * kk);
    g.beginPath();
    g.ellipse(T.x + w.gx * ry * 0.3, T.y + w.gy * ry * 0.3, rx * 0.78, ry * 0.62, -w.ea, 0, Math.PI * 2);
    g.fill();
    if (rx * scale > 1.2) {
      g.fillStyle = '#FFFFFF';
      g.globalAlpha = Math.min(1, (A_SHINE * kk) / boost);
      g.beginPath();
      g.ellipse(T.x - rx * 0.36, T.y - ry * 0.3, rx * 0.3, ry * 0.24, -w.ea, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
  return 2 * np;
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
