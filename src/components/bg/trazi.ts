// Traži: jedna velika čaša s vinom koje se preljeva lijevo-desno s nagibom mobitela (i kapa kad je
// mobitel naopako, wine.ts). Pri svakom otvaranju aplikacije nasumično, sve jednako moguće:
//  · oblik čaše (Bordeaux, Burgundy, za bijelo, flûte, coupe, desertna),
//  · vrsta vina (crno, bijelo, rosé, pjenušavo s mjehurićima, desertno),
//  · dodatak (mirno, valovi, miris koji se diže, talog, čaša koja se nacrta jednom crtom);
// miris se može pojaviti i uz ostale dodatke. Ista kombinacija ne dolazi dvaput zaredom.
import { readAccel, readFullRoll, readFullRollRaw, readRollRate } from '../../logic/tilt';
import { accentRgba, layer, rnd, Scene } from './common';
import { dripClock, Drop, dropFromRim, drawGlass, drawWine, GlassKind, glassShape, inWine, makeWine, Pt, setLevel, stepDrops, stepWine, upsideDown, wetWall, Wine } from './wine';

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
function bigGlass(w: number, h: number, kind: GlassKind, level: number, room = 0): Placed {
  const sh = glassShape(kind);
  const S = Math.min((w * 0.86) / (2 * sh.mw), (h * (0.8 - room)) / (sh.sl + sh.bh + 6));
  return { wine: makeWine(sh, level), fx: w / 2, fy: h * 0.9, S, rot: 0 };
}
/** Nacrtaj čašu s vinom (wave = koliko se vide valovi). */
function paintGlass(g: CanvasRenderingContext2D, p: Placed, t: number, fill = session().style.fill, edge = session().style.edge, wave = 0.4, alpha = 0.7) {
  g.save();
  g.translate(p.fx, p.fy);
  g.rotate(p.rot);
  g.scale(p.S, p.S);
  drawWine(g, p.wine, fill, edge, t, wave, p.S);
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

/** Pramenovi mirisa iznad ruba čaše, prema stvarnom gore. */
function aroma() {
  const wisps = Array.from({ length: 5 }, (_, i) => ({ ph: i / 5, x: (i - 2) * 0.25 }));
  return (g: CanvasRenderingContext2D, p: Placed, t: number, dt: number, len: number) => {
    const [a, b] = rimOf(p);
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    const r = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
    const roll = (readFullRoll() * Math.PI) / 180;
    const gx = Math.sin(roll);
    const gy = Math.cos(roll);
    wisps.forEach((q, i) => {
      q.ph = (q.ph + dt * 0.07) % 1;
      g.beginPath();
      for (let j = 0; j <= 24; j++) {
        const u = j / 24;
        const along = u * len * q.ph * 1.4;
        const side = q.x * r * 1.6 + Math.sin(u * 5 + t * 0.8 + i) * 14 * u * Math.min(1, r / 60);
        const x = mx - gx * along + gy * side;
        const y = my - gy * along - gx * side;
        if (j) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.strokeStyle = `rgba(244,230,206,${0.22 * Math.sin(Math.PI * q.ph)})`;
      g.lineWidth = 1.4;
      g.stroke();
    });
  };
}

type Variant = 'mirno' | 'valovi' | 'miris' | 'talog' | 'crta';
const VARIANTS: Variant[] = ['mirno', 'valovi', 'miris', 'talog', 'crta'];
const KINDS: GlassKind[] = ['bordeaux', 'burgundy', 'bijelo', 'flute', 'coupe', 'desert'];
/** Koliko je čaša puna (udio visine posude) – vitke čaše više, široke manje. */
// (plitka coupe je punjena manje, inače bi vino već kod malog nagiba bilo uz rub)
const LEVEL: Record<GlassKind, number> = { bordeaux: 0.42, burgundy: 0.36, bijelo: 0.45, flute: 0.72, coupe: 0.42, desert: 0.5 };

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
  const p = bigGlass(w, h, kind, v === 'talog' ? LEVEL[kind] + 0.06 : LEVEL[kind], v === 'miris' || st.aroma ? 0.16 : 0);
  const drip = dripper();
  const r = rnd(9);
  const bubbles = fizz();
  const smell = aroma();
  const withAroma = v === 'miris' || st.aroma;
  const withFizz = st.style.fizz;
  const sediment = Array.from({ length: 80 }, () => ({ x: (r() - 0.5) * 16, y: p.wine.shape.bowlY - 3 - r() * 6, vx: 0, vy: 0 }));
  let lastAng = 0;
  // crtanje crtom počinje kad se dođe na Traži, i ponovno samo nakon više od 10 s odsutnosti
  let drawStart: number | null = null;
  let lastSeen = -Infinity;
  let filled = false;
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
        let elapsed: number;
        if (instant || dt >= 1) elapsed = LINE_S + FILL_S;
        else if (dt === 0) elapsed = drawStart === null ? 0 : t - drawStart;
        else {
          if (drawStart === null || t - lastSeen > AWAY_S) drawStart = t;
          lastSeen = t;
          elapsed = t - drawStart;
        }
        draw = Math.min(1, elapsed / LINE_S);
        fill = Math.max(0, Math.min(1, (elapsed - LINE_S) / FILL_S));
        // dok se puni, razina raste; kad je puna, vino je slobodno (može malo iscuriti i ponovno se napuniti)
        if (fill < 1) {
          setLevel(wine, LEVEL[kind] * fill);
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
        if (fill > 0) drawWine(g, wine, st.style.fill, st.style.edge, t, 0.4, p.S);
        const s = wine.shape;
        const path = new Path2D();
        s.bowl.forEach((q, i) => (i ? path.lineTo(q[0], q[1]) : path.moveTo(q[0], q[1])));
        path.moveTo(0, s.bowlY);
        path.lineTo(0, 0);
        path.moveTo(-s.fw, 0);
        path.lineTo(s.fw, 0);
        g.setLineDash([1400]);
        g.lineDashOffset = 1400 * (1 - draw);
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
        if (fill > 0.5 && withAroma) smell(g, p, t, dt, h * 0.3);
        if (fill > 0.2) drip(g, [p], rollDeg, dt, w, h);
        g.drawImage(F.over, 0, 0, w, h);
        return;
      }
      paintGlass(g, p, t, v === 'talog' && st.style.id === 'crno' ? 'rgba(110,26,50,.62)' : st.style.fill, st.style.edge, v === 'valovi' ? 1 : 0.4);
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
      if (withAroma) smell(g, p, t, dt, h * 0.3);
      drip(g, [p], rollDeg, dt, w, h);
      g.drawImage(F.over, 0, 0, w, h);
    },
  };
}

// oblik čaše, vrsta vina i dodatak biraju se jednom po otvaranju aplikacije (ista kombinacija ne dvaput zaredom)
const LAST = 'bt-trazi-tema';
type Session = { kind: GlassKind; style: Style; variant: Variant; aroma: boolean };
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
  // za provjeru u adresi: ?casa=<oblik>&vino=<crno|bijelo|rose|pjenusavo|desertno>&dodatak=<mirno|valovi|miris|talog|crta>&miris=1|0
  const qk = q?.get('casa') as GlassKind | null;
  const qs = q?.get('vino');
  const qv = (q?.get('dodatak') || (q?.get('tema') === 'jedna' ? 'mirno' : q?.get('tema'))) as Variant | null;
  const qm = q?.get('miris');
  // oblik čaše je svaki put drugi: bira se među svima osim prošlog, pa su svi jednako česti
  const lastKind = last.split('/')[0];
  const roll = (): Session => {
    const variant = qv && VARIANTS.includes(qv) ? qv : any(VARIANTS);
    return {
      kind: qk && KINDS.includes(qk) ? qk : any(KINDS.filter((k) => k !== lastKind)),
      style: STYLES.find((x) => x.id === qs) || any(STYLES),
      variant,
      aroma: qm ? qm === '1' : variant !== 'miris' && Math.random() < 0.35,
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
let btn: { kind: GlassKind; style: Style } | null = null;
function buttonGlass() {
  if (btn) return btn;
  let last = '';
  try {
    last = window.localStorage.getItem(LAST_BTN) || '';
  } catch {
    // pohrana nedostupna – svejedno nasumično
  }
  const [lk, ls] = last.split('/');
  btn = { kind: any(KINDS.filter((k) => k !== lk)), style: any(STYLES.filter((x) => x.id !== ls)) };
  try {
    window.localStorage.setItem(LAST_BTN, `${btn.kind}/${btn.style.id}`);
  } catch {
    // ništa
  }
  return btn;
}
/**
 * Dvije čaše kao na igraćoj karti (gore okrenuta, dolje uspravna; otvori im se sastaju u sredini) – pješčani sat
 * od vina: vino je samo u jednoj čaši i kap po kap curi u drugu, bez obzira na pravu gravitaciju (kao da je ona
 * na drugoj strani). Svaka čaša drži vino uz svoje dno. Čaša koja se puni puni se vrlo polako, a ponekad se na
 * njenim stijenkama vide tragovi suza. Kad se napuni, vino se u njoj 5 s njiše normalno (prati nagib i pokret
 * mobitela), pa polako krene curiti natrag u drugu čašu. `hh` je visina jedne čaše, `gap` razmak među rubovima.
 */
export function glassCardScene(w: number, hh: number, gap: number): Scene & { kind: GlassKind; wine: string } {
  const pick = buttonGlass();
  const h = hh * 2 + gap;
  const low = bigGlass(w, hh, pick.kind, LEVEL[pick.kind]);
  // (čaša ispuni svoju polovicu: stopa na dnu, rub uz sredinu)
  const sh = low.wine.shape;
  // (stopa je elipsa visoka 4,5 jedinica čaše: mjesto za nju se ostavi u mjerilu i položaju, inače se odreže
  // na donjem rubu – a kod gornje, okrenute čaše na gornjem)
  const FOOT = 4.5;
  low.S = Math.min((w * 0.92) / (2 * sh.mw), (hh - 5) / (sh.sl + sh.bh + FOOT + 2));
  low.fy = h - FOOT * low.S - 1.5;
  // gornja čaša: isti oblik i mjesto, crta se okrenuta oko sredine karte; ima svoje vino
  const up: Placed = { ...low, wine: makeWine(sh, LEVEL[pick.kind]) };
  const total = low.wine.amount;
  // kap: koliko vina nosi i koliko često kaplje (~90 kapi, oko 40 s za cijelu čašu)
  const UNIT = total / 90;
  // (80 % sporije nego prije: kap se skuplja ~2 s, a pada pet puta sporije)
  const EVERY = 2.1;
  const REST = 5;
  // na početku je vino nasumično u jednoj od dviju čaša
  let src = Math.random() < 0.5 ? low : up;
  let dst = src === low ? up : low;
  dst.wine.amount = 0;
  let rest = REST;
  let clock = 0;
  // kap koja se upravo skuplja na površini (0–1) i kapi u letu (udio puta, brzina)
  let bead = 0;
  type Fly = { from: Placed; to: Placed; k: number; v: number };
  let flying: Fly[] = [];
  // tragovi suza u čaši koja se puni (ne svaki put)
  let tears = Math.random() < 0.5;
  const bubbles = fizz();
  const fill = pick.style.fill;
  const edge = pick.style.edge;
  /** Sredina površine vina u čaši q, na zaslonu (gornja je okrenuta oko sredine karte). */
  /** Na zaslonu (gornja čaša je okrenuta oko sredine karte). */
  const toScreen = (q: Placed, x: number, y: number): Pt => {
    const sx = q.fx + q.S * x;
    const sy = q.fy + q.S * y;
    return q === up ? [w - sx, h - sy] : [sx, sy];
  };
  /**
   * Odakle kap kreće: s ruba vina uz stijenku – tamo gdje je površina najbliže rubu čaše (na strani na koju se vino
   * nagnulo), nikad iz prazne strane čaše; gdje pada: na površinu vina druge čaše (njezina sredina). Jedinice čaše.
   */
  const surfaceEnds = (q: Placed): [Pt, Pt] | null => {
    const B = q.wine.shape.bowl;
    const gx = q.wine.gx;
    const gy = q.wine.gy;
    const c = q.wine.c;
    const hits: Pt[] = [];
    for (let i = 0; i < B.length; i++) {
      const a = B[i];
      const b = B[(i + 1) % B.length];
      const da = a[0] * gx + a[1] * gy - c;
      const db = b[0] * gx + b[1] * gy - c;
      if (da <= 0 !== db <= 0) {
        const k = da / (da - db);
        hits.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
      }
    }
    if (hits.length < 2) return null;
    // krajnje točke duž površine
    hits.sort((p1, p2) => p1[0] * gy - p1[1] * gx - (p2[0] * gy - p2[1] * gx));
    return [hits[0], hits[hits.length - 1]];
  };
  const source = (q: Placed): Pt => {
    const e = surfaceEnds(q);
    const sh = q.wine.shape;
    if (!e) return toScreen(q, 0, sh.bowlY - 3);
    // (rub površine bliži rubu čaše; malo unutra od stijenke)
    const p = e[0][1] < e[1][1] ? e[0] : e[1];
    return toScreen(q, p[0] * 0.88, p[1] + 1.5);
  };
  const landing = (q: Placed): Pt => {
    const e = surfaceEnds(q);
    const sh = q.wine.shape;
    if (!e) return toScreen(q, 0, sh.bowlY - 3);
    return toScreen(q, (e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2);
  };
  // spoj rubova dviju čaša (sredina karte): kap uvijek ide kroz njega, pa nikad ne izlazi iz čaša
  const junction = (): Pt => [w / 2, h / 2];
  const paint = (g: CanvasRenderingContext2D, q: Placed, t: number, dt: number) => {
    g.save();
    if (q === up) {
      g.translate(w / 2, h / 2);
      g.rotate(Math.PI);
      g.translate(-w / 2, -h / 2);
    }
    g.save();
    g.translate(q.fx, q.fy);
    g.rotate(q.rot);
    g.scale(q.S, q.S);
    if (q.wine.amount > UNIT * 0.3) drawWine(g, q.wine, fill, edge, t, 1, q.S);
    drawGlass(g, q.wine.shape, 0.9, q.S);
    g.restore();
    if (pick.style.fizz && q.wine.amount > total * 0.15) bubbles(g, q, t, dt);
    g.restore();
  };
  return {
    kind: pick.kind,
    wine: pick.style.id,
    draw(g, _w, _h, t, _tilt, dt) {
      g.clearRect(0, 0, w, h);
      // vino u svakoj čaši: prati nagib i pokret mobitela, uvijek uz dno svoje čaše
      const roll = (readFullRoll() * Math.PI) / 180;
      const raw = (readFullRollRaw() * Math.PI) / 180;
      const rate = (readRollRate() * Math.PI) / 180;
      const acc = readAccel();
      const sub = Math.max(1, Math.ceil(dt / 0.017));
      for (let q = 0; q < sub; q++) {
        stepWine(low.wine, roll, dt / sub, 1.5, 0, rate, raw, acc.x, acc.z);
        stepWine(up.wine, roll, dt / sub, 1.5, 0, rate, raw, -acc.x, acc.z);
      }
      // pješčani sat: odmor (puna čaša se njiše), pa kap po kap u drugu čašu
      if (rest > 0) rest -= dt;
      else if (src.wine.amount > UNIT * 0.5) {
        clock += dt;
        bead = Math.min(1, clock / EVERY);
        if (clock >= EVERY) {
          clock = 0;
          bead = 0;
          const amt = Math.min(UNIT, src.wine.amount);
          src.wine.amount -= amt;
          flying.push({ from: src, to: dst, k: 0, v: 0 });
        }
      } else if (!flying.length) {
        // sve je preteklo: uloge se zamijene, puna čaša odmara pa kreće natrag
        src.wine.amount = 0;
        const t0 = src;
        src = dst;
        dst = t0;
        rest = REST;
        clock = 0;
        bead = 0;
        tears = Math.random() < 0.5;
      }
      paint(g, low, t, dt);
      paint(g, up, t, dt);
      // kapi: skupljanje na površini, pa let kroz sredinu sve brže prema drugoj čaši
      g.fillStyle = fill;
      if (rest <= 0 && src.wine.amount > UNIT * 0.5 && bead > 0) {
        const [x, y] = source(src);
        const dir = src === low ? -1 : 1;
        const r = 1.8 + 2.1 * bead;
        g.beginPath();
        g.ellipse(x, y + dir * r * 0.9, r * 0.85, r * (1 + 0.5 * bead), 0, 0, Math.PI * 2);
        g.fill();
      }
      const next: Fly[] = [];
      for (const f of flying) {
        // put: s ruba vina do spoja rubova, pa do površine vina druge čaše
        const [ax, ay] = source(f.from);
        const [jx, jy] = junction();
        const [bx, by] = landing(f.to);
        const l1 = Math.hypot(jx - ax, jy - ay);
        const l2 = Math.hypot(bx - jx, by - jy);
        const len = l1 + l2 || 1;
        f.v += 36 * dt;
        f.k += (f.v * dt) / len;
        const along = f.k * len;
        const first = along < l1;
        const x0 = first ? ax : jx;
        const y0 = first ? ay : jy;
        const x1 = first ? jx : bx;
        const y1 = first ? jy : by;
        const seg = (first ? l1 : l2) || 1;
        const kk = first ? along / seg : (along - l1) / seg;
        if (f.k >= 1) {
          f.to.wine.amount = Math.min(total, f.to.wine.amount + UNIT);
          // pljusak: sitni val u sredini površine
          const n = f.to.wine.wv.length;
          f.to.wine.wv[Math.floor(n / 2)] += 2.2;
          // ponekad se u čaši koja se puni pokažu tragovi suza (sloj na stijenci koji se cijedi)
          const share = f.to.wine.amount / total;
          if (tears && share > 0.35) {
            tears = false;
            const toRim = Math.max(0, f.to.wine.c - f.to.wine.shape.rimY - 3);
            wetWall(f.to.wine, toRim * 0.55);
          }
          continue;
        }
        next.push(f);
        const x = x0 + (x1 - x0) * kk;
        const y = y0 + (y1 - y0) * kk;
        const ux = (x1 - x0) / seg;
        const uy = (y1 - y0) / seg;
        // kap s repom prema mjestu odakle je pala (veća kap)
        const r = 3.1;
        const tail = Math.min(9, 2 + f.v * 0.012);
        g.beginPath();
        g.moveTo(x - ux * tail - uy * 0.01, y - uy * tail + ux * 0.01);
        g.quadraticCurveTo(x - uy * r * 1.1, y + ux * r * 1.1, x + ux * r, y + uy * r);
        g.quadraticCurveTo(x + uy * r * 1.1, y - ux * r * 1.1, x - ux * tail, y - uy * tail);
        g.fill();
      }
      flying = next;
    },
  };
}

/** Pozadina za Traži: čaša odabrana za ovo otvaranje aplikacije (`instant` za stranice otvorene iznad kartica). */
export function traziScene(w: number, h: number, dpr: number, instant = false): Scene {
  return oneGlass(w, h, dpr, instant);
}
