// Grozd-lutka za prozor „analiziram fotografiju”: jedan lik (tijelo od bobica, lice, ruke s prstima, noge) čiji je
// svaki položaj popis brojeva (`Pose`). Točke (tocke.ts) samo mijenjaju te brojeve, pa se sve može glatko pretopiti.

export type G = CanvasRenderingContext2D;
/** Prizor je 300 × 300; pod je na FLOOR. */
export const SIZE = 300;
export const FLOOR = 268;

export type Pose = {
  /** sredina tijela, zakret, rastezanje, veličina */
  x: number; y: number; r: number; sx: number; sy: number; sc: number;
  /** kukovi: donji dio tijela ode u stranu */
  hip: number;
  /** šake (lijeva a, desna b – kako ih gledamo): mjesto od sredine tijela, zakret, veličina */
  ax: number; ay: number; ar: number; as: number; bx: number; by: number; br: number; bs: number;
  /** ispruženost prstiju 0–1: palac, kažiprst, srednji, prstenjak, mali */
  a0: number; a1: number; a2: number; a3: number; a4: number; b0: number; b1: number; b2: number; b3: number; b4: number;
  /** stopala: odmak od sredine, koliko su podignuta; gr = 1 stoje na podu, 0 idu s tijelom */
  lx: number; ll: number; rx: number; rl: number; gr: number;
  /** pogled, kapci (lijevi, desni), veličina očiju, ukoso spuštene obrve, vrtoglavica */
  ex: number; ey: number; la: number; lb: number; eye: number; brow: number; diz: number;
  /** usta: osmijeh (−1…1), otvorenost, širina; rumenilo */
  sm: number; mo: number; mw: number; red: number;
  /** boja crnog vina do koje je grozd „popio” */
  full: number;
};

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Glatki prijelaz 0→1 između a i b. */
export const seg = (t: number, a: number, b: number) => {
  const k = clamp((t - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** 0→1→0: uđe do a+f, izađe od b−f. */
export const during = (t: number, a: number, b: number, f = 0.35) => Math.min(seg(t, a, a + f), 1 - seg(t, b - f, b));
/** Poskok s prebačajem (elastično). */
export const pop = (t: number, a: number, d = 0.5) => {
  const k = clamp((t - a) / d);
  return k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.cos(k * Math.PI * 2.5) * Math.pow(1 - k, 2.2);
};
export const TAU = Math.PI * 2;
/** Stalni „slučajni” broj 0–1 za redni broj. */
export const rnd = (i: number) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export type Fingers = [number, number, number, number, number];
export const OPEN: Fingers = [1, 1, 1, 1, 1];
export const FIST: Fingers = [0, 0, 0, 0, 0];
export const THUMB: Fingers = [1, 0, 0, 0, 0];
export const SHAKA: Fingers = [1, 0, 0, 0, 1];
export const POINT: Fingers = [0, 1, 0, 0, 0];
export const PEACE: Fingers = [0, 1, 1, 0, 0];
export const HORNS: Fingers = [0, 1, 0, 0, 1];
export const handA = (p: Pose, f: Fingers) => {
  [p.a0, p.a1, p.a2, p.a3, p.a4] = f;
};
export const handB = (p: Pose, f: Fingers) => {
  [p.b0, p.b1, p.b2, p.b3, p.b4] = f;
};

/** Osnovni ples: iz njega svaka točka kreće i u njega se vraća. */
export function dance(t: number): Pose {
  const s = Math.sin(t * Math.PI * 2);
  const h = Math.abs(Math.sin(t * Math.PI * 2));
  const slow = Math.sin(t * Math.PI);
  const land = Math.pow(1 - h, 3);
  return {
    x: 150 + slow * 13, y: 176 - h * 15, r: slow * 0.13, sx: 1 + land * 0.07, sy: 1 - land * 0.09, sc: 1,
    hip: s * 9,
    ax: -66, ay: -26 + s * 30, ar: -0.35 - s * 0.35, as: 1, bx: 66, by: -26 - s * 30, br: 0.35 - s * 0.35, bs: 1,
    a0: 1, a1: 1, a2: 1, a3: 1, a4: 1, b0: 1, b1: 1, b2: 1, b3: 1, b4: 1,
    lx: -20, ll: Math.max(0, s) * 16, rx: 20, rl: Math.max(0, -s) * 16, gr: 1,
    ex: slow * 2, ey: -0.6, la: 0, lb: 0, eye: 1, brow: 0, diz: 0,
    sm: 1, mo: 0.35 + h * 0.3, mw: 1, red: 0.7, full: 0,
  };
}
export function mix(a: Pose, b: Pose, k: number): Pose {
  const o = { ...a };
  for (const key of Object.keys(o) as (keyof Pose)[]) o[key] = lerp(a[key], b[key], k);
  return o;
}

export const INK = '#2A0B1C';
const LIMB = '#7A9150';
const GLOVE = '#FFF7EC';

/** Bobice: x, y, polumjer (od straga prema naprijed) – različitih veličina, kao na pravom grozdu. */
const B: [number, number, number][] = [
  [-31, -32, 13], [31, -33, 12.5], [-11, -38, 14], [12, -37, 13], [-42, -14, 11.5], [42, -13, 12.5],
  [-29, 8, 14], [30, 9, 13], [-17, 29, 12.5], [17, 30, 13.5], [0, 46, 12], [-22, -14, 15.5], [22, -14, 15.5], [0, -20, 15], [0, 11, 17.5],
];
let sprite: HTMLCanvasElement | null = null;
function berry(): HTMLCanvasElement {
  if (sprite) return sprite;
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const g = c.getContext('2d') as G;
  const f = g.createRadialGradient(56, 48, 6, 80, 80, 78);
  f.addColorStop(0, '#D67CA4');
  f.addColorStop(0.42, '#96366A');
  f.addColorStop(0.85, '#5A1A41');
  f.addColorStop(1, '#6E2A54');
  g.fillStyle = f;
  g.beginPath();
  g.arc(80, 80, 74, 0, TAU);
  g.fill();
  g.lineWidth = 7;
  g.strokeStyle = INK;
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,.55)';
  g.beginPath();
  g.ellipse(54, 42, 15, 9, -0.7, 0, TAU);
  g.fill();
  return (sprite = c);
}

export const line = (g: G, w: number, c: string) => {
  g.lineWidth = w;
  g.strokeStyle = c;
  g.stroke();
};
/** Ud: tamni obris pa boja. */
const limb = (g: G, path: () => void, w = 6) => {
  g.lineCap = g.lineJoin = 'round';
  path();
  line(g, w + 3, INK);
  path();
  line(g, w, LIMB);
};

/** Šaka u rukavici: prsti gore, palac prema sredini tijela (m = 1 lijeva, −1 desna). */
export function hand(g: G, x: number, y: number, rot: number, s: number, f: Fingers, m: number) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(s * m, s);
  g.lineCap = 'round';
  const finger = (x0: number, y0: number, a: number, len: number, w: number) => {
    const p = () => {
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x0 + Math.sin(a) * len, y0 - Math.cos(a) * len);
    };
    p();
    line(g, w + 2.6, INK);
    p();
    line(g, w, GLOVE);
  };
  const [th, i1, i2, i3, i4] = f;
  finger(-6.8, -4, -0.42 - 0.35 * i4 * (1 - i3), 2 + i4 * 11, 5);
  finger(-2.6, -6, -0.14, 2 + i3 * 14, 5.4);
  finger(2, -6, 0.06, 2 + i2 * 15.5, 5.6);
  finger(6.4, -5, 0.3, 2 + i1 * 14.5, 5.6);
  g.beginPath();
  g.arc(0, 0, 9.6, 0, TAU);
  g.fillStyle = GLOVE;
  g.fill();
  line(g, 1.5, INK);
  // stisnuti prsti: crtice na šaci
  const fold = 1 - (i1 + i2 + i3 + i4) / 4;
  if (fold > 0.05) {
    g.globalAlpha *= fold;
    g.beginPath();
    for (const k of [-3.6, 0.2, 4]) {
      g.moveTo(k, -7.4);
      g.lineTo(k, -2.6);
    }
    line(g, 1.2, INK);
    g.globalAlpha /= fold;
  }
  finger(5.4, 1.5, 1.2 + (1 - th) * 1.5, 3.5 + th * 10.5, 6.4 + th * 1.6);
  g.beginPath();
  g.arc(3, 1.5, 5.4, 0, TAU);
  g.fillStyle = GLOVE;
  g.fill();
  g.restore();
}

function eyeball(g: G, x: number, y: number, p: Pose, lid: number, inner: number, t: number) {
  const r = 11.5 * p.eye;
  g.save();
  g.beginPath();
  g.ellipse(x, y, r, r * 1.14, 0, 0, TAU);
  g.fillStyle = '#fff';
  g.fill();
  g.save();
  g.clip();
  const pup = 5.2 * lerp(1, 0.72, clamp(p.eye - 1));
  g.fillStyle = '#1A0E12';
  if (p.diz < 0.99) {
    g.globalAlpha *= 1 - p.diz;
    g.beginPath();
    g.arc(x + p.ex * 1.5, y + p.ey * 1.5, pup, 0, TAU);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(x + p.ex * 1.5 - 1.7, y + p.ey * 1.5 - 2, 1.7, 0, TAU);
    g.fill();
    g.globalAlpha /= 1 - p.diz;
  }
  if (p.diz > 0.01) {
    g.globalAlpha *= p.diz;
    g.beginPath();
    for (let a = 0; a < 15; a += 0.4) g.lineTo(x + Math.cos(a + t * 7 * inner) * a * 0.6, y + Math.sin(a + t * 7 * inner) * a * 0.6);
    line(g, 1.6, '#1A0E12');
    g.globalAlpha /= p.diz;
  }
  if (lid > 0.01) {
    g.fillStyle = '#7B2A56';
    g.fillRect(x - r - 2, y - r * 1.2 - 2, r * 2 + 4, (r * 2.45 + 2) * lid);
  }
  g.restore();
  g.beginPath();
  g.ellipse(x, y, r, r * 1.14, 0, 0, TAU);
  line(g, 1.7, INK);
  if (lid > 0.8) {
    g.beginPath();
    g.moveTo(x - r, y + r * 0.35);
    g.quadraticCurveTo(x, y + r * 0.95, x + r, y + r * 0.35);
    line(g, 2.2 * seg(lid, 0.8, 1), INK);
  }
  // obrva: ljutita ili zabrinuta
  const b = p.brow;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x - r * 0.85, y - r * 1.5 - 2 + b * inner * -4);
  g.quadraticCurveTo(x, y - r * 1.5 - 6 + Math.abs(b) * 3, x + r * 0.85, y - r * 1.5 - 2 + b * inner * 4);
  line(g, 3, INK);
  g.restore();
}

function mouth(g: G, p: Pose) {
  const w = 13 * p.mw;
  const y = 12;
  const c = p.sm * 7;
  const o = p.mo * 19;
  g.beginPath();
  g.moveTo(-w, y - c * 0.5);
  g.quadraticCurveTo(0, y + c * 0.9, w, y - c * 0.5);
  if (o > 0.6) {
    g.bezierCurveTo(w * 0.95, y + c + o * 1.05, -w * 0.95, y + c + o * 1.05, -w, y - c * 0.5);
    g.closePath();
    g.fillStyle = '#3A0A1C';
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = '#E8657F';
    g.beginPath();
    g.ellipse(0, y + c + o * 0.95, w * 0.6, o * 0.42, 0, 0, TAU);
    g.fill();
    if (p.sm > 0.2) {
      g.fillStyle = '#fff';
      g.beginPath();
      g.moveTo(-w, y - c * 0.5);
      g.quadraticCurveTo(0, y + c * 0.9, w, y - c * 0.5);
      g.lineTo(w, y - c * 0.5 + Math.min(4, o * 0.3));
      g.quadraticCurveTo(0, y + c * 0.9 + Math.min(5, o * 0.34), -w, y - c * 0.5 + Math.min(4, o * 0.3));
      g.fill();
    }
    g.restore();
    g.beginPath();
    g.moveTo(-w, y - c * 0.5);
    g.quadraticCurveTo(0, y + c * 0.9, w, y - c * 0.5);
    g.bezierCurveTo(w * 0.95, y + c + o * 1.05, -w * 0.95, y + c + o * 1.05, -w, y - c * 0.5);
  }
  g.lineCap = g.lineJoin = 'round';
  line(g, 2.4, INK);
}

export type Layer = (g: G, p: Pose) => void;
export type Dress = { behind?: Layer; body?: Layer; held?: Layer };

/** Prebaci crtanje u okvir tijela (tu su šake, šešir, kostim…). */
export const frame = (g: G, p: Pose) => {
  g.translate(p.x, p.y);
  g.rotate(p.r);
  g.scale(p.sc, p.sc);
};

/** Nacrtaj grozd; `dress` dodaje stvari iza tijela, na tijelo i u ruke. */
export function grape(g: G, p: Pose, t: number, dress: Dress = {}) {
  // sjena na podu: manja što je grozd više
  const up = clamp((FLOOR - 92 * p.sc - p.y) / 130);
  g.fillStyle = `rgba(0,0,0,${(0.42 * (1 - up)).toFixed(3)})`;
  g.beginPath();
  g.ellipse(p.x, FLOOR + 5, 46 * p.sc * (1 - up * 0.5), 6 * (1 - up * 0.5), 0, 0, TAU);
  g.fill();

  g.save();
  frame(g, p);
  dress.behind?.(g, p);
  // noge
  // stopala na podu ostaju na svom mjestu i kad se tijelo nagne
  const [c, s0] = [Math.cos(p.r), Math.sin(p.r)];
  const leg = (s: number, off: number, lift: number) => {
    const x0 = s * 13 + p.hip * 0.9;
    const y0 = 40 * p.sy;
    const dy = (FLOOR - p.y) / p.sc - lift;
    const fx = lerp(off, off * c + dy * s0, p.gr);
    const y1 = lerp(86 - lift, dy * c - off * s0, p.gr);
    const kx = (x0 + fx) / 2 + s * (4 + Math.max(0, 48 - (y1 - y0)) * 0.55);
    limb(g, () => {
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo(kx, (y0 + y1) / 2, fx, y1 - 4);
    });
    g.beginPath();
    g.ellipse(fx + s * 5, y1 - 3, 11, 6, 0, 0, TAU);
    g.fillStyle = '#C9483F';
    g.fill();
    line(g, 1.6, INK);
  };
  leg(-1, p.lx, p.ll);
  leg(1, p.rx, p.rl);

  // tijelo: bobice se tresu, donji dio ide s kukovima
  g.save();
  g.scale(p.sx, p.sy);
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(0, -44);
  g.quadraticCurveTo(-1, -58, 5, -66);
  line(g, 7.5, INK);
  g.beginPath();
  g.moveTo(0, -44);
  g.quadraticCurveTo(-1, -58, 5, -66);
  line(g, 4.6, '#9A7646');
  const flap = Math.sin(t * 9) * 0.12;
  g.save();
  g.translate(2, -57);
  g.rotate(-0.12 + flap);
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(6, -17, 24, -19, 36, -9);
  g.bezierCurveTo(30, -6, 31, 1, 24, 6);
  g.bezierCurveTo(17, 3, 10, 9, 0, 0);
  g.closePath();
  g.fillStyle = '#7FA653';
  g.fill();
  g.lineJoin = 'round';
  line(g, 1.8, INK);
  g.beginPath();
  g.moveTo(2, -1);
  g.quadraticCurveTo(14, -7, 28, -6);
  line(g, 1.2, '#4B6B30');
  g.restore();
  const img = berry();
  const bx = (x: number, y: number) => x + (p.hip * (y + 6)) / 40;
  B.forEach(([x, y, r], i) => {
    const w = Math.sin(t * 11 + i * 2.1) * 0.9;
    const k = (r * 160) / 148;
    g.drawImage(img, bx(x, y) - k + w, y - k - w * 0.6, k * 2, k * 2);
  });
  if (p.full > 0.01) {
    g.globalAlpha = p.full * 0.4;
    g.fillStyle = '#E0123C';
    B.forEach(([x, y, r]) => {
      g.beginPath();
      g.arc(bx(x, y), y, r - 1, 0, TAU);
      g.fill();
    });
    g.globalAlpha = 1;
  }
  g.fillStyle = `rgba(244,138,160,${(0.75 * p.red).toFixed(3)})`;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(s * 27 + p.hip * 0.1, 5, 7, 4.4, 0, 0, TAU);
    g.fill();
  }
  eyeball(g, -13.5, -13, p, p.la, -1, t);
  eyeball(g, 13.5, -13, p, p.lb, 1, t);
  mouth(g, p);
  g.restore();
  dress.body?.(g, p);

  // ruke
  const arm = (s: number, x: number, y: number) =>
    limb(g, () => {
      const x0 = s * 40;
      const y0 = 2;
      const d = Math.hypot(x - x0, y - y0);
      const bend = Math.max(6, 46 - d) * 0.6;
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo((x0 + x) / 2 + s * bend * 0.7, (y0 + y) / 2 + bend, x, y);
    });
  arm(-1, p.ax, p.ay);
  arm(1, p.bx, p.by);
  dress.held?.(g, p);
  hand(g, p.ax, p.ay, p.ar, p.as, [p.a0, p.a1, p.a2, p.a3, p.a4], 1);
  hand(g, p.bx, p.by, p.br, p.bs, [p.b0, p.b1, p.b2, p.b3, p.b4], -1);
  g.restore();
}
