// Ocjena vina vadičepom ili čepom (vlasnik, 31. 12. 2026.: sedam lajkanih verzija, pri svakom otvaranju prozora za spremanje
// jedna nasumično): krilati i konobarski vadičep pokreću se samo za ručku sa strane, a kod ostalih se povuče sam čep.
// Ocjena je u stotinkama 0–500. Crta se samo dok se nešto miče.
import { mix } from '../../theme';

export const CORKS = ['krilati', 'konobarski', 'dugi', 'pet', 'pjenusac', 'pera', 'spirala'] as const;
export type CorkId = (typeof CORKS)[number];
/** `panel`: boja prozora ispod slike; `wine`: boja vina koje se ocjenjuje; `k`: veličina slova iz postavki. */
export type CorkLook = { panel: string; wine: string; k: number };
export type Cork = { look: (l: CorkLook) => void; stop: () => void };

type G = CanvasRenderingContext2D;
type P = { x: number; y: number };
type Rig = {
  /** Predmet koji se hvata: prst izvan njega lista prozor. */
  hit: (p: P) => boolean;
  down?: (p: P) => void;
  move: (p: P) => void;
  up?: (lost: boolean) => void;
  /** Vlastito gibanje (pjena, njihanje); vraća true dok traje. */
  step?: (dt: number) => boolean;
  /** Ocjena promijenjena tipkom. */
  changed?: () => void;
  draw: (g: G) => void;
};
type Tool = {
  /** v = ocjena, s = ono što se vidi (ide za ocjenom kao na opruzi). */
  v: number;
  s: number;
  vel: number;
  t: number;
  held: boolean;
  look: CorkLook;
  /** Jedinica crteža u jednom pikselu ekrana (slova su uvijek jednako velika). */
  u: number;
  set: (n: number) => void;
};

/** Izrez crteža: lijevo, vrh, visina (širina je uvijek W). */
const W = 300;
const BOX: Record<CorkId, [number, number, number]> = {
  krilati: [0, 10, 284],
  konobarski: [-49, 34, 260],
  dugi: [0, 14, 282],
  pet: [0, 52, 240],
  pjenusac: [0, 6, 290],
  pera: [0, 26, 268],
  spirala: [12, 80, 174]
};
/** Omjer visine i širine slike. */
export const corkRatio = (id: CorkId): number => BOX[id][2] / W;
/** Koji vadičep ili čep: svaki ima jednaku šansu. */
export function pickCork(): CorkId {
  const only = process.env.EXPO_PUBLIC_STRESS === '1' && (window as unknown as { __cep?: CorkId }).__cep;
  return only || CORKS[Math.floor(Math.random() * CORKS.length)];
}

const INK = '#F5EDE6';
const GOLD = '#F0C27B';
const MUTE = '#D2C5CD';
const WOOD = '#5A2A38';
const STEEL = '#A79CA6';
const DARK = '#2A1826';
const BURNT = '#34140A';
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const still = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ink = (a: number) => `rgba(245,237,230,${a})`;
const gold = (a: number) => `rgba(240,194,123,${a})`;
const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};
const upAng = (p: P, x: number, y: number) => Math.atan2(y - p.y, p.x - x) / RAD;
const turnBy = (a: number, b: number) => {
  const d = a - b;
  return d > 180 ? d - 360 : d < -180 ? d + 360 : d;
};
/** Udaljenost točke od dužine. */
function away(p: P, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const t = clamp(((p.x - ax) * dx + (p.y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
  return Math.hypot(p.x - ax - dx * t, p.y - ay - dy * t);
}

/* ---- crtanje ---- */
function vgrad(g: G, y0: number, y1: number, a: string, b: string) {
  const r = g.createLinearGradient(0, y0, 0, y1);
  r.addColorStop(0, a);
  r.addColorStop(1, b);
  return r;
}
function line(g: G, pts: number[], col: string = INK, w = 1.4) {
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.strokeStyle = col;
  g.lineWidth = w;
  g.stroke();
}
function dot(g: G, x: number, y: number, r: number, col: string | CanvasGradient) {
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
  g.fillStyle = col;
  g.fill();
}
function ring(g: G, x: number, y: number, r: number, col: string, w = 1.4) {
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, TAU);
  g.strokeStyle = col;
  g.lineWidth = w;
  g.stroke();
}
function spot(g: G, x: number, y: number, rx: number, ry: number, fill: string) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, TAU);
  g.fillStyle = fill;
  g.fill();
}
function rrect(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function paint(g: G, fill: string | CanvasGradient, col: string, w: number) {
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = col;
  g.lineWidth = w;
  g.stroke();
}
/** Broj ljestvice (Manrope) ili urezan broj (DM Serif Display); `size` je veličina na ekranu, `max` najveća u crtežu. */
function num(g: G, w: Tool, s: number, x: number, y: number, col: string, size: number, serif = false, max = Infinity) {
  const px = Math.min(max, size * w.look.k * w.u);
  g.font = serif ? `${px}px "DM Serif Display", Georgia, serif` : `600 ${px}px Manrope, system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = col;
  g.fillText(String(s), x, y);
}
const deep = (c: string) => mix(c, '#0C0409', 0.5);
/** Grlić boce; `wine`: na dnu se vidi vino. */
function neck(g: G, cx: number, mouth: number, end: number, hw: number, wine?: string) {
  const left = () => {
    g.moveTo(cx - hw, mouth);
    g.lineTo(cx - hw, end - 40);
    g.bezierCurveTo(cx - hw, end - 14, cx - hw * 2.3, end - 20, cx - hw * 2.4, end);
  };
  g.save();
  g.beginPath();
  left();
  g.lineTo(cx + hw * 2.4, end);
  g.bezierCurveTo(cx + hw * 2.3, end - 20, cx + hw, end - 14, cx + hw, end - 40);
  g.lineTo(cx + hw, mouth);
  g.clip();
  g.fillStyle = ink(0.05);
  g.fillRect(cx - 90, mouth, 180, end - mouth);
  if (wine) {
    g.fillStyle = vgrad(g, end - 18, end, wine, deep(wine));
    g.fillRect(cx - 90, end - 16, 180, 20);
  }
  g.restore();
  g.beginPath();
  left();
  g.moveTo(cx + hw, mouth);
  g.lineTo(cx + hw, end - 40);
  g.bezierCurveTo(cx + hw, end - 14, cx + hw * 2.3, end - 20, cx + hw * 2.4, end);
  g.strokeStyle = INK;
  g.lineWidth = 1.6;
  g.stroke();
  rrect(g, cx - hw - 3, mouth, hw * 2 + 6, 8, 3.5);
  g.lineWidth = 1.4;
  g.stroke();
}
function cork(g: G, cx: number, top: number, hw: number, len: number) {
  const c = g.createLinearGradient(cx - hw, 0, cx + hw, 0);
  c.addColorStop(0, '#A9764C');
  c.addColorStop(0.35, '#D3A677');
  c.addColorStop(1, '#9A683F');
  rrect(g, cx - hw, top, hw * 2, len, Math.min(5, hw / 3));
  paint(g, c, INK, 1.2);
  const n = Math.round((hw * len) / 60);
  for (let i = 0; i < n; i++) spot(g, cx - hw + 3 + rnd(i) * (hw * 2 - 6), top + 4 + rnd(i + 50.5) * (len - 8), 0.8 + (i % 3) * 0.5, 0.6 + (i % 2) * 0.3, 'rgba(84,46,24,.6)');
}
function worm(g: G, cx: number, y0: number, y1: number, r: number) {
  g.beginPath();
  for (let y = y0; y <= y1; y += 1.2) g.lineTo(cx + Math.sin(((y - y0) / 13) * TAU) * r * clamp((y1 - y) / 8, 0.1, 1), y);
  g.strokeStyle = DARK;
  g.lineWidth = 4;
  g.stroke();
  g.strokeStyle = INK;
  g.lineWidth = 1.7;
  g.stroke();
}
function grip(g: G, x: number, y: number, w: number, h: number) {
  rrect(g, x - w / 2, y - h / 2, w, h, h / 2);
  paint(g, WOOD, GOLD, 1.5);
}
/** Ljestvica 0–5: 51 crtica, svaka deseta je cijela ocjena; `at(u)` vraća točku i smjer prema van. */
function scale(g: G, w: Tool, at: (u: number) => [number, number, number, number], far: number, long: number, short: number) {
  // (i najveća slova na najužem zaslonu: brojke se ne smiju dodirnuti)
  const [ax, ay] = at(0);
  const [bx, by] = at(0.2);
  const max = Math.hypot(bx - ax, by - ay) * 0.95;
  for (let i = 0; i <= 50; i++) {
    const [x, y, nx, ny] = at(i / 50);
    const big = i % 10 === 0;
    const on = i * 10 <= w.s + 0.5;
    const e = big ? long : short;
    line(g, [x, y, x + nx * e, y + ny * e], on ? GOLD : ink(big ? 0.6 : 0.25), big ? 1.6 : 1);
    if (big) num(g, w, i / 10, x + nx * far, y + ny * far, on ? GOLD : MUTE, 13, false, max);
  }
}

/* ---- 1. krilati vadičep: krilo se spusti, čep se digne ---- */
function wings(w: Tool): Rig {
  const CX = 150;
  const MOUTH = 206;
  const PY = 132;
  const UP = 62;
  const DN = -58;
  let side = 1;
  let a0 = 0;
  let acc = 0;
  const ang = (p: P) => upAng(side > 0 ? p : { x: 2 * CX - p.x, y: p.y }, CX + 15, PY);
  const now = () => lerp(UP, DN, clamp(w.s / 500, 0, 1));
  const arm = (p: P, q: number) => {
    const c = Math.cos(now() * RAD);
    const n = -Math.sin(now() * RAD);
    return away(p, CX + q * (15 + 22 * c), PY + 22 * n, CX + q * (15 + 98 * c), PY + 98 * n);
  };
  return {
    hit: (p) => Math.min(arm(p, -1), arm(p, 1)) < 32,
    down: (p) => {
      side = arm(p, -1) < arm(p, 1) ? -1 : 1;
      a0 = ang(p);
      acc = w.v;
    },
    move: (p) => {
      const a = ang(p);
      // (uz samu os kut ide naglo: tamo se ne broji)
      if (Math.hypot(p.x - CX - side * 15, p.y - PY) > 16) acc = clamp(acc - (turnBy(a, a0) / (UP - DN)) * 500, 0, 500);
      a0 = a;
      w.set(acc);
    },
    draw: (g) => {
      const a = now();
      const rise = clamp(w.s / 500, 0, 1) * 58;
      neck(g, CX, MOUTH, 290, 22, w.look.wine);
      scale(g, w, (u) => {
        const b = lerp(UP, DN, u) * RAD;
        return [CX + 15 + Math.cos(b) * 103, PY - Math.sin(b) * 103, Math.cos(b), -Math.sin(b)];
      }, 20, 9, 5);
      cork(g, CX, MOUTH + 6 - rise, 16, 62);
      worm(g, CX, MOUTH - 14 - rise, MOUTH + 52 - rise, 6);
      // zvono
      g.beginPath();
      g.moveTo(CX - 13, PY - 14);
      g.lineTo(CX - 13, PY + 16);
      g.bezierCurveTo(CX - 14, PY + 34, CX - 30, PY + 36, CX - 30, MOUTH + 12);
      g.lineTo(CX + 30, MOUTH + 12);
      g.bezierCurveTo(CX + 30, PY + 36, CX + 14, PY + 34, CX + 13, PY + 16);
      g.lineTo(CX + 13, PY - 14);
      g.closePath();
      paint(g, 'rgba(167,156,166,.16)', INK, 1.6);
      // zupčana letva i ručka
      const top = PY - 44 - rise;
      rrect(g, CX - 5, top, 10, 62 + rise, 2);
      paint(g, '#5B4F5B', INK, 1.1);
      for (let i = top + 8; i < PY + 16; i += 6) line(g, [CX - 5, i, CX + 5, i], ink(0.55), 1);
      grip(g, CX, top - 5, 58, 13);
      for (const q of [-1, 1]) {
        g.save();
        g.translate(CX + q * 15, PY);
        g.scale(q, 1);
        g.rotate(-a * RAD);
        g.beginPath();
        g.moveTo(0, -6);
        g.bezierCurveTo(26, -13, 50, -4, 84, -8);
        g.arc(88, 0, 9, -1.9, 1.9);
        g.bezierCurveTo(50, 7, 26, 4, 0, 7);
        g.closePath();
        paint(g, vgrad(g, -10, 10, '#CFC5CC', '#7D717C'), INK, 1.3);
        ring(g, 88, 0, 4, 'rgba(30,18,32,.7)', 1.6);
        for (let i = 0; i < 9; i++) {
          const b = (i / 9) * TAU + 0.2;
          line(g, [Math.cos(b) * 9, Math.sin(b) * 9, Math.cos(b) * 13, Math.sin(b) * 13], INK, 2.6);
        }
        dot(g, 0, 0, 10, '#6A5E69');
        ring(g, 0, 0, 10, INK, 1.3);
        dot(g, 0, 0, 2.6, GOLD);
        g.restore();
      }
    }
  };
}

/* ---- 2. konobarski vadičep: drška se podigne u luku ---- */
function waiter(w: Tool): Rig {
  const FX = 176;
  const FY = 190;
  const D = 44;
  const CX = FX - D;
  const LOW = -4;
  const HI = 68;
  let a0 = 0;
  let acc = 0;
  const ang = (p: P) => upAng({ x: 2 * FX - p.x, y: p.y }, FX, FY);
  const now = () => lerp(LOW, HI, clamp(w.s / 500, 0, 1)) * RAD;
  return {
    hit: (p) => {
      const r = now();
      return away(p, FX - Math.cos(r) * 34, FY - Math.sin(r) * 34, FX - Math.cos(r) * 124, FY - Math.sin(r) * 124) < 32;
    },
    down: (p) => {
      a0 = ang(p);
      acc = w.v;
    },
    move: (p) => {
      const a = ang(p);
      if (Math.hypot(p.x - FX, p.y - FY) > 16) acc = clamp(acc + (turnBy(a, a0) / (HI - LOW)) * 500, 0, 500);
      a0 = a;
      w.set(acc);
    },
    draw: (g) => {
      const r = now();
      const ax = FX - Math.cos(r) * D;
      const ay = FY - Math.sin(r) * D;
      const ct = 210 - (FY - Math.sin(LOW * RAD) * D - ay) * 1.12;
      neck(g, CX, 206, 290, 22, w.look.wine);
      scale(g, w, (u) => {
        const b = lerp(LOW, HI, u) * RAD;
        return [FX - Math.cos(b) * 134, FY - Math.sin(b) * 134, -Math.cos(b), -Math.sin(b)];
      }, 20, 9, 5);
      cork(g, CX, ct, 16, 62);
      worm(g, CX, ct - 6, ct + 46, 6);
      line(g, [ax, ay, CX, ct - 5], DARK, 5);
      line(g, [ax, ay, CX, ct - 5], INK, 2.4);
      // poluga s nožicom na rubu grlića
      g.beginPath();
      g.moveTo(FX - 5, FY - 3);
      g.lineTo(CX + 21, 201);
      g.lineTo(CX + 24, 211);
      g.lineTo(CX + 32, 210);
      g.lineTo(FX + 6, FY + 5);
      g.closePath();
      paint(g, STEEL, INK, 1.3);
      // tijelo
      g.save();
      g.translate(FX, FY);
      g.rotate(r);
      g.beginPath();
      g.moveTo(8, -7);
      g.bezierCurveTo(-20, -15, -60, -7, -92, -13);
      g.bezierCurveTo(-118, -17, -126, -4, -122, 4);
      g.bezierCurveTo(-112, 12, -92, 3, -70, 6);
      g.bezierCurveTo(-46, 9, -20, 8, 8, 7);
      g.closePath();
      paint(g, vgrad(g, -14, 10, '#7A3A4C', '#431C28'), GOLD, 1.5);
      line(g, [-30, -3, -104, -5], gold(0.45), 1.2);
      for (const x of [-60, -84]) dot(g, x, -1, 2.2, GOLD);
      dot(g, -D, 0, 4.5, STEEL);
      ring(g, -D, 0, 4.5, INK, 1.2);
      dot(g, 0, 0, 5.5, STEEL);
      ring(g, 0, 0, 5.5, INK, 1.3);
      g.restore();
    }
  };
}

/* ---- 4. dugi čep: izvuče se, a na rubu grlića piše ocjena ---- */
function longCork(w: Tool): Rig {
  const CX = 150;
  const MOUTH = 246;
  const L = 200;
  let y0 = 0;
  let v0 = 0;
  let sway = 0;
  let sv = 0;
  const top = () => MOUTH - (clamp(w.s, 0, 500) / 500) * L;
  return {
    hit: (p) => Math.abs(p.x - CX) < 62 && p.y > top() - 50 && p.y < MOUTH + 26,
    down: (p) => {
      y0 = p.y;
      v0 = w.v;
    },
    move: (p) => {
      w.set(v0 + ((y0 - p.y) / L) * 500);
      sv += clamp((p.x - CX) * 0.01 - sway, -0.4, 0.4);
    },
    step: (dt) => {
      if (still()) return (sway = 0) > 0;
      sv += (-90 * sway - 9 * sv) * dt;
      sway += sv * dt;
      if (w.held || Math.abs(sway) >= 0.02 || Math.abs(sv) >= 0.05) return true;
      sway = sv = 0;
      return false;
    },
    draw: (g) => {
      const y = top();
      g.save();
      g.translate(CX, MOUTH);
      g.rotate(clamp(sway, -1.5, 1.5) * 0.02);
      g.translate(-CX, -MOUTH);
      cork(g, CX, y, 21, MOUTH - y + 34);
      // užarene brojke na čepu
      for (let i = 0; i <= 50; i++) {
        const yy = y + (i / 50) * L;
        if (yy > MOUTH + 1) break;
        const big = i % 10 === 0;
        line(g, [CX - 21, yy, CX - (big ? 5 : i % 5 === 0 ? 11 : 15), yy], `rgba(52,20,8,${big ? 0.95 : 0.6})`, big ? 2 : 1);
        if (big && i) num(g, w, i / 10, CX + 8, Math.min(yy, MOUTH - 9 * w.u * w.look.k), BURNT, 19, true);
      }
      worm(g, CX, y - 12, y + Math.min(14, 2 + w.s / 12), 6);
      line(g, [CX, y - 14, CX, y - 8], INK, 3);
      grip(g, CX, y - 20, 74, 14);
      g.restore();
      // grlić ispred čepa
      g.globalAlpha = 0.62;
      g.fillStyle = w.look.panel;
      g.fillRect(CX - 26, MOUTH + 1, 52, 42);
      g.globalAlpha = 1;
      neck(g, CX, MOUTH, 292, 26);
      for (const q of [-1, 1]) {
        line(g, [CX + q * 58, MOUTH, CX + q * 33, MOUTH], GOLD, 2);
        g.beginPath();
        g.moveTo(CX + q * 33, MOUTH - 5);
        g.lineTo(CX + q * 25, MOUTH);
        g.lineTo(CX + q * 33, MOUTH + 5);
        g.fillStyle = GOLD;
        g.fill();
      }
    }
  };
}

/* ---- 5. pet boca: svaki izvučen čep je jedan bod ---- */
function five(w: Tool): Rig {
  const MOUTH = 156;
  const RISE = 64;
  const STEP = 56;
  const X0 = 38;
  let cur = 0;
  let p0: P = { x: 0, y: 0 };
  let f0 = 0;
  let moved = false;
  let was = Math.floor(w.v / 100);
  const jump = [0, 0, 0, 0, 0];
  const at = (p: P) => clamp(Math.round((p.x - X0) / STEP), 0, 4);
  const watch = () => {
    const n = Math.floor(w.v / 100);
    for (let i = was; i < n; i++) jump[i] = still() ? 0 : 0.001;
    was = n;
  };
  return {
    hit: (p) => p.y > 60 && p.y < 292,
    down: (p) => {
      cur = at(p);
      p0 = p;
      f0 = clamp((w.v - cur * 100) / 100, 0, 1);
      moved = false;
    },
    move: (p) => {
      if (!moved && Math.hypot(p.x - p0.x, p.y - p0.y) < 6) return;
      moved = true;
      const i = at(p);
      if (i !== cur) {
        f0 = i > cur ? 0 : 1;
        cur = i;
        p0 = p;
      }
      w.set(cur * 100 + clamp(f0 + (p0.y - p.y) / RISE, 0, 1) * 100);
      watch();
    },
    up: (lost) => {
      if (!moved && !lost) w.set(w.v === (cur + 1) * 100 ? cur * 100 : (cur + 1) * 100);
      watch();
    },
    changed: watch,
    step: (dt) => {
      let busy = false;
      for (let i = 0; i < 5; i++) {
        if (!jump[i]) continue;
        jump[i] += dt;
        if (jump[i] > 0.6) jump[i] = 0;
        else busy = true;
      }
      return busy;
    },
    draw: (g) => {
      for (let i = 0; i < 5; i++) {
        const x = X0 + i * STEP;
        const f = clamp((w.s - i * 100) / 100, 0, 1);
        const j = jump[i] ? Math.sin((jump[i] / 0.6) * Math.PI) : 0;
        const on = f > 0.995;
        const body = () => {
          g.beginPath();
          g.moveTo(x - 9, MOUTH);
          g.lineTo(x - 9, 188);
          g.bezierCurveTo(x - 9, 202, x - 21, 202, x - 21, 218);
          g.lineTo(x - 21, 284);
          g.quadraticCurveTo(x - 21, 288, x - 17, 288);
          g.lineTo(x + 17, 288);
          g.quadraticCurveTo(x + 21, 288, x + 21, 284);
          g.lineTo(x + 21, 218);
          g.bezierCurveTo(x + 21, 202, x + 9, 202, x + 9, 188);
          g.lineTo(x + 9, MOUTH);
        };
        const wine = w.look.wine;
        g.save();
        body();
        g.closePath();
        g.clip();
        g.fillStyle = vgrad(g, 196, 288, mix(mix('#24141F', wine, 0.22), wine, f), mix(mix('#1A0E16', wine, 0.12), deep(wine), f));
        g.fillRect(x - 22, 194, 44, 96);
        g.restore();
        // čep: pri punom izlasku odskoči i malo se nakrivi
        g.save();
        g.translate(x, MOUTH - f * RISE - j * 26);
        g.rotate(on ? 0.16 * (i % 2 ? -1 : 1) + j * 0.5 : 0);
        if (!on) {
          g.beginPath();
          g.rect(-20, -90, 40, 90 + f * RISE + j * 26 + 60);
          g.clip();
        }
        cork(g, 0, -5, 7.5, 46);
        g.restore();
        body();
        g.strokeStyle = INK;
        g.lineWidth = 1.5;
        g.stroke();
        rrect(g, x - 12, MOUTH, 24, 7, 3);
        paint(g, w.look.panel, on ? GOLD : INK, 1.4);
        rrect(g, x - 15, 228, 30, 34, 3);
        g.fillStyle = f > 0 ? INK : ink(0.35);
        g.fill();
        num(g, w, i + 1, x, 246, '#4A0E22', 19, true);
        if (jump[i]) {
          for (let k = 0; k < 7; k++) {
            const a = (-Math.PI * (k + 0.5)) / 7;
            const r = 10 + jump[i] * 46;
            line(g, [x + Math.cos(a) * r, MOUTH + Math.sin(a) * r, x + Math.cos(a) * (r + 7), MOUTH + Math.sin(a) * (r + 7)], gold(1 - jump[i] / 0.6), 1.4);
          }
        }
      }
    }
  };
}

type Bit = { x: number; y: number; vx: number; vy: number; r: number; a: number };
function fly(bits: Bit[], dt: number, fall: number, fade: number): Bit[] {
  for (const b of bits) {
    b.vy += fall * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.a -= dt * fade;
  }
  return bits.filter((b) => b.a > 0);
}

/* ---- 6. pjenušac: čep odleti uvis na pjeni ---- */
function fizz(w: Tool): Rig {
  const CX = 150;
  const MOUTH = 236;
  const L = 184;
  let y0 = 0;
  let v0 = 0;
  let foam = 0;
  let owed = 0;
  let bits: Bit[] = [];
  const yOf = (v: number) => MOUTH - (clamp(v, 0, 500) / 500) * L;
  return {
    hit: (p) => Math.abs(p.x - CX) < 62 && p.y > yOf(w.s) - 58 && p.y < MOUTH + 34,
    down: (p) => {
      y0 = p.y;
      v0 = w.v;
    },
    move: (p) => {
      const b = w.v;
      w.set(v0 + ((y0 - p.y) / L) * 500);
      foam = Math.min(1, foam + Math.abs(w.v - b) / 60);
    },
    changed: () => {
      foam = 1;
    },
    step: (dt) => {
      foam *= Math.exp(-dt * 1.1);
      if (foam < 0.03 || still()) foam = 0;
      owed += foam * dt * 90;
      while (owed > 1 && bits.length < 90) {
        owed--;
        bits.push({ x: CX + (Math.random() - 0.5) * 26, y: MOUTH - 4, vx: (Math.random() - 0.5) * 74, vy: -90 - Math.random() * (70 + w.v * 0.34), r: 1.5 + Math.random() * 3.6, a: 0.9 });
      }
      owed = Math.min(owed, 1);
      bits = fly(bits, dt, 190, 0.75).filter((b) => b.y < 262);
      return foam > 0 || bits.length > 0;
    },
    draw: (g) => {
      const s = clamp(w.s, 0, 500);
      const y = yOf(s);
      const h = MOUTH - y;
      scale(g, w, (u) => [236, MOUTH - u * L, 1, 0], 27, 14, 7);
      line(g, [CX + 34, y, 230, y], gold(0.35), 1);
      // stup pjene
      if (h > 4) {
        const n = Math.ceil(h / 5);
        for (let i = 0; i <= n; i++) {
          const u = i / n;
          const bw = 9 + Math.sin(u * 3.1) * 7;
          const yy = MOUTH + 2 - u * (h - 10);
          for (let k = -1; k <= 1; k++) {
            const x = CX + k * bw + (rnd(i * 3 + k) - 0.5) * 9 + Math.sin(w.t * 7 + i) * foam * 1.6;
            dot(g, x, yy + (rnd(i * 5 + k) - 0.5) * 7, 6 + rnd(i * 7 + k) * 6, `rgba(255,${240 + Math.round(rnd(i + k) * 12)},${206 + Math.round(rnd(i * 2 + k) * 34)},.4)`);
          }
        }
        for (let i = 0; i < h / 2.6; i++) {
          const by = (rnd(i) * h + w.t * 60 * (0.1 + foam)) % Math.max(1, h - 10);
          ring(g, CX + (rnd(i + 20) - 0.5) * 40, MOUTH - by, 1.2 + rnd(i + 40) * 3, 'rgba(255,255,255,.7)', 0.9);
        }
      }
      for (const b of bits) dot(g, b.x, b.y, b.r, `rgba(255,246,222,${b.a})`);
      neck(g, CX, MOUTH, 292, 18);
      g.beginPath();
      g.moveTo(CX - 22, MOUTH + 12);
      g.lineTo(CX - 24, 270);
      g.lineTo(CX + 24, 270);
      g.lineTo(CX + 22, MOUTH + 12);
      g.closePath();
      g.fillStyle = vgrad(g, MOUTH, 270, '#E8C37A', '#A9803C');
      g.fill();
      // gljivasti čep s pločicom i žicom
      g.save();
      g.translate(CX, y);
      g.rotate(clamp(w.vel / 2600, -0.22, 0.22) + (s > 3 ? Math.sin(s / 34) * 0.07 : 0));
      cork(g, 0, -12, 13, 26);
      g.beginPath();
      g.moveTo(-19, -10);
      g.bezierCurveTo(-25, -31, -13, -36, 0, -36);
      g.bezierCurveTo(13, -36, 25, -31, 19, -10);
      g.closePath();
      paint(g, vgrad(g, -36, -8, '#DDB384', '#A9764C'), INK, 1.3);
      g.beginPath();
      g.ellipse(0, -34, 13, 4, 0, 0, TAU);
      paint(g, GOLD, INK, 1.2);
      for (const x of [-12, 0, 12]) {
        g.beginPath();
        g.moveTo(x * 0.8, -32);
        g.quadraticCurveTo(x * 1.7, -22, x * 1.2, -7);
        g.strokeStyle = ink(0.75);
        g.lineWidth = 1;
        g.stroke();
      }
      g.restore();
    }
  };
}

/* ---- 7. dva pera: njihanjem lijevo-desno čep izlazi, povlačenjem dolje vraća se ---- */
function prongs(w: Tool): Rig {
  const CX = 150;
  const MOUTH = 200;
  let x0 = 0;
  let last: P = { x: 0, y: 0 };
  let tilt = 0;
  let to = 0;
  let acc = 0;
  return {
    hit: (p) => Math.abs(p.x - CX) < 74 && p.y > MOUTH - 90 - (w.s / 500) * 92 && p.y < MOUTH + 40,
    down: (p) => {
      x0 = p.x;
      last = p;
      acc = w.v;
    },
    move: (p) => {
      const dx = p.x - last.x;
      const dy = p.y - last.y;
      last = p;
      if (Math.abs(dx) >= Math.abs(dy)) acc += Math.abs(dx) * 0.5;
      else if (dy > 0) acc -= dy * 2;
      acc = clamp(acc, 0, 500);
      to = clamp((p.x - x0) / 60, -1, 1);
      w.set(acc);
    },
    up: () => {
      to = 0;
    },
    step: (dt) => {
      tilt += (to - tilt) * (still() ? 1 : 1 - Math.exp(-dt * 14));
      if (Math.abs(to - tilt) < 0.004) tilt = to;
      return tilt !== to;
    },
    draw: (g) => {
      const rise = clamp(w.s / 500, 0, 1) * 92;
      const ct = MOUTH + 4 - rise;
      scale(g, w, (u) => [226, MOUTH - u * 92, 1, 0], 27, 14, 7);
      line(g, [CX + 30, MOUTH - rise, 220, MOUTH - rise], gold(0.35), 1);
      g.save();
      g.translate(CX, MOUTH);
      g.rotate(tilt * 0.13);
      g.translate(-CX, -MOUTH);
      cork(g, CX, ct, 16, 74);
      for (const q of [-1, 1]) {
        g.beginPath();
        g.moveTo(CX + q * 10, ct - 30);
        g.quadraticCurveTo(CX + q * 18, ct - 26, CX + q * 18, ct - 10);
        g.lineTo(CX + q * 18, ct + (q > 0 ? 58 : 46));
        g.strokeStyle = DARK;
        g.lineWidth = 5;
        g.stroke();
        g.strokeStyle = '#D9D0D6';
        g.lineWidth = 2.6;
        g.stroke();
      }
      rrect(g, CX - 13, ct - 38, 26, 12, 4);
      paint(g, STEEL, INK, 1.2);
      ring(g, CX, ct - 54, 15, DARK, 8);
      ring(g, CX, ct - 54, 15, GOLD, 4.5);
      g.restore();
      g.globalAlpha = 0.5;
      g.fillStyle = w.look.panel;
      g.fillRect(CX - 22, MOUTH + 4, 44, 46);
      g.globalAlpha = 1;
      neck(g, CX, MOUTH, 290, 23, w.look.wine);
      // strelice: njiši lijevo-desno
      for (const q of [-1, 1]) {
        g.beginPath();
        g.arc(CX, MOUTH, 118, -Math.PI / 2 + q * 0.3, -Math.PI / 2 + q * 0.56, q < 0);
        g.strokeStyle = gold(0.55);
        g.lineWidth = 1.4;
        g.stroke();
        const a = -Math.PI / 2 + q * 0.56;
        const x = CX + Math.cos(a) * 118;
        const y = MOUTH + Math.sin(a) * 118;
        line(g, [x - q * 9, y - 1, x, y, x + q, y - 10], gold(0.55), 1.4);
      }
    }
  };
}

/* ---- 8. čep na spirali: provrti se lijevo-desno ---- */
function spiral(w: Tool): Rig {
  const X0 = 62;
  const X1 = 262;
  const Y = 150;
  let x0 = 0;
  let v0 = 0;
  let bits: Bit[] = [];
  const helix = (g: G, a: number, b: number, front: boolean) => {
    g.beginPath();
    let pen = false;
    for (let x = a; x <= b; x += 0.8) {
      const ph = ((x - X0) / 40) * TAU;
      if (Math.cos(ph) > 0 !== front) {
        pen = false;
        continue;
      }
      const y = Y + Math.sin(ph) * 19 * clamp((X1 + 26 - x) / 26, 0.04, 1);
      if (pen) g.lineTo(x, y);
      else g.moveTo(x, y);
      pen = true;
    }
    g.lineCap = 'round';
    g.strokeStyle = front ? DARK : 'rgba(42,24,38,.8)';
    g.lineWidth = front ? 9 : 7;
    g.stroke();
    g.strokeStyle = front ? INK : 'rgba(210,197,205,.5)';
    g.lineWidth = front ? 5 : 3.6;
    g.stroke();
    g.lineCap = 'butt';
  };
  return {
    hit: (p) => p.y > 86 && p.y < 208,
    down: (p) => {
      x0 = p.x;
      v0 = w.v;
    },
    move: (p) => {
      const b = w.v;
      w.set(v0 + ((p.x - x0) / (X1 - X0)) * 500);
      if (still() || Math.abs(w.v - b) <= 1 || bits.length >= 40) return;
      for (let i = 0; i < 2; i++) bits.push({ x: lerp(X0, X1, w.v / 500) + (w.v > b ? 34 : -34), y: Y + 6, vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 40, r: 1 + Math.random() * 1.8, a: 1 });
    },
    step: (dt) => {
      bits = fly(bits, dt, 260, 1.1);
      return bits.length > 0;
    },
    draw: (g) => {
      const x = lerp(X0, X1, clamp(w.s / 500, 0, 1));
      const ph = (w.s / 100) * TAU;
      rrect(g, 14, Y - 62, 20, 124, 10);
      paint(g, vgrad(g, Y - 62, Y + 62, '#7A3A4C', '#431C28'), GOLD, 1.6);
      line(g, [34, Y, X0 - 10, Y], DARK, 9);
      line(g, [34, Y, X0 - 10, Y], INK, 5);
      helix(g, X0 - 10, X1 + 26, false);
      helix(g, X0 - 10, X1 + 26, true);
      // čep se vrti kako putuje
      const H = 34;
      const HW = 30;
      g.save();
      rrect(g, x - HW, Y - H, HW * 2, H * 2, 8);
      g.fillStyle = vgrad(g, Y - H, Y + H, '#DDB384', '#8F5F39');
      g.fill();
      g.clip();
      for (let i = 0; i < 34; i++) {
        const a = rnd(i + 9.3) * TAU + ph;
        const d = Math.cos(a);
        if (d > 0) spot(g, x - HW + 5 + rnd(i) * (HW * 2 - 10), Y + Math.sin(a) * H, 1.2 + (i % 3) * 0.6, (0.8 + (i % 2) * 0.5) * d + 0.3, `rgba(84,46,24,${0.65 * d})`);
      }
      for (let i = 0; i < 2; i++) {
        const a = ph + i * Math.PI;
        if (Math.cos(a) > 0) line(g, [x - HW, Y + Math.sin(a) * H, x + HW, Y + Math.sin(a) * H], `rgba(142,27,58,${0.7 * Math.cos(a)})`, 2.5);
      }
      g.restore();
      rrect(g, x - HW, Y - H, HW * 2, H * 2, 8);
      g.strokeStyle = INK;
      g.lineWidth = 1.5;
      g.stroke();
      for (const b of bits) dot(g, b.x, b.y, b.r, `rgba(211,166,119,${b.a})`);
      scale(g, w, (u) => [lerp(X0, X1, u), 214, 0, 1], 25, 12, 6);
      g.beginPath();
      g.moveTo(x - 6, 203);
      g.lineTo(x + 6, 203);
      g.lineTo(x, 211);
      g.closePath();
      g.fillStyle = GOLD;
      g.fill();
    }
  };
}

const MAKE: Record<CorkId, (w: Tool) => Rig> = { krilati: wings, konobarski: waiter, dugi: longCork, pet: five, pjenusac: fizz, pera: prongs, spirala: spiral };

/**
 * Pokreni vadičep ili čep `id` na platnu. `first` je dosadašnja ocjena (0–5) ili null; `onChange` javlja svaku promjenu, a
 * prvi hvat neocijenjenog vina javlja 0.
 */
export function startCork(cv: HTMLCanvasElement, id: CorkId, first: number | null, look: CorkLook, onChange: (v: number) => void): Cork {
  const g = cv.getContext('2d');
  if (!g) return { look: () => undefined, stop: () => undefined };
  const [X, Y, H] = BOX[id];
  const from = clamp(Math.round((first ?? 0) * 100), 0, 500);
  let rated = first !== null;
  let raf = 0;
  let last = 0;
  let finger: number | null = null;
  const say = () => {
    rated = true;
    onChange(w.v / 100);
  };
  const wake = () => {
    if (raf) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  };
  const w: Tool = {
    v: from,
    s: from,
    vel: 0,
    t: 0,
    held: false,
    look,
    u: 1,
    set: (n) => {
      const v = clamp(Math.round(n), 0, 500);
      if (v !== w.v || !rated) {
        w.v = v;
        say();
      }
      wake();
    }
  };
  const rig = MAKE[id](w);
  const draw = () => {
    const k = cv.width / W;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(k, 0, 0, k, -X * k, -Y * k);
    rig.draw(g);
  };
  function frame(now: number) {
    const dt = last ? Math.min(0.04, (now - last) / 1000) : 1 / 60;
    last = now;
    w.t += dt;
    if (still()) {
      w.s = w.v;
      w.vel = 0;
    } else {
      for (let i = 0; i < 4; i++) {
        w.vel += ((170 * (w.v - w.s) - 22 * w.vel) * dt) / 4;
        w.s += (w.vel * dt) / 4;
      }
    }
    const busy = rig.step ? rig.step(dt) : false;
    const moving = Math.abs(w.v - w.s) > 0.15 || Math.abs(w.vel) > 1;
    if (!moving) {
      w.s = w.v;
      w.vel = 0;
    }
    draw();
    raf = busy || moving || w.held ? requestAnimationFrame(frame) : 0;
  }
  const size = () => {
    const css = cv.clientWidth || W;
    const d = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(css * d);
    cv.height = Math.round((css * d * H) / W);
    w.u = W / css;
    draw();
  };
  const pos = (e: { clientX: number; clientY: number }): P => {
    const r = cv.getBoundingClientRect();
    return { x: X + ((e.clientX - r.left) * W) / r.width, y: Y + ((e.clientY - r.top) * H) / r.height };
  };
  const down = (e: PointerEvent) => {
    if (finger !== null || e.button > 0 || !rig.hit(pos(e))) return;
    finger = e.pointerId;
    try {
      cv.setPointerCapture(finger);
    } catch {
      // (prst je već podignut)
    }
    w.held = true;
    cv.style.cursor = 'grabbing';
    if (!rated) say();
    rig.down?.(pos(e));
    wake();
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId === finger) {
      rig.move(pos(e));
      wake();
    } else if (finger === null && e.pointerType === 'mouse') cv.style.cursor = rig.hit(pos(e)) ? 'grab' : '';
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== finger) return;
    finger = null;
    w.held = false;
    cv.style.cursor = '';
    rig.up?.(e.type !== 'pointerup');
    wake();
  };
  // (prst na predmetu ne lista prozor; pored njega ga lista kao i inače)
  let grab = false;
  const touch = (e: TouchEvent) => {
    if (e.type === 'touchstart' && e.touches.length === 1) grab = rig.hit(pos(e.changedTouches[0]));
    if (grab && e.cancelable) e.preventDefault();
  };
  const key = (e: KeyboardEvent) => {
    const by = e.shiftKey ? 10 : 1;
    const n = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? w.v + by : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? w.v - by : e.key === 'Home' ? 0 : e.key === 'End' ? 500 : null;
    if (n === null) return;
    e.preventDefault();
    w.set(n);
    rig.changed?.();
  };
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('lostpointercapture', up);
  cv.addEventListener('touchstart', touch, { passive: false });
  cv.addEventListener('touchmove', touch, { passive: false });
  cv.addEventListener('keydown', key);
  size();
  const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(size);
  ro?.observe(cv);
  // (slova se možda još učitavaju)
  let live = true;
  void document.fonts?.ready.then(() => live && draw());
  return {
    look: (l) => {
      w.look = l;
      draw();
    },
    // (platno nestaje zajedno s prozorom, a s njim i osluškivači)
    stop: () => {
      live = false;
      ro?.disconnect();
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}
