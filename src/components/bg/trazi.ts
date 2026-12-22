// Traži: jedna velika čaša (10 % manja nego prije) s vinom koje se preljeva lijevo-desno s nagibom mobitela (i kapa
// kad je mobitel naopako, wine.ts). Vino je u 3D kao na stranici vina (tamnija jezgra, svjetliji rub uz stijenke,
// površina kao elipsa sa svijetlom crtom, odsjaj). Pri svakom otvaranju aplikacije nasumično, sve jednako moguće:
//  · oblik čaše – svih 10 iz analize (data/glasses.ts: ISO, Bordeaux, Burgundija, tulipan, flauta, coupe, bez stalka,
//    dekanter, kristalni pehar, desertna),
//  · vrsta vina (crno, bijelo, rosé, pjenušavo s mjehurićima, desertno),
//  · dodatak (mirno, valovi, talog, čaša koja se nacrta jednom crtom).
// Ista kombinacija ne dolazi dvaput zaredom.
import { readAccel, readFullRoll, readFullRollRaw, readRollRate } from '../../logic/tilt';
import { accentRgba, layer, rnd, Scene } from './common';
import { hourglass } from './kapi';
import { GLASS_BY_ID } from '../../data/glasses';
import { dripClock, Drop, dropFromRim, drawGlass, drawWine, GlassKind, glassShape, inWine, makeWine, pathOf, Pt, setLevel, stepDrops, stepWine, upsideDown, Wine, WineLayers } from './wine';

/** Vrsta vina u čašama: bira se nasumično pri otvaranju aplikacije, sve jednako moguće. */
type Style = { id: string; fill: string; edge: string; drop: string; stream: string; fizz: boolean };
const STYLES: Style[] = [
  { id: 'crno', fill: 'rgba(139,35,67,.55)', edge: 'rgba(190,70,100,.9)', drop: 'rgba(190,60,95,.95)', stream: 'rgba(160,45,80,.75)', fizz: false },
  { id: 'bijelo', fill: 'rgba(222,196,110,.36)', edge: 'rgba(240,220,150,.85)', drop: 'rgba(240,215,140,.95)', stream: 'rgba(230,205,130,.75)', fizz: false },
  { id: 'rose', fill: 'rgba(222,120,130,.42)', edge: 'rgba(245,160,170,.9)', drop: 'rgba(240,150,160,.95)', stream: 'rgba(230,140,150,.75)', fizz: false },
  { id: 'pjenusavo', fill: 'rgba(226,206,140,.34)', edge: 'rgba(245,232,175,.85)', drop: 'rgba(245,228,170,.95)', stream: 'rgba(235,215,150,.75)', fizz: true },
  { id: 'desertno', fill: 'rgba(190,118,40,.55)', edge: 'rgba(225,160,70,.9)', drop: 'rgba(225,155,65,.95)', stream: 'rgba(205,135,55,.75)', fizz: false },
];
// (malo prigušena boja teme)
const GOLD = (a: number) => accentRgba(a, 0.96);

/** Tamna podloga, koprena preko gornjeg dijela (naslov, tražilica) i blaga vinjeta – crta se jednom. */
function frame(w: number, h: number, dpr: number) {
  const [base, bg] = layer(w, h, dpr);
  const gr = bg.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#0d0809');
  gr.addColorStop(1, '#160d0c');
  bg.fillStyle = gr;
  bg.fillRect(0, 0, w, h);
  const [over, og] = layer(w, h, dpr);
  const vg = og.createLinearGradient(0, 0, 0, h);
  vg.addColorStop(0, 'rgba(10,5,6,.4)');
  vg.addColorStop(0.45, 'rgba(10,5,6,.2)');
  vg.addColorStop(1, 'rgba(10,5,6,.1)');
  og.fillStyle = vg;
  og.fillRect(0, 0, w, h);
  const rg = og.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
  rg.addColorStop(0, 'rgba(0,0,0,0)');
  rg.addColorStop(1, 'rgba(0,0,0,.5)');
  og.fillStyle = rg;
  og.fillRect(0, 0, w, h);
  return { base, over };
}

/** Čaša na zaslonu: stopa (fx, fy) i mjerilo S (piksela po jedinici čaše). */
type Placed = { wine: Wine; fx: number; fy: number; S: number; rot: number };
const rimOf = (p: Placed): [Pt, Pt] => {
  const s = p.wine.shape;
  const c = Math.cos(p.rot);
  const sn = Math.sin(p.rot);
  const at = (x: number, y: number): Pt => [p.fx + (x * c - y * sn) * p.S, p.fy + (x * sn + y * c) * p.S];
  return [at(-s.rw, s.rimY), at(s.rw, s.rimY)];
};
/** `shrink`: koliko je čaša manja od najveće moguće; ostaje na istoj sredini zaslona. */
function bigGlass(w: number, h: number, kind: GlassKind, level: number, shrink = 1): Placed {
  const sh = glassShape(kind);
  const S0 = Math.min((w * 0.86) / (2 * sh.mw), (h * 0.8) / (sh.sl + sh.bh + 6));
  return { wine: makeWine(sh, level), fx: w / 2, fy: h * 0.9 - (1 - shrink) * 0.5 * (sh.sl + sh.bh) * S0, S: S0 * shrink, rot: 0 };
}
/** Nacrtaj čašu s vinom (wave = koliko se vide valovi). */
function paintGlass(g: CanvasRenderingContext2D, p: Placed, t: number, fill = session().style.fill, edge = session().style.edge, wave = 0.4, alpha = 0.7, layers?: WineLayers) {
  g.save();
  g.translate(p.fx, p.fy);
  g.rotate(p.rot);
  g.scale(p.S, p.S);
  drawWine(g, p.wine, fill, edge, t, wave, p.S, 1.2, 0, layers);
  drawGlass(g, p.wine.shape, alpha, p.S);
  g.restore();
}

/** Kapanje: zajednički sat za scenu (15 kapljica u minuti dok je mobitel naopako), kapljice s ruba jedne od čaša. */
function dripper() {
  const clock = dripClock(15);
  let drops: Drop[] = [];
  return (g: CanvasRenderingContext2D, glasses: Placed[], rollDeg: number, dt: number, w: number, h: number) => {
    const n = clock(dt, upsideDown(rollDeg));
    const r = (rollDeg * Math.PI) / 180;
    const gx = Math.sin(r);
    const gy = Math.cos(r);
    for (let i = 0; i < n; i++) {
      const p = glasses[Math.floor(Math.random() * glasses.length)];
      const [a, b] = rimOf(p);
      drops.push(dropFromRim(a, b, gx, gy));
    }
    // vino koje iscuri preko ruba: kapljice s nižeg kraja ruba, malo prema van, i odmah padaju
    for (const p of glasses) {
      const unit = p.wine.full * 0.012;
      while (unit > 0 && p.wine.spilled >= unit) {
        p.wine.spilled -= unit;
        const [a, b] = rimOf(p);
        const low = a[0] * gx + a[1] * gy > b[0] * gx + b[1] * gy ? a : b;
        const other = low === a ? b : a;
        const ox = low[0] - other[0];
        const oy = low[1] - other[1];
        const ol = Math.hypot(ox, oy) || 1;
        drops.push({ x: low[0] + (ox / ol) * 2 + (Math.random() - 0.5) * 3, y: low[1] + (oy / ol) * 2, vx: (ox / ol) * 30, vy: (oy / ol) * 30, age: 0.35 });
      }
    }
    drops = stepDrops(g, drops, gx, gy, dt, w, h, session().style.drop);
  };
}

/** Mjehurići s dna čaše, uvijek prema stvarnom gore (pjenušac). */
function fizz() {
  const list: { x: number; y: number; ph: number }[] = [];
  return (g: CanvasRenderingContext2D, p: Placed, t: number, dt: number, rate = 18) => {
    const wine = p.wine;
    if (Math.random() < dt * rate) list.push({ x: (Math.random() - 0.5) * 5, y: wine.shape.bowlY - 3, ph: Math.random() * 6 });
    g.save();
    g.translate(p.fx, p.fy);
    g.rotate(p.rot);
    g.scale(p.S, p.S);
    g.strokeStyle = 'rgba(255,246,220,.7)';
    g.lineWidth = 0.8 / p.S;
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      b.x += (-wine.gx * 40 + Math.sin(t * 6 + b.ph) * 2) * dt;
      b.y += -wine.gy * 40 * dt;
      if (!inWine(wine, b.x, b.y)) {
        list.splice(i, 1);
        continue;
      }
      g.beginPath();
      g.arc(b.x, b.y, 1.2 * Math.min(1.6, 2.4 / p.S + 0.6), 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();
  };
}

/** Boja iz 'rgba(r,g,b,a)'. */
const rgbaOf = (c: string): [number, number, number, number] => {
  const m: string[] = c.match(/[\d.]+/g) || [];
  return [+m[0], +m[1], +m[2], m[3] === undefined ? 1 : +m[3]];
};
const mix = (a: number[], b: number[], k: number) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const css = (c: number[], a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;

/** Polovina širine posude na dubini y (jedinice čaše). */
function halfAt(bowl: Pt[], y: number) {
  let r = 0;
  for (let i = 0; i < bowl.length; i++) {
    const a = bowl[i];
    const b = bowl[(i + 1) % bowl.length];
    if (a[1] > y !== b[1] > y) r = Math.max(r, Math.abs(a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])));
  }
  return r;
}

/**
 * Vino u 3D kao na stranici vina (bg/vino.ts): tamnija jezgra i svjetliji rub uz stijenke (deblji i tanji sloj vina),
 * pojas refleksije uz staklo, odsjaj na stijenci, površina kao elipsa sa svijetlom crtom. Boje su iz boje vina
 * (STYLES) kakva se vidi na tamnoj podlozi. Crta se preko ispune, ispod crte površine (drawWine → layers).
 */
function wine3d(p: Placed, st: Style, lid: () => number = () => 1): WineLayers {
  const [r, gg, b, a] = rgbaOf(st.fill);
  const back = [16, 9, 9];
  const eff = mix(back, [r, gg, b], a);
  const e = rgbaOf(st.edge);
  const core = mix(eff, [8, 3, 5], 0.42);
  const mid = mix(eff, core, 0.35);
  const wall = mix(eff, [e[0], e[1], e[2]], 0.5).map((v) => Math.min(255, v * 1.12));
  const rim = mix(eff, [e[0], e[1], e[2]], 0.75);
  const pale = mix([e[0], e[1], e[2]], [255, 250, 236], 0.5);
  // (gradijent tijela se jednom nacrta u malu sliku: popunjavanje velike plohe gradijentom svaku sličicu je skupo)
  let sprite: HTMLCanvasElement | null = null;
  const body = () => {
    if (sprite) return sprite;
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = 96;
    const c = sprite.getContext('2d');
    if (c) {
      const gr = c.createRadialGradient(48, 48, 0, 48, 48, 16);
      gr.addColorStop(0, css(core, 0.95));
      gr.addColorStop(0.45, css(mid, 0.93));
      gr.addColorStop(0.7, css(eff, 0.9));
      gr.addColorStop(0.88, css(wall, 0.88));
      gr.addColorStop(1, css(wall, 0.85));
      c.fillStyle = gr;
      c.fillRect(0, 0, 96, 96);
    }
    return sprite;
  };
  return (g, x0, x1, n, yAt) => {
    const w = p.wine;
    const sh = w.shape;
    const X = (i: number) => x0 + (i / (n - 1)) * (x1 - x0);
    const ySurf = (x: number) => {
      const f = Math.max(0, Math.min(n - 1, ((x - x0) / (x1 - x0)) * (n - 1)));
      const i = Math.min(n - 2, Math.floor(f));
      return yAt(i) + (yAt(i + 1) - yAt(i)) * (f - i);
    };
    const bowl = pathOf(sh);
    // ---- unutar vina (odrezano površinom), u koordinatama čaše ----
    g.save();
    g.beginPath();
    g.moveTo(x0, 4000);
    for (let i = 0; i < n; i++) g.lineTo(X(i), yAt(i));
    g.lineTo(x1, 4000);
    g.closePath();
    g.clip();
    g.rotate(w.ea);
    g.translate(-w.gx * w.c, -w.gy * w.c);
    const ys = w.c / Math.max(0.3, w.gy);
    const H = Math.max(4, sh.bowlY - ys);
    const hw = (y: number) => halfAt(sh.bowl, Math.min(sh.bowlY - 0.5, y));
    // tijelo vina: tamnije u sredini (deblji sloj), svjetlije uz stijenke
    const rx = Math.max(6, hw(ys + H * 0.25) * 0.94);
    g.save();
    g.translate(0, ys + H * 0.42);
    g.scale(rx, H * 0.8);
    // (samo dio plohe koji posuda doseže; izvan jezgre boja je ista kao na kraju gradijenta)
    g.drawImage(body(), 20.8, 27.2, 54.4, 41.6, -1.7, -1.3, 3.4, 2.6);
    g.restore();
    // pojas refleksije uz stijenke u rubnoj nijansi
    g.lineJoin = 'round';
    g.strokeStyle = css(rim, 0.3);
    g.lineWidth = 15;
    g.stroke(bowl);
    g.strokeStyle = css(rim, 0.4);
    g.lineWidth = 7.5;
    g.stroke(bowl);
    g.strokeStyle = css(rim, 0.55);
    g.lineWidth = 3.2;
    g.stroke(bowl);
    // odsjaj na stražnjoj stijenci: svijetla pruga s desne strane
    const sy0 = ys + 3;
    const sy1 = sh.bowlY - H * 0.22;
    if (sy1 > sy0 + 6) {
      g.beginPath();
      g.moveTo(hw(sy0) * 0.6, sy0);
      g.quadraticCurveTo(hw((sy0 + sy1) / 2) * 0.68, (sy0 + sy1) / 2, hw(sy1) * 0.5, sy1);
      g.lineCap = 'round';
      g.strokeStyle = 'rgba(255,255,255,.2)';
      g.lineWidth = 4.2;
      g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.4)';
      g.lineWidth = 1.2;
      g.stroke();
    }
    g.restore();
    // ---- površina (g je na površini): elipsa između stijenki sa svijetlom crtom (okrenuta čaša: samo crta; `lid` je
    // koliko se ploha vidi odozgo, 0–1, pa se pri okretu čaše glatko skupi i otvori) ----
    const ex = Math.cos(w.ea);
    const ey = -Math.sin(w.ea);
    let xl = Infinity;
    let xr = -Infinity;
    for (let i = 0; i < sh.bowl.length; i++) {
      const q = sh.bowl[i];
      const o = sh.bowl[(i + 1) % sh.bowl.length];
      const da = q[0] * w.gx + q[1] * w.gy - w.c;
      const db = o[0] * w.gx + o[1] * w.gy - w.c;
      if (da >= 0 === db >= 0) continue;
      const k = da / (da - db);
      const u = (q[0] + (o[0] - q[0]) * k) * ex + (q[1] + (o[1] - q[1]) * k) * ey;
      if (u < xl) xl = u;
      if (u > xr) xr = u;
    }
    if (!(xr > xl)) return;
    const mx = (xl + xr) / 2;
    const rr = (xr - xl) / 2;
    const open = lid();
    if (open > 0.01) {
      g.fillStyle = css(pale, 0.2 * Math.min(1, open * 2));
      g.beginPath();
      g.ellipse(mx, ySurf(mx), rr, Math.max(1.5, rr * 0.12) * open, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.lineCap = 'round';
    g.strokeStyle = css(pale, 0.5);
    g.lineWidth = 1.05;
    g.beginPath();
    for (let i = 0; i < n; i++) {
      if (i) g.lineTo(X(i), yAt(i) + 1.7);
      else g.moveTo(X(i), yAt(i) + 1.7);
    }
    g.stroke();
  };
}

type Variant = 'mirno' | 'valovi' | 'talog' | 'crta';
const VARIANTS: Variant[] = ['mirno', 'valovi', 'talog', 'crta'];
// čaše Analize i čaše-gumba (pješčani sat): stara šestorka, ne mijenja se
const KINDS: GlassKind[] = ['bordeaux', 'burgundy', 'bijelo', 'flute', 'coupe', 'desert'];
// čaše u pozadini Traži: svih 10 iz analize (data/glasses.ts), jednako moguće
const TRAZI_KINDS: GlassKind[] = ['iso', 'bordeaux', 'burgundy', 'tulipan', 'flute', 'coupe', 'bez_stalka', 'dekanter', 'kristal', 'desertna'];
// id čaše iz analize → oblik (stari nazivi oblika vrijede i u adresi)
const BY_ID = (id: string): GlassKind | undefined => GLASS_BY_ID[id]?.kind;
/** Čaša u pozadini Traži je 10 % manja (mjerilo). */
const TRAZI_SCALE = 0.9;
/** Koliko je čaša puna (udio visine posude) – vitke čaše više, široke manje. */
// (plitka coupe je punjena manje, inače bi vino već kod malog nagiba bilo uz rub)
const LEVEL: Record<GlassKind, number> = { bordeaux: 0.42, burgundy: 0.36, bijelo: 0.45, flute: 0.72, coupe: 0.42, desert: 0.5, iso: 0.47, tulipan: 0.42, bez_stalka: 0.45, dekanter: 0.27, kristal: 0.48, desertna: 0.5 };

// čaša nacrtana jednom crtom: koliko traje crtanje i punjenje (s), i nakon koliko odsutnosti se crta ponovno
const LINE_S = 4;
const FILL_S = 3;
const AWAY_S = 10;
// koliki dio vina smije iscuriti kad se mobitel nagne preko ruba (pa se čaša polako ponovno napuni)
const SPILL = 0.25;

/**
 * Jedna velika čaša odabranog oblika, vina i dodatka. `instant`: stranica otvorena iznad kartica –
 * čaša je odmah nacrtana (bez crtanja crtom).
 */
function oneGlass(w: number, h: number, dpr: number, instant = false): Scene {
  const st = session();
  const v = st.variant;
  const kind = st.kind;
  const F = frame(w, h, dpr);
  const p = bigGlass(w, h, kind, v === 'talog' ? LEVEL[kind] + 0.06 : LEVEL[kind], TRAZI_SCALE);
  const layers = wine3d(p, st.style);
  const drip = dripper();
  const r = rnd(9);
  const bubbles = fizz();
  const withFizz = st.style.fizz;
  // talog na početku uz dno, unutar vina (posuda može biti uska ili šiljasta)
  const sediment = Array.from({ length: 80 }, () => {
    let q = { x: 0, y: p.wine.shape.bowlY - 3, vx: 0, vy: 0 };
    for (let i = 0; i < 20; i++) {
      q = { x: (r() - 0.5) * 16, y: p.wine.shape.bowlY - 3 - r() * 6, vx: 0, vy: 0 };
      if (inWine(p.wine, q.x, q.y)) break;
    }
    return q;
  });
  let lastAng = 0;
  // crtanje crtom počinje kad se dođe na Traži, i ponovno samo nakon više od 10 s odsutnosti
  // (tijek se zbraja iz koraka stvarno nacrtanih sličica: dok kartice klize i pozadina miruje, crta ne preskače)
  let elapsed = -1;
  let lastSeen = -Infinity;
  let filled = false;
  let lastFill = -1;
  let outlineLen = 0;
  return {
    draw(g, _w, _h, t, _tilt, dt) {
      const rollDeg = readFullRoll();
      const wine = p.wine;
      // čaša nacrtana crtom: koliko je nacrtana (draw) i napunjena (fill); ostale čaše su odmah pune
      let draw = 1;
      let fill = 1;
      if (v === 'crta') {
        // čaša se nacrta jednom crtom i napuni kad se dođe na Traži, pa ostane; ponovno se crta samo ako se
        // na Traži vrati nakon više od 10 s (sličica s dt = 0 je priprema prije prvog dolaska, bez crtanja)
        if (instant || dt >= 1) elapsed = LINE_S + FILL_S;
        else if (dt > 0) {
          if (elapsed < 0 || t - lastSeen > AWAY_S) elapsed = 0;
          else elapsed += Math.min(dt, 0.05);
          lastSeen = t;
        }
        const e = Math.max(0, elapsed);
        draw = Math.min(1, e / LINE_S);
        // razina raste u sitnim koracima (1/80 – ne vidi se): kut do ruba računa se samo kad se razina promijeni
        fill = Math.max(0, Math.min(1, Math.round(((e - LINE_S) / FILL_S) * 80) / 80));
        // dok se puni, razina raste; kad je puna, vino je slobodno (može malo iscuriti i ponovno se napuniti)
        if (fill < 1) {
          if (fill !== lastFill) setLevel(wine, LEVEL[kind] * fill);
          lastFill = fill;
          filled = false;
        } else if (!filled) {
          setLevel(wine, LEVEL[kind]);
          filled = true;
        }
      }
      // (kad se crta rjeđe, vino se računa u dva kraća koraka – kreće se jednako brzo i mirno)
      const sub = dt > 0.045 ? 2 : 1;
      // brzina stvarnog naginjanja: pri brzom njihanju mobitela vino nakratko poteče brže
      const rate = (readRollRate() * Math.PI) / 180;
      const raw = (readFullRollRaw() * Math.PI) / 180;
      for (let q = 0; q < sub; q++) stepWine(wine, (rollDeg * Math.PI) / 180, dt / sub, v === 'valovi' ? 1 : 0.3, fill >= 1 ? SPILL : 0, rate, raw);
      g.drawImage(F.base, 0, 0, w, h);
      if (v === 'crta') {
        g.save();
        g.translate(p.fx, p.fy);
        g.scale(p.S, p.S);
        if (fill > 0) drawWine(g, wine, st.style.fill, st.style.edge, t, 0.4, p.S, 1.2, 0, layers);
        const s = wine.shape;
        const path = new Path2D();
        s.bowl.forEach((q, i) => (i ? path.lineTo(q[0], q[1]) : path.moveTo(q[0], q[1])));
        if (!s.noStem) {
          path.moveTo(0, s.bowlY);
          path.lineTo(0, 0);
          path.moveTo(-s.fw, 0);
          path.lineTo(s.fw, 0);
        }
        // (crtkanje točno duljine obrisa: crta napreduje jednoliko kroz svih LINE_S sekundi)
        if (!outlineLen) {
          for (let i = 1; i < s.bowl.length; i++) outlineLen += Math.hypot(s.bowl[i][0] - s.bowl[i - 1][0], s.bowl[i][1] - s.bowl[i - 1][1]);
          if (!s.noStem) outlineLen += Math.abs(s.bowlY) + 2 * s.fw + 2;
        }
        g.setLineDash([outlineLen, outlineLen]);
        g.lineDashOffset = outlineLen * (1 - draw);
        g.strokeStyle = GOLD(0.75);
        g.lineWidth = 1.4 / p.S;
        g.stroke(path);
        g.setLineDash([]);
        if (draw >= 1) {
          g.beginPath();
          g.ellipse(0, s.rimY, s.rw, s.rw * 0.12, 0, 0, Math.PI * 2);
          g.stroke();
        }
        g.restore();
        if (fill > 0.2 && withFizz) bubbles(g, p, t, dt);
        if (fill > 0.2) drip(g, [p], rollDeg, dt, w, h);
        g.drawImage(F.over, 0, 0, w, h);
        return;
      }
      paintGlass(g, p, t, v === 'talog' && st.style.id === 'crno' ? 'rgba(110,26,50,.62)' : st.style.fill, st.style.edge, v === 'valovi' ? 1 : 0.4, 0.7, layers);
      if (withFizz) bubbles(g, p, t, dt);
      if (v === 'talog') {
        // talog se slegne prema stvarnom dolje; trzaj mobitelom ga podigne
        const kick = Math.abs(wine.ang.a - lastAng) / Math.max(dt, 0.001);
        lastAng = wine.ang.a;
        g.save();
        g.translate(p.fx, p.fy);
        g.scale(p.S, p.S);
        g.fillStyle = 'rgba(214,170,130,.7)';
        for (const q of sediment) {
          q.vx += (wine.gx * 30 + (Math.random() - 0.5) * kick * 400) * dt;
          q.vy += (wine.gy * 30 + (Math.random() - 0.5) * kick * 400) * dt;
          q.vx *= 1 - 2.5 * dt;
          q.vy *= 1 - 2.5 * dt;
          const nx = q.x + q.vx * dt;
          const ny = q.y + q.vy * dt;
          if (inWine(wine, nx, ny)) {
            q.x = nx;
            q.y = ny;
          } else {
            q.vx *= -0.3;
            q.vy *= -0.3;
          }
          g.fillRect(q.x, q.y, 1.8 / p.S, 1.8 / p.S);
        }
        g.restore();
      }
      drip(g, [p], rollDeg, dt, w, h);
      g.drawImage(F.over, 0, 0, w, h);
    },
  };
}

// oblik čaše, vrsta vina i dodatak biraju se jednom po otvaranju aplikacije (ista kombinacija ne dvaput zaredom)
const LAST = 'bt-trazi-tema';
type Session = { kind: GlassKind; style: Style; variant: Variant };
let current: Session | null = null;
const any = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
function session(): Session {
  if (current) return current;
  let last = '';
  let q: URLSearchParams | null = null;
  try {
    last = window.localStorage.getItem(LAST) || '';
    q = new URLSearchParams(window.location.search);
  } catch {
    // pohrana nedostupna – svejedno nasumično
  }
  // za provjeru u adresi: ?casa=<id čaše>&vino=<crno|bijelo|rose|pjenusavo|desertno>&dodatak=<mirno|valovi|talog|crta>
  // (stari 'miris' se ignorira)
  const qc = q?.get('casa') || '';
  const qk = (BY_ID(qc) || qc) as GlassKind | '';
  const qs = q?.get('vino');
  const qv = (q?.get('dodatak') || (q?.get('tema') === 'jedna' ? 'mirno' : q?.get('tema'))) as Variant | null;
  // oblik čaše je svaki put drugi: bira se među svima osim prošlog, pa su svi jednako česti
  const lastKind = last.split('/')[0];
  const roll = (): Session => {
    const variant = qv && VARIANTS.includes(qv) ? qv : any(VARIANTS);
    return {
      kind: qk && TRAZI_KINDS.concat('bijelo').includes(qk) ? qk : any(TRAZI_KINDS.filter((k) => k !== lastKind)),
      style: STYLES.find((x) => x.id === qs) || any(STYLES),
      variant,
    };
  };
  let s = roll();
  const key = (x: Session) => `${x.kind}/${x.style.id}/${x.variant}`;
  for (let i = 0; i < 4 && key(s) === last && !qk && !qs && !qv; i++) s = roll();
  current = s;
  try {
    window.localStorage.setItem(LAST, key(s));
  } catch {
    // ništa
  }
  return current;
}

// Čaša-gumb „Nova analiza”: oblik i vino biraju se pri svakom otvaranju aplikacije – svaki put drugi oblik,
// svi oblici (i sve vrste vina) jednako često.
const LAST_BTN = 'bt-gumb-casa';
let btn: { kind: GlassKind; style: Style; rise: boolean } | null = null;
function buttonGlass() {
  if (btn) return btn;
  let last = '';
  try {
    last = window.localStorage.getItem(LAST_BTN) || '';
  } catch {
    // pohrana nedostupna – svejedno nasumično
  }
  const [lk, ls] = last.split('/');
  btn = { kind: any(KINDS.filter((k) => k !== lk)), style: any(STYLES.filter((x) => x.id !== ls)), rise: Math.random() < 0.5 };
  // (samo u testnoj gradnji: zadani smjer, 'uvis' ili 'dolje')
  const dir = process.env.EXPO_PUBLIC_STRESS === '1' ? (window as unknown as { __kapiSmjer?: string }).__kapiSmjer : undefined;
  if (dir) btn.rise = dir === 'uvis';
  try {
    window.localStorage.setItem(LAST_BTN, `${btn.kind}/${btn.style.id}`);
  } catch {
    // ništa
  }
  return btn;
}
/**
 * Dvije čaše kao na igraćoj karti (gore okrenuta, dolje uspravna; između rubova je prazan razmak) – pješčani sat
 * od vina (`hourglass` u kapi.ts): vino kreće iz gornje čaše i kroz ~150 s prijeđe u donju kroz vinske suze
 * (sloj na stijenci, suze koje kližu do ruba, nit ili kap preko razmaka); kad se gornja isprazni, cijeli par se
 * okrene za 180° i sve kreće ispočetka. Svaka čaša drži vino uz svoje dno i njiše ga s nagibom i pokretom
 * mobitela, uz stalno lagano njihanje (tiho: sloj i suze nastaju tek kad se vino stvarno zanjiše); vino je 3D kao u
 * Traži.
 * `hh` je visina jedne čaše, `gap` dodatna visina karte. Za vrijeme okreta crta izlazi do 40 px izvan karte
 * (platno je s obje strane toliko šire: `CARD_PAD`).
 */
export const CARD_PAD = 40;
export function glassCardScene(w: number, hh: number, gap: number): Scene & { kind: GlassKind; wine: string } {
  const pick = buttonGlass();
  const h = hh * 2 + gap;
  const low = bigGlass(w, hh, pick.kind, LEVEL[pick.kind]);
  const sh = low.wine.shape;
  // (stopa je elipsa visoka 4,5 jedinica čaše: mjesto za nju se ostavi u mjerilu i položaju, inače se odreže
  // na donjem rubu – a kod gornje, okrenute čaše na gornjem)
  const FOOT = 4.5;
  // čaša ispuni svoju polovicu karte: stopa na dnu, rub uz sredinu – između rubova dviju čaša ostaje prazan razmak
  // (~25 px), preko kojeg se kap rastegne u nit i pada iz jedne u drugu
  low.S = Math.min((w * 0.92) / (2 * sh.mw), (hh - 5) / (sh.sl + sh.bh + FOOT + 2));
  low.fy = h - FOOT * low.S - 1.5;
  // gornja čaša: isti oblik i mjesto, crta se okrenuta oko sredine karte; ima svoje vino
  const up: Placed = { ...low, wine: makeWine(sh, LEVEL[pick.kind]) };
  const total = low.wine.amount;
  // Pola-pola, nasumično pri otvaranju aplikacije: kapa odozgo prema dolje, ili (`rise`) iz donje čaše uvis u gornju. Par
  // je točkasto simetričan, pa se za „uvis” cijeli crtež samo okrene za 180° (i na kraju svakog prelijevanja par se
  // opet okrene, kao i inače).
  const rise = pick.rise;
  const half = (g: CanvasRenderingContext2D) => {
    g.translate(w / 2, h / 2);
    g.rotate(Math.PI);
    g.translate(-w / 2, -h / 2);
  };
  const sand = hourglass(w, h, low.S, low, up, pick.style.drop, pick.style.edge, rise);
  // (svaka čaša ima svoje mjehuriće i svoj 3D sloj; vino se pri okretu zamijeni među čašama, sloj čita p.wine)
  const bubLow = fizz();
  const bubUp = fizz();
  // (ploha vina se vidi samo na čaši koja je na zaslonu uspravna)
  const upright = () => Math.cos(sand.angle()) * (rise ? -1 : 1);
  const layLow = wine3d(low, pick.style, () => Math.max(0, upright()));
  const layUp = wine3d(up, pick.style, () => Math.max(0, -upright()));
  const fill = pick.style.fill;
  const edge = pick.style.edge;
  const paint = (g: CanvasRenderingContext2D, q: Placed, t: number, dt: number) => {
    const isUp = q === up;
    g.save();
    if (isUp) half(g);
    g.save();
    g.translate(q.fx, q.fy);
    g.rotate(q.rot);
    g.scale(q.S, q.S);
    if (q.wine.amount > total * 0.015) drawWine(g, q.wine, fill, edge, t, 1, q.S, 1.2, 0, isUp ? layUp : layLow);
    drawGlass(g, q.wine.shape, 0.9, q.S);
    g.restore();
    if (pick.style.fizz && q.wine.amount > total * 0.15) (isUp ? bubUp : bubLow)(g, q, t, dt);
    g.restore();
  };
  return {
    kind: pick.kind,
    wine: pick.style.id,
    draw(g, _w, _h, t, _tilt, dt) {
      g.clearRect(-CARD_PAD, 0, w + 2 * CARD_PAD, h);
      // vino u svakoj čaši: prati nagib i pokret mobitela, uvijek uz dno svoje čaše; uz to stalno lagano
      // njihanje (±4°) da vino nije mrtvo (sloj na stijenci od njega ne nastaje, vidi STIR u kapi.ts)
      const sway = 0.07 * Math.sin(t * 0.83) + 0.035 * Math.sin(t * 2.1 + 1);
      const roll = (readFullRoll() * Math.PI) / 180 + sway;
      const raw = (readFullRollRaw() * Math.PI) / 180 + sway;
      const rate = (readRollRate() * Math.PI) / 180;
      const acc = readAccel();
      // (guranje mobitela u stranu: okrenuta čaša ga u svojim koordinatama vidi obrnuto)
      const ax = rise ? -acc.x : acc.x;
      const sub = Math.max(1, Math.ceil(dt / 0.017));
      for (let q = 0; q < sub; q++) {
        stepWine(low.wine, roll, dt / sub, 1.5, 0, rate, raw, ax, acc.z);
        stepWine(up.wine, roll, dt / sub, 1.5, 0, rate, raw, -ax, acc.z);
      }
      sand.step(dt, t);
      g.save();
      if (rise) half(g);
      sand.pose(g);
      paint(g, low, t, dt);
      paint(g, up, t, dt);
      // sloj i suze gornje čaše, kapi i niti preko razmaka, krugovi u donjoj
      sand.draw(g);
      g.restore();
    },
  };
}

/** Pozadina za Traži: čaša odabrana za ovo otvaranje aplikacije (`instant` za stranice otvorene iznad kartica). */
export function traziScene(w: number, h: number, dpr: number, instant = false): Scene {
  return oneGlass(w, h, dpr, instant);
}

// (testna gradnja: pomoć za provjeru oblika čaša i nasumičnog izbora)
if (process.env.EXPO_PUBLIC_STRESS === '1' && typeof window !== 'undefined') {
  (window as unknown as { __trazi?: unknown }).__trazi = {
    glassShape,
    makeWine,
    stepWine,
    inWine,
    TRAZI_KINDS,
    pick: () => {
      current = null;
      const s = session();
      return s.kind;
    },
  };
}
