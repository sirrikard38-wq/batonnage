// Vino u čaši za pozadine Traži: čaša je nacrtana na zaslonu, a vino „sjedi” prema stvarnom dolje, kao u pravoj
// čaši – površina je vodoravna. Kad je mobitel nagnut toliko da vino dođe do ruba, malo vina iscuri preko nižeg
// dijela ruba (najviše oko četvrtine), a ostatak ostane uz rub; kad se mobitel uspravi, čaša se polako ponovno
// napuni. Kad je mobitel naopako (180°), iz čaše kapa: točno 15 kapljica u minuti, u nasumičnim trenucima
// (svaka minuta ima svoj raspored), dokle god je mobitel naopako.

export type Pt = [number, number];
export type GlassKind = 'bordeaux' | 'burgundy' | 'bijelo' | 'flute' | 'coupe' | 'desert';

/** Oblik čaše (mjere u jedinicama čaše; ishodište = sredina stope, gore je negativno). */
const SHAPES: Record<GlassKind, { rw: number; mw: number; bh: number; sl: number; fw: number }> = {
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
};

export function glassShape(kind: GlassKind): GlassShape {
  const S = SHAPES[kind];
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
  /** Koliko jako valovi udaraju u rub (0 = nimalo) – pri jakom drmanju prelije se pokoja kap. */
  slosh: number;
  /** Brzo naginjanje ili njihanje mobitela (0 = mirno, 1 = jako): vino tada nakratko teče brže. */
  fast: number;
  /** Dodatno vrijeme sitnih valova skupljeno dok je vino ubrzano (da i oni tada idu brže). */
  tw: number;
};

/** Vino napunjeno do `level` (0–1 visine posude) dok je čaša uspravna. */
export function makeWine(shape: GlassShape, level: number, waves = 32): Wine {
  const c = shape.bowlY - (shape.bowlY - shape.rimY) * level;
  const amount = area(clipHalf(shape.bowl, 0, 1, c));
  return { shape, amount, ang: { a: 0, v: 0 }, wh: new Float32Array(waves), wv: new Float32Array(waves), gx: 0, gy: 1, c, crit: { amount: -1, a: Math.PI }, side: 1, full: amount, spilled: 0, fast: 0, tw: 0, wf: 1, slosh: 0 };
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
export function stepWine(w: Wine, roll: number, dt: number, wave = 0.3, spill = 0, rate = 0, rawRoll = roll) {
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
  w.ang.v += (14 * d - 2.6 * w.ang.v) * hs;
  w.ang.a += w.ang.v * hs;
  // tvrda granica: vino najviše dotakne sam kut ruba – ljuljanje ga nikad ne prebaci preko
  if (Math.abs(w.ang.a) > crit) {
    w.ang.a = Math.sign(w.ang.a) * crit;
    if (w.ang.v * w.ang.a > 0) w.ang.v = 0;
  }
  // promjena kutne brzine gura valove
  const kick = (w.ang.v - before) * wave;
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
  w.gx = Math.sin(w.ang.a);
  w.gy = Math.cos(w.ang.a);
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
const pathOf = (s: GlassShape) => {
  let p = PATHS.get(s);
  if (!p) PATHS.set(s, (p = bowlPath(s)));
  return p;
};

// radno polje za visine valova u jednoj sličici (da se ne stvara novo svaki put)
const RAW = new Float32Array(128);

/**
 * Nacrtaj vino (g je već pomaknut i skaliran na čašu). `fill`/`edge` su boje vina i površine;
 * `waveAmp` koliko su valovi vidljivi.
 */
export function drawWine(g: CanvasRenderingContext2D, w: Wine, fill: string, edge: string, t: number, waveAmp = 1, scale = 1) {
  const s = w.shape;
  // koliko posuda seže uz površinu: površina se crta točno preko posude, pa se vino nigdje ne odreže
  const ex = Math.cos(w.ang.a);
  const ey = -Math.sin(w.ang.a);
  let x0 = Infinity;
  let x1 = -Infinity;
  for (const p of s.bowl) {
    const u = p[0] * ex + p[1] * ey;
    if (u < x0) x0 = u;
    if (u > x1) x1 = u;
  }
  x0 -= 6;
  x1 += 6;
  g.save();
  g.clip(pathOf(s));
  // ishodište na površini, os y prema stvarnom dolje
  g.translate(w.gx * w.c, w.gy * w.c);
  g.rotate(-w.ang.a);
  const n = w.wh.length;
  const X = (i: number) => x0 + (i / (n - 1)) * (x1 - x0);
  // što je vino bliže rubu, to su valovi manji: uz sam rub površina je ravna i dotiče samo kut ruba
  const room = Math.max(0, Math.min(1, (w.crit.a - Math.abs(w.ang.a)) / 0.35));
  const calm = room * room * (3 - 2 * room);
  for (let i = 0; i < n; i++) RAW[i] = (-w.wh[i] * 10 * waveAmp + Math.sin((t + w.tw) * 1.3 + i * 0.5) * 0.8) * calm;
  // Površina se nigdje u otvoru čaše ne smije dići iznad crte ruba – inače bi je rub „odrezao”. Zato se svi
  // valovi zajedno smanje (isti oblik, samo niži) točno toliko da najviša točka ostane ispod ruba; i pri
  // najjačem drmanju vino najviše dotakne rub u jednoj točki.
  const sa = Math.sin(w.ang.a);
  const ca = Math.cos(w.ang.a);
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
  g.beginPath();
  g.moveTo(x0, 4000);
  for (let i = 0; i < n; i++) g.lineTo(X(i), y(i));
  g.lineTo(x1, 4000);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.beginPath();
  for (let i = 0; i < n; i++) {
    if (i) g.lineTo(X(i), y(i));
    else g.moveTo(X(i), y(i));
  }
  g.strokeStyle = edge;
  g.lineWidth = 1.2 / scale;
  g.stroke();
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
  g.beginPath();
  g.moveTo(0, s.bowlY);
  g.lineTo(0, 0);
  g.stroke();
  g.beginPath();
  g.ellipse(0, 0, s.fw, 4.5, 0, 0, Math.PI * 2);
  g.stroke();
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
