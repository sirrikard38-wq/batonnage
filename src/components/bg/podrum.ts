// Podrum: kameni podrum s bačvama – to je „Moj podrum”: bačvi je otprilike koliko i analiza (1 analiza ≈ 1 bačva).
// Odstupanje do ±30 % izvuče se jednom po pokretanju aplikacije (pa je bačvi nekad više, nekad manje); dok je aplikacija
// otvorena, svaka nova analiza doda jednu bačvu, a obrisana jednu odnese. Bez analiza podrum je prazan: samo zid sa
// svodovima i stupovi sa svijećama.
// Bačve se slažu uvijek istim redom, kao da se podrum gradi: po dvije, po tri, u piramide i u velike redove, između
// skupina stupovi sa svijećama; svaka nova bačva dođe na kraj, a skupina se puni odozdo. Podrum je dugačak koliko
// treba (najmanje malo više od ekrana): nakon zadnje bačve ide još prazan dio do idućeg stupa i tu se podrum nastavlja
// svojim početkom, pa se vožnjom ukrug isti komad ponavlja bez šava – s malo bačvi taj se ekran stalno ponavlja, s puno
// njih podrum je dugačak (najviše ~9000 px; iznad toga se ponavlja taj najdulji komad). Bez natpisa i bez boca.
// Nova bačva dođe dok se podrum ne vidi (skrivena kartica se jednom iscrta, `stale`); dok se gleda, ništa se ne mijenja.
// Okret mobitela kao volana (samo ta os) vozi kroz podrum, polako i glatko. Stražnji zid sa svodovima ide sporije (dubina).
import { userBusy } from '../../logic/idle';
import { useApp } from '../../store';
import { layer, rnd, Scene } from './common';

/** Glava bačve gledana sprijeda (bačva leži na boku). */
function barrel(g: CanvasRenderingContext2D, cx: number, cy: number, rad: number, tone: number) {
  // sjena na podu ili bačvi ispod
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.beginPath();
  g.ellipse(cx + rad * 0.08, cy + rad * 0.95, rad * 0.95, rad * 0.16, 0, 0, Math.PI * 2);
  g.fill();
  const c0 = `rgb(${Math.round(84 * tone)},${Math.round(50 * tone)},${Math.round(32 * tone)})`;
  const c1 = `rgb(${Math.round(36 * tone)},${Math.round(20 * tone)},${Math.round(14 * tone)})`;
  const grd = g.createRadialGradient(cx - rad * 0.32, cy - rad * 0.34, 2, cx, cy, rad);
  grd.addColorStop(0, c0);
  grd.addColorStop(1, c1);
  g.beginPath();
  g.arc(cx, cy, rad, 0, Math.PI * 2);
  g.fillStyle = grd;
  g.fill();
  // daske dna bačve
  g.save();
  g.beginPath();
  g.arc(cx, cy, rad * 0.84, 0, Math.PI * 2);
  g.clip();
  g.strokeStyle = 'rgba(0,0,0,.32)';
  g.lineWidth = 1;
  for (let k = -4; k <= 4; k++) {
    g.beginPath();
    g.moveTo(cx + k * rad * 0.2, cy - rad);
    g.lineTo(cx + k * rad * 0.2, cy + rad);
    g.stroke();
  }
  g.restore();
  // obruč i rub
  g.strokeStyle = 'rgba(22,14,10,.95)';
  g.lineWidth = rad * 0.1;
  g.beginPath();
  g.arc(cx, cy, rad * 0.95, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = 'rgba(140,116,92,.45)';
  g.lineWidth = 1.4;
  [0.84, 0.99].forEach((k) => {
    g.beginPath();
    g.arc(cx, cy, rad * k, 0, Math.PI * 2);
    g.stroke();
  });
  // odsjaj svijeće na obruču
  g.strokeStyle = 'rgba(255,210,150,.22)';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(cx, cy, rad * 0.95, Math.PI * 1.1, Math.PI * 1.45);
  g.stroke();
  // čep
  g.fillStyle = '#120a08';
  g.beginPath();
  g.arc(cx, cy + rad * 0.38, rad * 0.08, 0, Math.PI * 2);
  g.fill();
}

// --- koliko bačvi ---
// Odstupanje (0,7–1,3) se izvuče jednom po pokretanju; broj bačvi pri prvom brojanju analiza je „sidro”, a od njega
// svaka analiza više ili manje znači jednu bačvu više ili manje (uvijek unutar ±30 % broja analiza).
const LUCK = 0.7 + Math.random() * 0.6;
let anchor: [number, number] | null = null;
function barrelsFor(n: number): number {
  if (n <= 0) return 0;
  if (!anchor) anchor = [n, Math.max(1, Math.round(n * LUCK))];
  const b = anchor[1] + n - anchor[0];
  return Math.max(Math.max(1, Math.round(n * 0.7)), Math.min(Math.round(n * 1.3), b));
}
/** Broj analiza u Mom podrumu. */
const reviews = () => useApp.getState().myReviews.length;
/** Jesu li spremljene analize već učitane (pri pokretanju mogu stići i nakon prvog crtanja). */
const loaded = () => useApp.persist?.hasHydrated() ?? true;

// sve bačve su iste veličine; nacrtane su jednom (u nekoliko nijansi drva) i samo se lijepe na mjesto
const RAD = 31;
const TONES = 10;
const SO = 34; // središte bačve u njezinoj sličici
let barrels: HTMLCanvasElement[] | null = null;
function barrelImages(): HTMLCanvasElement[] {
  if (!barrels) {
    barrels = Array.from({ length: TONES }, (_, k) => {
      const [c, g] = layer(SO * 2, SO * 2 + 4, 1);
      barrel(g, SO, SO, RAD, 0.82 + ((k + 0.5) / TONES) * 0.36);
      return c;
    });
  }
  return barrels;
}

// stražnji zid ovisi samo o veličini ekrana: isti se koristi u svim podrumima te veličine (kartica, akademija, kviz)
const WK = 0.6;
let walls: { w: number; h: number; c: HTMLCanvasElement }[] = [];
function wallImage(w: number, h: number, floor: number): HTMLCanvasElement {
  const hit = walls.find((x) => x.w === w && x.h === h);
  if (hit) return hit.c;
  const r = rnd(3);
  const WW = Math.round(Math.min(w * 10, 9000) * WK);
  const [wall, wg] = layer(WW, h, 1);
  const bgr = wg.createLinearGradient(0, 0, 0, h);
  bgr.addColorStop(0, '#140d0b');
  bgr.addColorStop(0.7, '#0f0a09');
  bgr.addColorStop(1, '#090606');
  wg.fillStyle = bgr;
  wg.fillRect(0, 0, WW, h);
  wg.strokeStyle = 'rgba(255,236,210,.045)';
  wg.lineWidth = 1;
  for (let y = 0, row = 0; y < floor; y += 20, row++) for (let x = (row % 2) * 21; x < WW; x += 42) wg.strokeRect(x + (r() - 0.5) * 2, y, 42, 20);
  const nArch = Math.max(3, Math.round(WW / 360));
  const aw = WW / nArch;
  for (let i = 0; i < nArch; i++) {
    const cx = aw * (i + 0.5);
    const inner = wg.createRadialGradient(cx, floor * 0.55, 10, cx, floor * 0.55, aw * 0.6);
    inner.addColorStop(0, 'rgba(0,0,0,.55)');
    inner.addColorStop(1, 'rgba(0,0,0,0)');
    wg.fillStyle = inner;
    wg.beginPath();
    wg.ellipse(cx, floor * 0.62, aw * 0.42, floor * 0.5, 0, Math.PI, 0);
    wg.lineTo(cx + aw * 0.42, floor);
    wg.lineTo(cx - aw * 0.42, floor);
    wg.closePath();
    wg.fill();
    wg.strokeStyle = 'rgba(255,225,190,.08)';
    wg.lineWidth = 9;
    wg.beginPath();
    wg.ellipse(cx, floor * 0.62, aw * 0.46, floor * 0.54, 0, Math.PI, 0);
    wg.stroke();
    // kameni klinovi luka
    wg.strokeStyle = 'rgba(0,0,0,.35)';
    wg.lineWidth = 1;
    for (let k = 1; k < 14; k++) {
      const a = Math.PI + (k / 14) * Math.PI;
      wg.beginPath();
      wg.moveTo(cx + Math.cos(a) * aw * 0.42, floor * 0.62 + Math.sin(a) * floor * 0.5);
      wg.lineTo(cx + Math.cos(a) * aw * 0.5, floor * 0.62 + Math.sin(a) * floor * 0.58);
      wg.stroke();
    }
  }
  // (pamte se dvije zadnje veličine: kartica i stranica iznad nje mogu biti različito visoke)
  walls = [{ w, h, c: wall }, ...walls].slice(0, 2);
  return wall;
}

/** Bačva na svom mjestu (y od vrha ekrana), nijansa i drvo ispod nje (greda reda ili podložak) – crta se prije nje. */
type Barrel = { x: number; y: number; k: number; u?: [number, number, number, number, string] };
/** Mjesto u podrumu: stup (sa svijećom, faza treperenja) ili skupina bačava (puni se redom: odozdo, slijeva). */
type Slot = { x: number; flame?: number; b: Barrel[] };
/** Komad podruma koji se ponavlja: duljina (počinje stupom, završava pred stupom), mjesta u njemu, bačve po mjestu. */
type Piece = { L: number; slots: number; take: number[]; n: number };

const PILLAR = 34;
const MAXW = 9000;

/** Raspored podruma: beskonačan niz mjesta, uvijek isti (podrum se gradi redom, ništa se ne premješta). */
function planner(floor: number) {
  const r = rnd(5);
  const rt = rnd(11);
  const rf = rnd(17);
  const slots: Slot[] = [];
  let x = 0;
  let sinceP = 0;
  const pillar = () => {
    slots.push({ x, flame: rf() * 6.28, b: [] });
    x += PILLAR + 22;
    sinceP = 0;
  };
  pillar();
  const more = () => {
    const kind = r();
    if (sinceP >= 2 && r() < 0.6) return pillar();
    const b: Barrel[] = [];
    const add = (cx: number, cy: number, u?: Barrel['u']) => b.push({ x: cx, y: cy, k: Math.floor(rt() * TONES), u });
    let gw: number;
    if (kind < 0.46) {
      // po dvije ili po tri, u dva ili tri reda; ispod svakog reda drvena greda
      const cols = 2 + Math.floor(r() * 2);
      const rows = kind < 0.24 ? 2 : 3;
      gw = cols * RAD * 2.04;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) add(x + RAD + i * RAD * 2.04, floor - RAD - 5 - j * RAD * 2 * 0.98, i ? undefined : [x - 4, floor - j * RAD * 2 * 0.98 - 5, gw + 8, 5, '#24170f']);
    } else if (kind < 0.7) {
      // piramida
      const base = 3 + Math.floor(r() * 2);
      gw = base * RAD * 2.02;
      for (let k = 0; k < base; k++) for (let i = 0; i < base - k; i++) add(x + RAD + k * RAD + i * RAD * 2.02, floor - RAD - k * RAD * 1.74);
    } else {
      // veliki red, svaka bačva na svom podlošku
      const n = 3 + Math.floor(r() * 2);
      gw = n * RAD * 2.1;
      for (let i = 0; i < n; i++) {
        const cx = x + RAD + i * RAD * 2.1;
        add(cx, floor - RAD - 8, [cx - RAD * 0.7, floor - 10, RAD * 1.4, 10, '#2a1a10']);
      }
    }
    slots.push({ x, b });
    x = Math.round(x + gw + 18 + r() * 26);
    sinceP++;
  };
  /** Komad podruma za `want` bačvi: do prvog stupa iza zadnje bačve, a najmanje `min` dug (i najviše MAXW). */
  const piece = (want: number, min: number): Piece => {
    const take: number[] = [];
    let placed = 0;
    let lastP = 0;
    for (let i = 0; ; i++) {
      while (i >= slots.length) more();
      const s = slots[i];
      if (s.flame !== undefined && i > 0) {
        if (s.x > MAXW) return cut(take, lastP || s.x);
        if (placed >= want && s.x >= min) return cut(take, s.x);
        lastP = s.x;
      }
      const t = Math.min(want - placed, s.b.length);
      take.push(t);
      placed += t;
    }
  };
  const cut = (take: number[], L: number): Piece => {
    let k = 0;
    while (k < take.length && slots[k].x < L) k++;
    const t = take.slice(0, k);
    return { L, slots: k, take: t, n: t.reduce((a, b) => a + b, 0) };
  };
  return { slots, piece };
}

export function podrum(w: number, h: number): Scene {
  const T0 = performance.now();
  const floor = Math.round(h * 0.9);

  // --- stražnji zid: svodovi i kamen (ide sporije od bačava, ima svoj krug) ---
  const wall = wallImage(w, h, floor);
  const WW = wall.width;

  // --- pod: kameni red ploča, ide s bačvama ---
  const FT = 56 * (Math.ceil(w / 56) + 2);
  const [pod, pg] = layer(FT, h - floor, 1);
  const fl = pg.createLinearGradient(0, 0, 0, h - floor);
  fl.addColorStop(0, '#120c0a');
  fl.addColorStop(1, '#070505');
  pg.fillStyle = fl;
  pg.fillRect(0, 0, FT, h - floor);
  pg.strokeStyle = 'rgba(255,230,200,.05)';
  for (let x = 0; x <= FT; x += 56) {
    pg.beginPath();
    pg.moveTo(x, 0);
    pg.lineTo(x - 18, h - floor);
    pg.stroke();
  }

  // --- stup sa svijećnjakom (jedan, lijepi se gdje treba) ---
  const candleY = Math.round(h * 0.42);
  const [pil, ig] = layer(PILLAR, floor, 1);
  const ipg = ig.createLinearGradient(0, 0, PILLAR, 0);
  ipg.addColorStop(0, '#2a1f1a');
  ipg.addColorStop(0.5, '#3a2c24');
  ipg.addColorStop(1, '#1c1411');
  ig.fillStyle = ipg;
  ig.fillRect(0, 0, PILLAR, floor);
  ig.strokeStyle = 'rgba(0,0,0,.4)';
  ig.lineWidth = 2;
  for (let y = 14; y < floor; y += 26) {
    ig.beginPath();
    ig.moveTo(0, y);
    ig.lineTo(PILLAR, y);
    ig.stroke();
  }
  ig.fillStyle = '#1a1210';
  ig.fillRect(PILLAR / 2 - 9, candleY + 16, 18, 4);
  ig.fillStyle = '#e8dcc0';
  ig.fillRect(PILLAR / 2 - 3, candleY, 6, 16);

  // --- bačve: traka uz pod (od vrha najviše piramide do poda), duga kao komad podruma ---
  const top = floor - 232;
  const BH = 242;
  const plan = planner(floor);
  const sprites = barrelImages();
  const min = w + 80;
  let piece = plan.piece(0, min);
  let band: HTMLCanvasElement | null = null;
  let built = -1;
  let early = !loaded();
  /** Složi komad podruma za `want` bačvi (traka s bačvama; stupovi i svijeće se crtaju u svakoj sličici). */
  const build = (want: number) => {
    const T1 = performance.now();
    const next = plan.piece(want, min);
    built = want;
    // (iznad najduljeg komada nova analiza ništa ne mijenja)
    if (band && next.L === piece.L && next.n === piece.n) return;
    piece = next;
    let bg: CanvasRenderingContext2D;
    if (band && band.width === piece.L) {
      bg = band.getContext('2d') as CanvasRenderingContext2D;
      bg.clearRect(0, 0, band.width, BH);
    } else [band, bg] = layer(piece.L, BH, 1);
    for (let i = 0; i < piece.slots; i++) {
      const s = plan.slots[i];
      for (let j = 0; j < piece.take[i]; j++) {
        const b = s.b[j];
        if (b.u) {
          bg.fillStyle = b.u[4];
          bg.fillRect(b.u[0], b.u[1] - top, b.u[2], b.u[3]);
        }
        bg.drawImage(sprites[b.k], Math.round(b.x) - SO, Math.round(b.y) - SO - top);
      }
    }
    if (process.env.EXPO_PUBLIC_STRESS === '1') stress(T1, 'komad');
  };

  const [shade, sg] = layer(w, h, 1);
  // cijeli podrum malo prigušen, da slova na njemu budu čitljiva
  sg.fillStyle = 'rgba(0,0,0,.22)';
  sg.fillRect(0, 0, w, h);
  const vg = sg.createRadialGradient(w * 0.5, h * 0.55, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,.6)');
  sg.fillStyle = vg;
  sg.fillRect(0, 0, w, h);

  // svjetlo svijeće (radijalni prijelaz) nacrtano jednom
  const [glow, gl] = layer(340, 340, 1);
  const lg = gl.createRadialGradient(170, 170, 2, 170, 170, 170);
  lg.addColorStop(0, 'rgba(255,180,100,.26)');
  lg.addColorStop(0.45, 'rgba(255,140,70,.08)');
  lg.addColorStop(1, 'rgba(0,0,0,0)');
  gl.fillStyle = lg;
  gl.fillRect(0, 0, 340, 340);

  // samo za mjerenje (testna gradnja): koliko je trajalo slaganje i koliko je bačvi nacrtano
  const stress = (t0: number, what: string) => {
    const t1 = performance.now();
    // (crtanje se dovrši preko sličice 1 × 1 iz svakog platna – čitanje samih platna usporilo bi ih)
    const [, fg] = layer(1, 1, 1);
    [wall, pod, pil, band, shade, glow].forEach((c) => c && fg.drawImage(c, 0, 0, 1, 1, 0, 0, 1, 1));
    fg.getImageData(0, 0, 1, 1);
    const W = window as unknown as { __podrum?: object[] };
    (W.__podrum = W.__podrum || []).push({ what, ms: t1 - t0, msFlush: performance.now() - t0, barrels: piece.n, piece: piece.L, want: built, reviews: reviews(), luck: LUCK, w, h });
  };

  build(barrelsFor(reviews()));
  if (process.env.EXPO_PUBLIC_STRESS === '1') stress(T0, 'scena');

  /** Nacrtaj sliku (širine `total`, ponavlja se) od odmaka `o`, preko cijele širine ekrana. */
  const strip = (g: CanvasRenderingContext2D, img: HTMLCanvasElement, total: number, hh: number, o: number, y: number) => {
    let sx = ((o % total) + total) % total;
    for (let dx = 0; dx < w - 0.01; ) {
      const n = Math.min(w - dx, total - sx);
      g.drawImage(img, sx, 0, n, hh, dx, y, n, hh);
      dx += n;
      sx = 0;
    }
  };

  let off = piece.L * 0.02;
  let woff = off * WK;
  let foff = off % 56;
  let vel = 0;
  let pendingAt = 0;
  const dr = rnd(23);
  // (testna gradnja: skripte mogu postaviti pogled na zadano mjesto u podrumu)
  if (process.env.EXPO_PUBLIC_STRESS === '1') {
    (window as unknown as Record<string, unknown>).__podrumGo = (x: number) => {
      off = ((x % piece.L) + piece.L) % piece.L;
      woff = (off * WK) % WW;
      foff = off % 56;
      return { L: piece.L, n: piece.n, pillars: plan.slots.slice(0, piece.slots).filter((s) => s.flame !== undefined).map((s) => s.x) };
    };
  }
  const dust = Array.from({ length: 40 }, () => ({ x: dr() * w, y: dr() * h, v: 2 + dr() * 4, p: dr() * 6 }));
  return {
    // skrivena scena: ima li nova (ili obrisana) bačva – tada je LiveBackground jednom iscrta dok se ne vidi
    // (pola sekunde nakon promjene – stranica otvorena iznad podruma tada ga je već sasvim prekrila – i ne usred dodira)
    stale() {
      if (barrelsFor(reviews()) === built) {
        pendingAt = 0;
        return false;
      }
      const now = performance.now();
      if (!pendingAt) pendingAt = now;
      return now - pendingAt > 500 && !userBusy();
    },
    draw(g, _w, _h, t, tilt, dt) {
      // nove bačve: dok se podrum ne vidi (sličica bez pomaka – priprema ili skriveno iscrtavanje) ili dok
      // spremljene analize tek stižu (pri pokretanju)
      if (dt === 0 || early) {
        if (early) early = !loaded();
        const want = barrelsFor(reviews());
        if (want !== built) build(want);
      }
      const L = piece.L;
      // okret mobitela kao volana vozi kroz podrum: mali okret (do 8°) ništa, pa sve brže, najviše oko 13 %
      // ekrana u sekundi (dvaput po 40 % sporije nego prije); brzina se mijenja polako i glatko
      const DEAD = 8;
      const a = Math.abs(tilt) <= DEAD ? 0 : Math.min(1, (Math.abs(tilt) - DEAD) / 30);
      const target = Math.sign(tilt) * a * a * w * 0.1296;
      vel += (target - vel) * (1 - Math.exp(-dt / 0.9));
      off = (((off + vel * dt) % L) + L) % L;
      woff = (((woff + vel * dt * WK) % WW) + WW) % WW;
      foff = (((foff + vel * dt) % 56) + 56) % 56;
      strip(g, wall, WW, h, woff, 0);
      g.drawImage(pod, -foff, floor);
      // stupovi (komad je uvijek širi od ekrana, pa se svaki vidi najviše jednom)
      for (let i = 0; i < piece.slots; i++) {
        const s = plan.slots[i];
        if (s.flame === undefined) continue;
        const x = (((s.x - off) % L) + L) % L;
        if (x < w) g.drawImage(pil, x, 0);
        else if (x - L > -PILLAR) g.drawImage(pil, x - L, 0);
      }
      if (band && piece.n) strip(g, band, L, BH, off, top);
      // svijeće: plamen i toplo svjetlo (samo one koje se vide)
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < piece.slots; i++) {
        const s = plan.slots[i];
        if (s.flame === undefined) continue;
        const f = 0.85 + Math.sin(t * 9 + s.flame) * 0.06 + Math.sin(t * 23 + s.flame) * 0.04;
        for (let cx = ((((s.x + PILLAR / 2 - off) % L) + L) % L) - L; cx < w + 170; cx += L) {
          if (cx < -170) continue;
          // toplo svjetlo je jednom nacrtani krug; svaku sličicu samo se ponovi (jeftino)
          g.globalAlpha = f;
          g.drawImage(glow, cx - 170, candleY - 170, 340, 340);
          g.globalAlpha = 1;
          g.fillStyle = `rgba(255,212,130,${0.9 * f})`;
          g.beginPath();
          g.ellipse(cx, candleY - 5, 2.6 * f, 6 * f, 0, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.globalCompositeOperation = 'source-over';
      for (const d of dust) {
        d.y -= d.v * dt;
        d.x += Math.sin(t + d.p) * 0.2 - vel * dt * 0.15;
        if (d.y < 0) {
          d.y = h;
          d.x = dr() * w;
        }
        if (d.x < 0) d.x += w;
        if (d.x > w) d.x -= w;
        g.fillStyle = 'rgba(255,220,170,.28)';
        g.fillRect(d.x, d.y, 1.3, 1.3);
      }
      g.drawImage(shade, 0, 0, w, h);
    },
  };
}
