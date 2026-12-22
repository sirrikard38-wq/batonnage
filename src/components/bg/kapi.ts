// Pješčani sat od vina na Analizi (dvije čaše na „karti”: gornja je okrenuta, između rubova je prazan razmak): vino
// kreće iz gornje čaše i kroz ~150 s prijeđe u donju – kroz vinske suze. Vino uvijek miruje na dnu svoje čaše;
// zato se, kad se gornja isprazni (i nijedna kap više nije u zraku), cijeli par okrene za 180° (~1,8 s, ease-in-out,
// u sredini okreta malo manji da ne izađe iz okvira), uloge se zamijene i sve kreće ispočetka.
//
// Izravno iz tekućine (stalno): kap naraste na donjoj strani površine vina u gornjoj čaši (visi s vratom do
// površine) i padne; ako udari u stijenku (čaša se prema rubu sužava), nastavi kliziti uz nju do ruba kao suza.
// Suze samo iz svježeg sloja: sloj nastaje kad se vino zanjiše preko starog traga (tiho samo-njihanje ga ne stvara),
// povezan je od stijenke do stijenke, zaglađen, s oblim lukovima. Suze kreću 1 s nakon što se linija oblikuje i
// nastaju ~7 s, svaka sa svojom brzinom (1,3–2,2×): kap raste na luku, pa ljepljivo klizi prema rubu čaše i za sobom
// ostavlja nogu (trag je njezin stvarni put; blijedi od luka prema kapi, to prije što je kap dalje). Lukovi se s
// vremenom šire i malo produbljuju (susjedni se stapaju), greben i sam polako curi prema rubu, a oko mjesta odakle je
// suza otišla daleko sloj se stanji. Kad suze iscure, sloj za ~2,5 s ishlapi i nestane; novi niz suza nastaje tek kad
// je prethodni nestao barem 60 % (do tada njihanje samo osvježi trag), a ostatak starog blijedi dalje svojim tempom.
// Put kapi prati zaobljenje
// čaše (meridijan: ista kap drži isti udio poluširine na svakoj visini, uz malo vijuganja), a stijenka je granica –
// kap nikad ne izlazi iz obrisa čaše, ni gornje ni donje, ni u kutovima.
// Na usni ruba: 60 % kapi visi pa se rastegne u gumenu nit koja pukne (ostatak niti se trzne natrag na rub), a 40 %
// samo kratko visi i kapne. Kap pada ubrzano, u blagom luku prema sredini, unutar otvora donje čaše; udar u vino je
// krug na površini, a ponekad i sitni pljusak (kapljice se odbiju od stijenke).
// Sloj, lukovi i kapi prate vino koje stvarno stoji u čaši (wine.ts: nagib i pokret mobitela, valovi), a vino
// ostaje 3D iz drawWine. Gornja čaša nema svoju mokru stijenku iz wine.ts (suze vodi ovaj modul, prema rubu).
// Pola puta (`rise`, bira se pri otvaranju aplikacije u trazi.ts) sve ide zrcalno: vino kreće iz donje čaše i kapa uvis.
// Tada je cijeli crtež okrenut za 180°, a ovaj modul radi isto kao inače – „gornja” je u njemu uvijek čaša iz koje kapa.
import { GlassShape, resetWall, Wine } from './wine';

/** Čaša na karti: vino i stopa na zaslonu (mjerilo je zajedničko); gornja je okrenuta oko sredine karte. */
export type CardGlass = { wine: Wine; fx: number; fy: number };

export type Hourglass = {
  /** Jedan korak: dt je vrijeme od prošle sličice, t isto vrijeme kao za drawWine (poslije stepWine). */
  step: (dt: number, t: number) => void;
  /** Okret para: postavi transformaciju (oko sredine karte) – pozivatelj ju omota u save/restore. */
  pose: (g: CanvasRenderingContext2D) => void;
  /** Koliko je par trenutno okrenut (rad): 0 dok miruje, do π tijekom okreta. */
  angle: () => number;
  /** Sloj, suze i kapi (poslije crtanja čaša, uz istu transformaciju). */
  draw: (g: CanvasRenderingContext2D) => void;
  /** Koliko je (0–1) vina u gornjoj čaši (za provjere). */
  level: () => number;
};

// trajanje prelijevanja cijele čaše (s), okret (s) i najmanje mjerilo u sredini okreta
const DUR = 150;
const FLIP_S = 1.8;
const FLIP_MIN = 0.58;
// prve suze krenu toliko (s) nakon što se linija sloja oblikuje; najviše suza na stijenci odjednom
const FIRST = 1;
const MAX_LIVE = 9;
// suze nastaju samo toliko (s), a kad iscure, sloj za EVAP (s) ishlapi
const WINDOW = 7;
const EVAP = 2.5;
// novi niz suza smije nastati tek kad je prethodni nestao barem 60 % (vidljivost ≤ 0,4) ili ga nema
const NEW_AT = 0.4;
// greben i sam curi prema rubu (px/s u mjerilu prototipa; što je sloj stariji, to brže)
const CREEP = 2.4;
// vino se „zanjihalo” kad je zbroj brzine nagiba, njihanja i vrtnje veći od ovoga (tiho samo-njihanje daje < 0,15)
const STIR = 0.3;
// stupaca sloja preko cijele širine čaše, zaglađivanje (σ u stupcima, jezgra do 3σ) i najmanja prozirnost traga
const COLS = 96;
const SIG = 20;
const KER = Float32Array.from({ length: 3 * SIG + 1 }, (_, j) => Math.exp(-(j * j) / (2 * SIG * SIG)));
const MIN_A = 0.35;
const NONE = -1e9;
// alkohol 14 % u prototipu (0–1): gustoća, veličina i brzina suza
const K = (14 - 8) / 9;
// poluširina posude u odobrenom prototipu (px): po njoj se duljine suza preslikavaju u mjerilo čaše
const PROTO_R = 96;
const PTS = 480;
// faze kapi: raste na luku, klizi po stijenci, visi na rubu, rasteže se u nit, pada, gotova (samo trag blijedi),
// visi s površine vina (izravno iz tekućine)
const GROW = 0;
const SLIDE = 1;
const RIM = 2;
const STRETCH = 3;
const FALL = 4;
const GONE = 5;
const HANG = 6;
// na koliko se dijelova dijeli trag da blijedi od početka prema kapi (bez gradijenta po sličici)
const FADE_N = 6;

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rr = (a: number, b: number) => a + Math.random() * (b - a);
const eio = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

type Drop = {
  phase: number;
  x0: number;
  x: number;
  y: number;
  r: number;
  rmax: number;
  v: number;
  vx: number;
  spd: number;
  seed: number;
  trailA: number;
  /** izravno iz tekućine (nema luk ni udio u sloju) */
  direct: boolean;
  /** koliko je kap otišla od mjesta gdje je krenula (px) i to mjesto */
  dist: number;
  y0: number;
  /** niz suza kojem pripada: luk se crta samo na stupcima sloja istog niza */
  set: number;
  /** jačina luka na grebenu i kad je suza krenula (s) */
  amp: number;
  t0: number;
  /** na rubu se rasteže u nit (60 %) ili samo kapne (40 %) */
  nit: boolean;
  hang: number;
  L: number;
  Lv: number;
  Lto: number;
  st: number;
  st0: number;
  stub: number;
  stubV: number;
  /** udio poluširine na koji se drži (meridijan; > 1 = još nije određen) i vijuganje */
  s: number;
  wob: number;
  /** put kapi po stijenci (trag) */
  np: number;
  px: Float32Array;
  py: Float32Array;
};

/** Boja iz 'rgba(r,g,b,a)'. */
const rgbaOf = (c: string): [number, number, number, number] => {
  const m: string[] = c.match(/[\d.]+/g) || [];
  return [+m[0] || 0, +m[1] || 0, +m[2] || 0, m[3] === undefined ? 1 : +m[3]];
};

/**
 * Pješčani sat na karti w × h: `low` (uspravna) i `up` (okrenuta oko sredine karte) imaju isti oblik i mjerilo S
 * (px po jedinici čaše); na početku je sve vino u gornjoj. `colour` je boja kapi, `edge` boja ruba vina (iz nje je
 * sloj na stijenci, kao mokra stijenka u wine.ts). `rise`: pozivatelj crta sve okrenuto za 180° (kapa uvis).
 */
export function hourglass(w: number, h: number, S: number, low: CardGlass, up: CardGlass, colour: string, edge: string, rise = false): Hourglass {
  const sh: GlassShape = low.wine.shape;
  const total = low.wine.amount;
  up.wine.amount = total;
  low.wine.amount = 0;
  up.wine.noWall = true;
  low.wine.noWall = false;

  // ——— mjere (px na zaslonu); gornja čaša je okrenuta: rub joj je dolje, dno gore ———
  let xm = 0;
  for (const p of sh.bowl) xm = Math.max(xm, Math.abs(p[0]));
  const XM = xm * S;
  const F = XM / PROTO_R;
  const CX = w - low.fx;
  const CXL = low.fx;
  const RIM_LOW = low.fy + sh.rimY * S;
  const RIM_UP = h - RIM_LOW;
  const GAP = RIM_LOW - RIM_UP;
  const DEPTH = (sh.bowlY - sh.rimY) * S;
  const RWP = sh.rw * S;
  const RYP = Math.max(2, sh.rw * 0.12) * S;
  // mjerilo puta po stijenci: uske i duboke čaše (flauta) imaju malo F, a dug put – da suze ne klize predugo, brzina
  // suza i grebena (i duljine po kojima trag blijedi) ide i po dubini čaše (u prototipu 190 px)
  const V = Math.max(F, DEPTH / 190);
  // gravitacija kapi i raspon vodoravnih brzina rastu s veličinom čaše
  const GR = 700 * clamp(F, 0.4, 1);
  // svojstva suza (px)
  const P = {
    gapMin: lerp(10, 6, K) * F,
    lam: lerp(30, 13, K) * F,
    rmax: Math.max(1.5, lerp(1.9, 3.5, K) * F),
    vmax: lerp(20, 7, K) * V,
    life: lerp(14, 60, K),
    depth: lerp(1.6, 4, K) * F,
    film: lerp(0.55, 1, K),
    every: lerp(0.55, 0.28, K),
  };
  // veličina kapi prema prototipu: rast ide u istom omjeru, da kap naraste u istim sekundama i na maloj čaši
  const DR = P.rmax / lerp(1.9, 3.5, K);
  // polovica širine posude po dubini od ruba (px): tablica po pikselu
  const HWT = new Float32Array(Math.ceil(DEPTH) + 2);
  for (let k = 0; k < HWT.length; k++) {
    const y = Math.min(sh.bowlY - 0.01, sh.rimY + (k + 0.01) / S);
    let r = 0;
    for (let i = 0; i < sh.bowl.length; i++) {
      const a = sh.bowl[i];
      const b = sh.bowl[(i + 1) % sh.bowl.length];
      if (a[1] > y !== b[1] > y) r = Math.max(r, Math.abs(a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])));
    }
    HWT[k] = r * S;
  }
  /** Poluširina posude (px) na dubini d od ruba (prema dnu). */
  const hwD = (d: number) => {
    if (d <= 0) return HWT[0];
    if (d >= DEPTH) return 0;
    const i = Math.floor(d);
    return HWT[i] + (HWT[i + 1] - HWT[i]) * (d - i);
  };
  const hwUp = (y: number) => hwD(RIM_UP - y);
  const hwLow = (y: number) => hwD(y - RIM_LOW);
  const insideUp = (x: number, y: number) => Math.abs(x - CX) < hwUp(y) - 1.5 * F;
  // prednja usna ruba (elipsa ruba, strana prema gledatelju): do nje suza klizi; za gornju čašu je malo iznad ruba
  const lipY = (x: number) => RIM_UP - RYP * Math.sqrt(Math.max(0, 1 - ((x - CX) / RWP) ** 2));
  // obrisi posuda na zaslonu (za rezanje crteža)
  const bowlUp = new Path2D();
  const bowlLow = new Path2D();
  sh.bowl.forEach((q, i) => {
    const m = i ? 'lineTo' : 'moveTo';
    bowlLow[m](low.fx + q[0] * S, low.fy + q[1] * S);
    bowlUp[m](w - (low.fx + q[0] * S), h - (low.fy + q[1] * S));
  });
  bowlUp.closePath();
  bowlLow.closePath();

  // ——— površina vina (kao u drawWine: s valovima, da sloj i kapi točno dodiruju nacrtanu crtu vina) ———
  type Surf = { c: number; ex: number; ey: number; x0: number; x1: number; calm: number; tt: number };
  const mk = (): Surf => ({ c: 0, ex: 1, ey: 0, x0: -1, x1: 1, calm: 1, tt: 0 });
  const SL = mk();
  const SU = mk();
  const readSurf = (gl: CardGlass, s: Surf, t: number) => {
    const wn = gl.wine;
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
  /** y zaslona površine vina čaše gl na zaslonskom x (valovi uključeni). */
  const surfAt = (gl: CardGlass, x: number) => {
    const wn = gl.wine;
    const isUp = gl === up;
    const s = isUp ? SU : SL;
    const lx = (isUp ? w - x - gl.fx : x - gl.fx) / S;
    const gy = Math.max(0.2, wn.gy);
    const n = wn.wh.length;
    let ly = (wn.c - lx * wn.gx) / gy;
    for (let k = 0; k < 2; k++) {
      const f = clamp(((lx * s.ex + ly * s.ey - s.x0) / (s.x1 - s.x0)) * (n - 1), 0, n - 1);
      const i = Math.min(n - 2, Math.floor(f));
      const r0 = rawAt(wn, s, i, n);
      const wave = (r0 + (rawAt(wn, s, i + 1, n) - r0) * (f - i)) * wn.wf;
      ly = (wn.c + wave - lx * wn.gx) / gy;
    }
    return isUp ? h - gl.fy - ly * S : gl.fy + ly * S;
  };

  // ——— sloj na stijenci gornje čaše, po stupcima preko cijele širine ———
  const DX = (2 * XM) / COLS;
  const colX = new Float32Array(COLS);
  const lipC = new Float32Array(COLS);
  for (let i = 0; i < COLS; i++) {
    colX[i] = CX - XM + (i + 0.5) * DX;
    lipC[i] = lipY(colX[i]);
  }
  const surf = new Float32Array(COLS);
  const reach = new Float32Array(COLS).fill(NONE);
  const age = new Float32Array(COLS);
  // stanjenost sloja (0–1): oko mjesta odakle je suza otišla daleko, sloj blijedi (dok ga vino opet ne smoči)
  const thin = new Float32Array(COLS);
  // kojem nizu suza pripada svaki stupac sloja i koje je stupce vino upravo smočilo
  const colSet = new Int32Array(COLS);
  const wet = new Uint8Array(COLS);
  const rS = new Float32Array(COLS).fill(NONE);
  const aS = new Float32Array(COLS);
  const fT = new Float32Array(COLS);
  const fA = new Float32Array(COLS);
  const bump = new Float32Array(COLS);
  const rdg = new Float32Array(COLS);
  const ral = new Float32Array(COLS);
  const colOf = (x: number) => clamp(Math.floor((x - colX[0]) / DX + 0.5), 0, COLS - 1);
  const colAt = (a: Float32Array, x: number) => {
    const f = clamp((x - colX[0]) / DX, 0, COLS - 1.001);
    const j = Math.floor(f);
    return a[j] + (a[j + 1] - a[j]) * (f - j);
  };
  /** Greben (vrh luka, najdalje prema rubu) na x: zaglađen rub sloja plus lukovi; nikad preko usne ruba. */
  const ridgeAt = (x: number) => {
    const r = colAt(rS, x);
    if (r < -1e8) return NONE;
    return Math.min(lipY(x) - 2 * F, r + P.depth * Math.min(1.35, colAt(bump, x)) + Math.sin(x * 0.11) * 0.3 * F);
  };
  const gapAt = (x: number) => {
    const j = colOf(x);
    return rS[j] < -1e8 ? 0 : rS[j] - surf[j];
  };
  const smooth = (): boolean => {
    let first = -1;
    let last = -1;
    for (let i = 0; i < COLS; i++)
      if (reach[i] > -1e8) {
        if (first < 0) first = i;
        last = i;
      }
    if (first < 0) {
      rS.fill(NONE);
      aS.fill(0);
      return false;
    }
    // rupe i krajevi do stijenki popune se susjedima, prozirnost ima donju granicu
    let prev = -1;
    for (let i = first; i <= last; i++) {
      if (reach[i] < -1e8) continue;
      fT[i] = reach[i];
      fA[i] = Math.max(MIN_A, 1 - age[i] / P.life) * (colSet[i] === curSet ? film : oldFilm) * (1 - 0.92 * thin[i]);
      for (let k = prev + 1; k < i && prev >= 0; k++) {
        const u = (k - prev) / (i - prev);
        fT[k] = lerp(fT[prev], fT[i], u);
        fA[k] = lerp(fA[prev], fA[i], u);
      }
      prev = i;
    }
    for (let k = 0; k < first; k++) {
      fT[k] = fT[first];
      fA[k] = fA[first];
    }
    for (let k = last + 1; k < COLS; k++) {
      fT[k] = fT[last];
      fA[k] = fA[last];
    }
    for (let i = 0; i < COLS; i++) {
      let sw = 0;
      let sy = 0;
      let sa = 0;
      const a = Math.max(0, i - 3 * SIG);
      const b = Math.min(COLS - 1, i + 3 * SIG);
      for (let k = a; k <= b; k++) {
        const q = KER[k > i ? k - i : i - k];
        sw += q;
        sy += q * fT[k];
        sa += q * fA[k];
      }
      rS[i] = sy / sw;
      aS[i] = sa / sw;
    }
    return true;
  };

  // ——— stanje ———
  // udio vina u gornjoj čaši; clk je sat modula, turn okret (0–1) dok traje
  let f = 1;
  let clk = 0;
  let turning = false;
  let turn = 0;
  let spawnT = FIRST;
  let directT = 0.6;
  // kad se vino zadnji put zanjihalo preko starog traga i koliko je sloj „živ” (1 = svjež, 0 = nema ga)
  let lastWet = NONE;
  let film = 0;
  // tekući niz suza i vidljivost prethodnog (nestaje dalje svojim tempom)
  let curSet = 0;
  let oldFilm = 0;
  // koliko se vino gornje čaše sada giba
  let stir = 0;
  let tick = 0;
  let lastF = 1;
  let flips = 0;
  let drops: Drop[] = [];
  const pool: Drop[] = [];
  const rpx = new Float32Array(16);
  const rpa = new Float32Array(16);
  const rpk = new Float32Array(16);
  let nr = 0;
  const spx = new Float32Array(32);
  const spy = new Float32Array(32);
  const svx = new Float32Array(32);
  const svy = new Float32Array(32);
  const spr = new Float32Array(32);
  let ns = 0;
  // blagi nagib površine (px po px): kapi na stijenci i u padu malo skreću prema strani na kojoj vino leži niže
  let slope = 0;

  const newDrop = (x: number, direct: boolean): Drop => {
    const d =
      pool.pop() ||
      ({ phase: 0, direct: false, dist: 0, y0: 0, amp: 0, t0: -1, set: 0, x0: 0, x: 0, y: 0, r: 0, rmax: 0, v: 0, vx: 0, spd: 1, seed: 0, trailA: 0, nit: false, hang: 0, L: 0, Lv: 0, Lto: 0, st: 0, st0: 0, stub: 0, stubV: 0, s: 2, wob: 0, np: 0, px: new Float32Array(PTS), py: new Float32Array(PTS) } as Drop);
    d.phase = direct ? HANG : GROW;
    d.direct = direct;
    d.dist = 0;
    d.y0 = 0;
    d.amp = 0;
    d.t0 = -1;
    d.set = curSet;
    d.x0 = x;
    d.x = x;
    d.y = 0;
    d.r = (direct ? 0.4 : 0.3) * DR;
    d.rmax = P.rmax * (direct ? rr(0.8, 1.4) : rr(0.75, 1.25));
    d.v = 0;
    d.vx = 0;
    // svaka suza ima svoju brzinu (1,3–2,2×)
    d.spd = Math.round(13 + Math.random() * 9) / 10;
    d.seed = Math.random() * 99;
    d.trailA = 0;
    d.nit = Math.random() < 0.6;
    d.hang = 0;
    d.L = 0;
    d.Lv = 0;
    d.Lto = 0;
    d.st = 0;
    d.st0 = 1;
    d.stub = 0;
    d.stubV = 0;
    d.s = 2;
    d.wob = 0;
    d.np = 0;
    return d;
  };

  const settle = () => {
    // količina se mijenja u sitnim skokovima (0,2 % vina, ne vidi se): svaka promjena u stepWine iznova traži kut do ruba
    if (Math.abs(f - lastF) < 0.002 && f > 0.002 && f < 0.998) return;
    lastF = f;
    up.wine.amount = total * f;
    low.wine.amount = total * (1 - f);
  };

  const startTurn = () => {
    turning = true;
    turn = 0;
    nr = 0;
    ns = 0;
  };
  const endTurn = () => {
    turning = false;
    turn = 0;
    flips++;
    // uloge se zamijene: puna čaša (donja) postaje gornja, prazna (gornja) postaje donja; sve ispočetka
    const wn = low.wine;
    low.wine = up.wine;
    up.wine = wn;
    up.wine.noWall = true;
    low.wine.noWall = false;
    resetWall(low.wine);
    f = 1;
    lastF = -1;
    settle();
    reach.fill(NONE);
    age.fill(0);
    thin.fill(0);
    rS.fill(NONE);
    aS.fill(0);
    bump.fill(0);
    for (const d of drops) pool.push(d);
    drops = [];
    nr = 0;
    ns = 0;
    spawnT = FIRST;
    directT = 0.6;
    lastWet = NONE;
    film = 0;
    oldFilm = 0;
  };

  /**
   * Smočena stijenka: vino je dodirnulo stijenku do reach (prema rubu); greben s vremenom sve brže curi prema rubu.
   * Ako se vino pritom zanjiše preko starog traga, nastaje novi sloj (i s njim suze).
   */
  const updateLayer = (dt: number) => {
    let fresh = 0;
    for (let i = 0; i < COLS; i++) {
      const x = colX[i];
      const cy = surf[i];
      wet[i] = 0;
      if (!insideUp(x, cy)) continue;
      if (reach[i] < -1e8 || cy > reach[i] + 0.15 * F) {
        fresh++;
        wet[i] = 1;
        reach[i] = cy;
        age[i] = 0;
        thin[i] = 0;
      } else {
        age[i] += dt;
        reach[i] = Math.max(cy + 0.5 * F, Math.min(lipC[i] - 3 * F, reach[i] + CREEP * V * (1 + age[i] / 10) * dt));
      }
    }
    if (stir > STIR && fresh > 8) {
      // isto njihanje još traje (sloj se tek oblikuje): linija suza čeka da se vino smiri
      if (film > 0 && clk - lastWet < 0.6) lastWet = clk;
      // novi niz suza: kad prethodnog nema ili je nestao barem 60 %; inače njihanje samo osvježi trag
      else if (film <= NEW_AT) {
        oldFilm = film;
        curSet++;
        film = 1;
        lastWet = clk;
      }
    }
    for (let i = 0; i < COLS; i++) if (wet[i]) colSet[i] = curSet;
    oldFilm = Math.max(0, oldFilm - dt / EVAP);
    // kad suze iscure (prozor prošao i nijedna više ne klizi), sloj brzo ishlapi i nestane
    if (clk - lastWet > FIRST + WINDOW && !live()) {
      film = Math.max(0, film - dt / EVAP);
      if (film <= 0 && oldFilm <= 0) {
        reach.fill(NONE);
        thin.fill(0);
        for (const d of drops) d.amp = 0;
      }
    }
  };
  /**
   * Lukovi grebena (Gaussove izbočine): luk svake suze s vremenom je širi (do 1,9×) i malo dublji (do 1,35×), pa se
   * susjedni stapaju; uz to se oko mjesta odakle je suza otišla daleko sloj stanji.
   */
  const bumps = () => {
    bump.fill(0);
    const sg = P.lam * 0.32;
    const sgT = P.lam * 0.5;
    for (const d of drops) {
      if (d.direct) continue;
      if (d.amp > 0.005) {
        const st = d.t0 < 0 ? 0 : Math.min(1, (clk - d.t0) / 7);
        const wd = sg * (1 + 0.9 * st);
        const am = d.amp * (1 + 0.35 * st);
        const b = colOf(d.x0 + 3 * wd);
        for (let j = colOf(d.x0 - 3 * wd); j <= b; j++) {
          if (colSet[j] !== d.set) continue;
          const q = (colX[j] - d.x0) / wd;
          bump[j] += am * Math.exp(-q * q);
        }
      }
      if (d.dist > 0) {
        const gone = 1 - Math.exp(-d.dist / (70 * V));
        const b = colOf(d.x0 + 3 * sgT);
        for (let j = colOf(d.x0 - 3 * sgT); j <= b; j++) {
          const q = (colX[j] - d.x0) / sgT;
          const v = gone * Math.exp(-q * q);
          if (v > thin[j]) thin[j] = v;
        }
      }
    }
  };
  /** Koliko suza se skuplja ili klizi. */
  const live = () => {
    let n = 0;
    for (const d of drops) if (!d.direct && (d.phase === GROW || d.phase === SLIDE)) n++;
    return n;
  };
  /** Kap koja visi s površine: na nasumičnom mjestu, ali unutar stijenke. */
  const spawnDirect = () => {
    const room = hwUp(surf[COLS >> 1]) - 8 * F;
    for (let n = 0; n < 4 && room > 0; n++) {
      const x = CX + (Math.random() * 2 - 1) * room;
      const sy = surfAt(up, x);
      if (!insideUp(x, sy) || sy > lipY(x) - 8 * F) continue;
      const d = newDrop(x, true);
      d.y = sy;
      drops.push(d);
      return;
    }
  };
  const addPoint = (d: Drop) => {
    d.px[d.np] = d.x;
    d.py[d.np] = d.y;
    d.np++;
  };

  const ripple = (x: number, k: number) => {
    if (nr >= rpx.length) return;
    rpx[nr] = x;
    rpa[nr] = 0;
    rpk[nr] = k;
    nr++;
  };

  const stepDrop = (d: Drop, dt: number, rdt: number) => {
    // trag blijedi to brže što je kap otišla dalje; luk na grebenu se nakon odlaska suze vrlo sporo izravnava
    if (d.phase !== SLIDE && d.phase !== GROW) {
      d.trailA = Math.max(0, d.trailA - rdt * (0.35 + d.dist / (150 * V)));
      d.amp *= Math.exp(-rdt / 12);
    }
    if (d.stub > 0.01 || Math.abs(d.stubV) > 0.01) {
      d.stubV += (-40 * d.stub - 6 * d.stubV) * rdt;
      d.stub = Math.max(0, d.stub + d.stubV * rdt);
    }
    if (d.phase === HANG) {
      // kap visi s donje strane površine vina i raste dok ne postane preteška, pa padne
      d.r += dt * 0.55 * DR * (0.6 + Math.random() * 0.8);
      const sy = surfAt(up, d.x);
      d.y = sy + d.r * 0.9;
      const lim = Math.max(0, hwUp(d.y) - d.r - 1.5 * F);
      d.x = clamp(d.x, CX - lim, CX + lim);
      if (d.r >= d.rmax || d.y >= lipY(d.x)) {
        d.phase = FALL;
        d.y = Math.min(d.y, lipY(d.x));
        d.v = 0;
        d.vx = rr(-4, 4) * F;
      }
      return;
    }
    if (d.phase === GROW) {
      // kap se skuplja na dnu luka dok ne postane preteška
      d.r += dt * lerp(0.4, 0.65, K) * DR * (0.6 + Math.random() * 0.8);
      const rg = ridgeAt(d.x0);
      if (rg > -1e8) d.y = rg + d.r * 0.8;
      const lim = Math.max(0, hwUp(d.y) - d.r - 1.5 * F);
      d.x = clamp(d.x0, CX - lim, CX + lim);
      d.amp = Math.min(1, d.r / d.rmax);
      if (d.r >= d.rmax) {
        d.phase = SLIDE;
        d.v = 0;
        d.y0 = d.y;
        d.t0 = clk;
      }
      return;
    }
    if (d.phase === SLIDE) {
      // ljepljivo klizi prema rubu (zastane, krene), malo vijuga; za sobom ostavlja nogu
      const stick = 0.35 + 0.65 * Math.max(0, Math.sin(clk * 1.3 + d.seed) * 0.5 + 0.5 + 0.25 * Math.sin(clk * 3.1 + d.seed * 2));
      d.dist = Math.max(0, d.y - d.y0);
      if (!d.direct) d.amp = 1;
      d.v += (P.vmax * (d.r / P.rmax) * stick - d.v) * Math.min(1, dt * 1.5);
      d.y += d.v * dt;
      // put prati zaobljenje čaše: kap drži isti udio širine na svakoj visini (u sredini gotovo ravno, u kutovima
      // izrazito uz krivulju stijenke prema rubu), uz malo vlastitog vijuganja i nagiba
      if (d.s > 1) d.s = clamp((d.x0 - CX) / Math.max(1, hwUp(d.y)), -0.97, 0.97);
      d.wob += (Math.sin(clk * 0.9 + d.seed) * 1.5 * F + slope * d.v * 0.5) * dt;
      d.x = CX + d.s * hwUp(d.y) + d.wob;
      d.r = Math.max(0.9 * F, d.r - d.v * dt * 0.004);
      if (d.np < PTS && (d.np === 0 || Math.abs(d.py[d.np - 1] - d.y) > 1.2 * F)) addPoint(d);
      // stijenka je granica: uz rub čaše kap klizi po samoj stijenci (čaša se prema rubu sužava), nikad kroz staklo
      const lim = Math.max(0, hwUp(d.y) - d.r - 1.5 * F);
      d.x = clamp(d.x, CX - lim, CX + lim);
      d.wob = d.x - CX - d.s * hwUp(d.y);
      d.trailA = Math.min(1, d.trailA + dt * 2);
      const ly = lipY(d.x);
      if (d.y >= ly) {
        d.y = ly;
        d.phase = RIM;
        d.hang = d.nit ? 0.8 + Math.random() * 0.9 : 0.15 + Math.random() * 0.45;
        d.Lto = GAP * (0.4 + Math.random() * 0.25);
        d.L = 0;
        d.Lv = 0;
      }
      return;
    }
    if (d.phase === RIM) {
      // visi na usni ruba i malo naraste
      d.hang -= dt;
      d.r = Math.min(d.rmax * 1.25, d.r + dt * 0.25 * F);
      if (d.hang <= 0) {
        if (!d.nit) {
          // kap (40 %): kratko visi i kapne, u blagom luku prema sredini
          d.phase = FALL;
          d.v = 0;
          d.vx = -d.s * rr(14, 28) * F + rr(-5, 5) * F;
        } else {
          d.phase = STRETCH;
          d.st = 1.5 + Math.random() * 2;
          d.st0 = d.st;
        }
      }
      return;
    }
    if (d.phase === STRETCH) {
      // gumena nit (60 %): kap se lijeno spušta, vrat se stanji, malo se zanjiše; pukne, ostatak se trzne natrag na rub
      d.st -= dt;
      const want = d.Lto * (1 - Math.pow(Math.max(0, d.st) / d.st0, 1.6));
      d.Lv += (5 * (want - d.L) - 1.3 * d.Lv) * dt;
      d.L += d.Lv * dt;
      if (d.st <= 0) {
        d.phase = FALL;
        d.v = Math.max(0, d.Lv);
        d.y = lipY(d.x) + d.L;
        d.stub = d.L * 0.35;
        d.stubV = 0;
        d.L = 0;
        d.vx = -d.s * rr(8, 18) * F + rr(-4, 4) * F;
      }
      return;
    }
    if (d.phase === FALL) {
      // pada ubrzano, u blagom luku prema sredini; unutar otvora donje čaše
      d.v += GR * rdt;
      d.v *= 1 - 0.6 * rdt;
      d.y += d.v * rdt;
      d.x += (d.vx + slope * 6 * F) * rdt;
      d.vx *= 1 - 0.8 * rdt;
      // u gornjoj čaši: kap iz tekućine koja udari u stijenku (čaša se prema rubu sužava) nastavi uz stijenku
      if (d.direct && d.y < lipY(d.x)) {
        const hw = hwUp(d.y);
        const in0 = Math.max(0, hw - d.r - 1.5 * F);
        if (Math.abs(d.x - CX) > in0) {
          d.x = clamp(d.x, CX - in0, CX + in0);
          d.phase = SLIDE;
          d.s = clamp((d.x - CX) / Math.max(1, hw), -0.97, 0.97);
          d.wob = d.x - CX - d.s * hw;
          d.v *= 0.3;
          d.x0 = d.x;
          d.y0 = d.y;
          d.np = 0;
          addPoint(d);
          d.trailA = 0.4;
        }
        return;
      }
      const lim = Math.max(0, (d.y < RIM_LOW ? hwD(0) : Math.min(hwD(0), hwLow(d.y))) - d.r - 1.5 * F);
      d.x = clamp(d.x, CXL - lim, CXL + lim);
      const sy = surfAt(low, d.x);
      if (d.y >= sy) {
        // udar u vino: krug na površini, ponekad i sitni pljusak (kapljice se odbiju od stijenke)
        ripple(d.x, d.r / (3 * F));
        if (Math.random() < 0.25) {
          for (let n = 2 + Math.floor(Math.random() * 2); n > 0 && ns < spx.length; n--) {
            spx[ns] = d.x;
            spy[ns] = sy - 1;
            svx[ns] = rr(-30, 30) * F;
            svy[ns] = (-60 - Math.random() * 50) * F;
            spr[ns] = (0.6 + Math.random() * 0.5) * Math.max(0.8, F);
            ns++;
          }
        }
        d.phase = GONE;
      }
    }
  };

  const sub = (dt: number) => {
    clk += dt;
    if (turning) {
      turn = Math.min(1, turn + dt / FLIP_S);
      for (const d of drops) d.trailA = Math.max(0, d.trailA - dt * 0.35);
      if (turn >= 1) endTurn();
      return;
    }
    const flowing = f > 0.004;
    if (flowing) f = Math.max(0, f - dt / DUR);
    updateLayer(dt);
    // izravno iz tekućine: stalno; dok ima suza (sloj živ), upola rjeđe
    directT -= dt;
    if (flowing && directT <= 0) {
      directT = (film > 0 ? 2 : 1) * rr(0.55, 1.25);
      spawnDirect();
    }
    // suze: samo iz svježeg sloja, 1 s nakon što se linija oblikuje (kad se vino smiri), dok traje prozor
    spawnT -= dt;
    const since = clk - lastWet;
    if (flowing && film > 0 && since > FIRST && since < FIRST + WINDOW && spawnT <= 0 && live() < MAX_LIVE) {
      spawnT = P.every * (0.5 + Math.random());
      const room = hwUp(surf[COLS >> 1]) - 10 * F;
      for (let n = 0; n < 6 && room > 0; n++) {
        const x = CX + (Math.random() * 2 - 1) * room;
        if (gapAt(x) > P.gapMin) {
          let free = true;
          for (const d of drops) if (!d.direct && (d.phase === GROW || d.phase === SLIDE) && Math.abs(d.x0 - x) < P.lam * 0.7) free = false;
          if (free) {
            drops.push(newDrop(x, false));
            break;
          }
        }
      }
    }
    let air = false;
    let j = 0;
    for (let i = 0, n = drops.length; i < n; i++) {
      const d = drops[i];
      stepDrop(d, dt * d.spd, dt);
      if (d.phase !== GONE) air = true;
      if (d.phase !== GONE || d.trailA > 0.02 || d.stub > 0.3 || d.amp > 0.01) drops[j++] = d;
      else pool.push(d);
    }
    drops.length = j;
    j = 0;
    for (let i = 0; i < nr; i++) {
      rpa[i] += dt;
      if (rpa[i] < 0.8) {
        rpx[j] = rpx[i];
        rpa[j] = rpa[i];
        rpk[j] = rpk[i];
        j++;
      }
    }
    nr = j;
    j = 0;
    for (let i = 0; i < ns; i++) {
      svy[i] += GR * dt;
      spx[i] += svx[i] * dt;
      spy[i] += svy[i] * dt;
      const lim = hwLow(spy[i]) - spr[i] - 1;
      if (Math.abs(spx[i] - CXL) > lim) {
        spx[i] = CXL + Math.sign(spx[i] - CXL) * Math.max(0, lim);
        svx[i] = -svx[i] * 0.3;
      }
      if (spy[i] < surfAt(low, spx[i])) {
        spx[j] = spx[i];
        spy[j] = spy[i];
        svx[j] = svx[i];
        svy[j] = svy[i];
        spr[j] = spr[i];
        j++;
      }
    }
    ns = j;
    // gornja čaša prazna i nijedna kap u zraku: cijeli par se okrene
    if (!flowing && !air) startTurn();
    settle();
  };

  // samo u testnoj verziji: ubrzani sat i stanje za provjere
  const STRESS = process.env.EXPO_PUBLIC_STRESS === '1' && typeof window !== 'undefined';
  const win = (STRESS ? window : {}) as unknown as Record<string, unknown>;
  const ms = { step: 0, draw: 0, n: 0 };
  if (STRESS) {
    const PH = ['raste', 'klizi', 'rub', 'nit', 'pada', 'trag', 'visi'];
    win.__kapi = () => ({
      gore: f,
      uvis: rise,
      okret: turning ? turn : 0,
      okreta: flips,
      geo: { V, w, h, S, cx: CX, rubGore: RIM_UP, rubDolje: RIM_LOW, razmak: GAP, F, kind: sh.kind, dubina: DEPTH, bowl: sh.bowl, rimY: sh.rimY, fx: low.fx, fy: low.fy },
      sloj: { zivost: film, stari: oldFilm, niz: curSet, od: clk - lastWet, gibanje: stir, sat: clk },
      stupci: { x: Array.from(colX), povrsina: Array.from(surf), greben: Array.from(rS), rdg: Array.from(rdg), alfa: Array.from(ral), stanjeno: Array.from(thin), luk: Array.from(bump) },
      kapi: drops.map((d) => ({ faza: PH[d.phase], x: d.x, y: d.y, r: d.r, s: d.s, spd: d.spd, nit: d.nit, trag: d.trailA, hw: d.phase <= SLIDE || d.phase === HANG || (d.phase === FALL && d.y < RIM_UP) ? hwUp(d.y) : d.phase === FALL ? hwLow(d.y) : 0, put: d.np, izravna: d.direct, dist: d.dist, amp: d.amp })),
      ms,
    });
  }
  // boje: kapi su u boji vina (iz stila), sloj i trag na stijenci u svjetlijoj boji ruba vina (odsjaj, kao mokra stijenka u wine.ts)
  const cd = rgbaOf(colour);
  const ce = rgbaOf(edge);
  const dropCol = `rgb(${cd[0]},${cd[1]},${cd[2]})`;
  const layerCol = `rgb(${Math.round(ce[0] + (255 - ce[0]) * 0.45)},${Math.round(ce[1] + (255 - ce[1]) * 0.45)},${Math.round(ce[2] + (255 - ce[2]) * 0.45)})`;

  // ——— crtanje ———
  const LIT = rise ? -1 : 1;
  function drawAll(g: CanvasRenderingContext2D) {
    g.save();
    g.lineJoin = 'round';
    g.lineCap = 'round';
    // gornja čaša: povezan sloj od stijenke do stijenke, greben s lukovima, noge i kapi na stijenci
    g.save();
    g.clip(bowlUp);
    drawLayer(g);
    drawWall(g);
    g.restore();
    // donja čaša: krugovi gdje kapi padaju i pljusak
    g.save();
    g.clip(bowlLow);
    drawSplash(g);
    g.restore();
    // na rubu i u razmaku: kap koja visi, gumena nit, ostatak niti koji se povlači, kap u padu
    drawAir(g);
    g.restore();
  }

  function drawLayer(g: CanvasRenderingContext2D) {
    if (rS[0] < -1e8 || (film <= 0 && oldFilm <= 0)) return;
    let am = 0;
    let y0 = Infinity;
    for (let i = 0; i < COLS; i++) {
      const cy = surf[i];
      const ry = Math.max(Math.min(lipC[i] - 2 * F, rS[i] + P.depth * Math.min(1.35, bump[i]) + Math.sin(colX[i] * 0.11) * 0.3 * F), cy + 0.3 * F);
      rdg[i] = ry;
      ral[i] = aS[i] * P.film * Math.min(1, (ry - cy) / (6 * F));
      am += ral[i];
      if (cy < y0) y0 = cy;
    }
    am /= COLS;
    g.fillStyle = layerCol;
    g.globalAlpha = Math.min(1, 0.1 * am);
    g.beginPath();
    for (let i = 0; i < COLS; i++) (i ? g.lineTo : g.moveTo).call(g, colX[i], rdg[i]);
    for (let i = COLS - 1; i >= 0; i--) g.lineTo(colX[i], surf[i]);
    g.closePath();
    g.fill();
    // crta grebena u komadićima, svaki sa svojom prozirnošću (blijedi glatko gdje se sloj spaja s vinom)
    g.strokeStyle = layerCol;
    g.lineWidth = 1.4;
    // (ravni krajevi: s okruglima bi se na spojevima komadića vidjele točkice)
    g.lineCap = 'butt';
    for (let i = 0; i < COLS - 1; i += 3) {
      const e = Math.min(COLS - 1, i + 3);
      const qa = (ral[i] + ral[e]) / 2;
      if (qa < 0.01) continue;
      g.globalAlpha = Math.min(1, 0.55 * qa);
      g.beginPath();
      g.moveTo(colX[i], rdg[i]);
      for (let k = i + 1; k <= e; k++) g.lineTo(colX[k], rdg[k]);
      g.stroke();
    }
    g.lineCap = 'round';
    g.globalAlpha = 1;
  }

  function drawBall(g: CanvasRenderingContext2D, x: number, y: number, r: number, st: number, a: number) {
    g.globalAlpha = 0.85 * a;
    g.fillStyle = dropCol;
    g.beginPath();
    g.ellipse(x, y, r * (1 - st * 0.25), r * (1 + st), 0, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 0.5 * a;
    g.strokeStyle = layerCol;
    g.lineWidth = 0.6;
    g.stroke();
    if (r > 1) {
      g.globalAlpha = 0.55 * a;
      g.fillStyle = '#FFFFFF';
      g.beginPath();
      // (odsjaj je na zaslonu uvijek gore lijevo)
      g.arc(x - LIT * r * 0.35, y - LIT * r * 0.4, Math.max(0.35, r * 0.3), 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  /**
   * Noga (trag): od luka (kod izravne kapi od mjesta udara u stijenku) do kapi ili ruba; blijedi od početka prema
   * kapi – to prije što je kap dalje.
   */
  function drawTrail(g: CanvasRenderingContext2D, d: Drop) {
    const top = d.direct ? d.py[0] : ridgeAt(d.x0);
    const last = d.np - 1;
    const sliding = d.phase === SLIDE;
    const end = sliding ? d.y : lipY(d.px[last]);
    if (!(top > -1e8 && end > top)) return;
    const k0 = Math.exp(-d.dist / (80 * V));
    g.strokeStyle = layerCol;
    g.lineWidth = Math.max(0.8, d.rmax * 0.7);
    g.lineCap = 'butt';
    let x = d.direct ? d.px[0] : d.x0;
    let y = top;
    let i = 0;
    for (let n = 0; n < FADE_N; n++) {
      const to = top + ((end - top) * (n + 1)) / FADE_N;
      g.beginPath();
      g.moveTo(x, y);
      for (; i < d.np && d.py[i] < to; i++)
        if (d.py[i] > y) {
          x = d.px[i];
          y = d.py[i];
          g.lineTo(x, y);
        }
      // kraj dijela: točka puta na visini „to” (između susjednih točaka)
      const nx = i < d.np ? d.px[i] : sliding ? d.x : d.px[last];
      const ny = i < d.np ? d.py[i] : end;
      x += (nx - x) * clamp((to - y) / Math.max(0.001, ny - y), 0, 1);
      y = to;
      g.lineTo(x, y);
      g.globalAlpha = 0.34 * d.trailA * lerp(k0, 1, (n + 0.5) / FADE_N);
      g.stroke();
    }
    g.lineCap = 'round';
    g.globalAlpha = 1;
  }

  /** Kap koja visi s površine vina: vrat od površine do kapi. */
  function drawHang(g: CanvasRenderingContext2D, d: Drop) {
    const sy = surfAt(up, d.x) - 0.5 * F;
    const r = d.r;
    g.globalAlpha = 0.85;
    g.fillStyle = dropCol;
    g.beginPath();
    g.moveTo(d.x - r * 1.1, sy);
    g.quadraticCurveTo(d.x - r * 0.45, sy + r * 0.4, d.x - r * 0.7, d.y - r * 0.2);
    g.lineTo(d.x + r * 0.7, d.y - r * 0.2);
    g.quadraticCurveTo(d.x + r * 0.45, sy + r * 0.4, d.x + r * 1.1, sy);
    g.closePath();
    g.fill();
    g.globalAlpha = 1;
    drawBall(g, d.x, d.y, r, 0.1 + 0.2 * (r / d.rmax), 1);
  }

  function drawWall(g: CanvasRenderingContext2D) {
    for (const d of drops) {
      if (d.trailA > 0.02 && d.phase !== GROW && d.np > 1) drawTrail(g, d);
      if (d.phase === GROW || d.phase === SLIDE) drawBall(g, d.x, d.y, d.r, d.phase === SLIDE ? Math.min(0.5, d.v / (P.vmax * 2)) : 0, 1);
      else if (d.phase === HANG) drawHang(g, d);
    }
  }

  function drawSplash(g: CanvasRenderingContext2D) {
    g.strokeStyle = '#FFFFFF';
    g.lineWidth = 0.8;
    for (let i = 0; i < nr; i++) {
      const k = rpa[i] / 0.8;
      g.globalAlpha = 0.28 * (1 - k);
      g.beginPath();
      g.ellipse(rpx[i], surfAt(low, rpx[i]) - 1.5 * F, (2 + k * (8 + 6 * rpk[i])) * F, (1 + k * 2.4) * F, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.globalAlpha = 0.85;
    g.fillStyle = dropCol;
    for (let i = 0; i < ns; i++) {
      g.beginPath();
      g.arc(spx[i], spy[i], spr[i], 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  function drawAir(g: CanvasRenderingContext2D) {
    for (const d of drops) {
      const ly = lipY(d.x);
      if (d.phase === RIM) drawBall(g, d.x, ly + d.r * 0.7, d.r, 0.15, 1);
      if (d.phase === STRETCH) {
        const by = ly + d.L + d.r * 0.7;
        const k = d.L / Math.max(1, d.Lto);
        g.globalAlpha = 0.8;
        g.fillStyle = dropCol;
        g.beginPath();
        g.moveTo(d.x - d.r * 0.55, ly);
        g.quadraticCurveTo(d.x - d.r * (0.5 - 0.42 * k), (ly + by) / 2, d.x - d.r * 0.5, by - d.r * 0.4);
        g.lineTo(d.x + d.r * 0.5, by - d.r * 0.4);
        g.quadraticCurveTo(d.x + d.r * (0.5 - 0.42 * k), (ly + by) / 2, d.x + d.r * 0.55, ly);
        g.closePath();
        g.fill();
        g.globalAlpha = 1;
        drawBall(g, d.x, by, d.r, 0.2 + 0.25 * k, 1);
      }
      if (d.stub > 0.3) {
        g.globalAlpha = 0.8;
        g.fillStyle = dropCol;
        g.beginPath();
        g.moveTo(d.x - d.r * 0.4, ly);
        g.quadraticCurveTo(d.x, ly + d.stub * 1.2, d.x + d.r * 0.4, ly);
        g.fill();
        g.globalAlpha = 1;
      }
      if (d.phase === FALL) drawBall(g, d.x, d.y, Math.max(0.8, d.r * 0.85), Math.min(0.8, d.v / (500 * F)), 1);
    }
  }

  return {
    step(dt, t) {
      const speed = STRESS ? Number(win.__kapiBrzina) || 1 : 1;
      const t0 = STRESS ? performance.now() : 0;
      readSurf(low, SL, t);
      readSurf(up, SU, t);
      const wu = up.wine;
      stir = Math.abs(wu.ang.v) + Math.abs(wu.sw.vx) + wu.spin;
      for (let i = 0; i < COLS; i++) surf[i] = surfAt(up, colX[i]);
      const mid = COLS >> 1;
      slope = clamp((surf[Math.min(COLS - 1, mid + 10)] - surf[Math.max(0, mid - 10)]) / (20 * DX), -0.6, 0.6);
      if ((tick++ & 1) === 0 || speed > 1) {
        smooth();
        bumps();
      }
      // (u više kraćih koraka: kapi ostaju glatke i kad je sličica duga ili je sat ubrzan)
      for (let left = dt * speed; left > 1e-6; ) {
        const st = Math.min(left, 0.034);
        left -= st;
        sub(st);
      }
      if (STRESS) {
        ms.step += performance.now() - t0;
        ms.n++;
      }
    },
    angle: () => (turning ? Math.PI * eio(turn) : 0),
    pose(g) {
      if (!turning) return;
      const e = eio(turn);
      const th = Math.PI * e;
      // u sredini okreta par se smanji (da ne izađe iz okvira), ali nikad više nego što treba
      const sn = Math.abs(Math.sin(th));
      const cs = Math.abs(Math.cos(th));
      const sc = Math.min(1 - (1 - FLIP_MIN) * Math.sin(Math.PI * e), (w + 80) / (h * sn + w * cs + 1), h / (h * cs + w * sn + 1));
      g.translate(w / 2, h / 2);
      g.rotate(th);
      g.scale(sc, sc);
      g.translate(-w / 2, -h / 2);
    },
    draw(g) {
      const t0 = STRESS ? performance.now() : 0;
      drawAll(g);
      if (STRESS) ms.draw += performance.now() - t0;
    },
    level: () => f,
  };
}
