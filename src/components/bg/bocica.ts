// Boca i čaša uz naziv podkategorije u analizi (vlasnik, 2. 1. 2027.: „ovako male ikone … su odlicna neka svaki puta ima …
// nasumicnu animaciju za malu ikonu”): boca se sitno zatrese, čep izleti s malo vina, pa se boca nagne i toči. Deset je načina;
// dok miruju svi su isti, pa se način bira tek kad ikona krene (`Bocica.tsx`).
// Mjere su iste kao u ikoni stranice vina i akademije (`Spill.tsx`): 30 × 34 jedinice, ishodište 3 desno i 10,5 niže od kuta.

type G = CanvasRenderingContext2D;
export type Way = 'drhtaj' | 'vrije' | 'njihalo' | 'poskoci' | 'polako' | 'pjena' | 'ucasu' | 'poslovima' | 'vadicep' | 'vodoskok';
/** Kad čep izleti (s od početka): sitan drhtaj, vrije, njihalo, tri poskoka, čep koji se izvlači korak po korak, pjena preko grla,
 *  čep u čašu, čep koji odskakuje po slovima naziva, mali vadičep i mlaz u luku na kojem čep pleše. */
export const POP: Record<Way, number> = { drhtaj: 0.42, vrije: 0.62, njihalo: 0.72, poskoci: 0.66, polako: 0.86, pjena: 0.4, ucasu: 0.4, poslovima: 0.4, vadicep: 0.8, vodoskok: 0.4 };

export type Bottle = {
  /** s od početka; manje od 0 = miruje. */
  t: number;
  /** Boca nagnuta, vino u čaši, čaša prevrnuta (0–1, već omekšano). */
  pour: number;
  full: number;
  tip: number;
  /** Čep: 1 = u grlu, 0 = nema ga, između = vraća se. */
  cork: number;
  /** Puca jer stranica prolazi pored nje: ne toči se. */
  passing: boolean;
  ink: string;
  wine: string;
  /** Tekuće vrijeme (s) za mlaz i pjenu. */
  now: number;
};

const INK = '#F5EDE6';
const TAU = Math.PI * 2;
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 → 1 mekano s obje strane. */
export const soft = (x: number) => {
  const k = clamp(x);
  return k * k * (3 - 2 * k);
};
/** Ponovljiv „slučajan” broj 0–1. */
const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return x - Math.floor(x);
};
/** Glatki šum −1…1. */
const noise = (t: number, i = 0) => (Math.sin(t + i * 1.7) + Math.sin(t * 1.73 + i * 4.1) * 0.7 + Math.sin(t * 2.91 + i * 2.3) * 0.45) / 2.15;

let shapes: { bowl: Path2D; stem: Path2D; bottle: Path2D } | null = null;
const paths = () =>
  (shapes ??= {
    bowl: new Path2D('M6 3 H18 C18 10 15.5 13 12 13 C8.5 13 6 10 6 3Z'),
    stem: new Path2D('M12 13 V20 M8.5 21 H15.5'),
    bottle: new Path2D('M15 -6 H19 V0 C21 1.2 21 2.4 21 4 V12 H13 V4 C13 2.4 13 1.2 15 0Z'),
  });

function dot(g: G, x: number, y: number, r: number, colour: string, a = 1) {
  if (r <= 0 || a <= 0.01) return;
  const had = g.globalAlpha;
  g.globalAlpha = had * a;
  g.fillStyle = colour;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
  g.globalAlpha = had;
}

function cork(g: G, x: number, y: number, angle = 0, a = 1) {
  if (a <= 0.01) return;
  g.save();
  g.globalAlpha *= a;
  g.translate(x, y);
  g.rotate(angle);
  const f = g.createLinearGradient(-1.55, 0, 1.55, 0);
  f.addColorStop(0, '#A9764C');
  f.addColorStop(0.38, '#E0B889');
  f.addColorStop(1, '#94613A');
  g.beginPath();
  g.rect(-1.5, -2.5, 3, 5);
  g.fillStyle = f;
  g.fill();
  g.lineWidth = 0.55;
  g.strokeStyle = INK;
  g.stroke();
  g.restore();
}

/** Mali mlaz od `y0` (rep, dolje) do `y1` (čelo, gore): pun u sredini, tanak na repu. */
function jet(g: G, x: number, y0: number, y1: number, w: number, wine: string, a: number, sway: number) {
  if (y0 - y1 < 0.6 || a <= 0.01) return;
  g.save();
  g.globalAlpha *= a;
  g.beginPath();
  g.moveTo(x, y0);
  const s = (y0 - y1) / 3;
  g.bezierCurveTo(x - w * 0.6 + sway, y0 - s, x - w + sway, y1 + s, x - w, y1 + w);
  g.quadraticCurveTo(x - w, y1, x, y1 - w * 0.4);
  g.quadraticCurveTo(x + w, y1, x + w, y1 + w);
  g.bezierCurveTo(x + w + sway, y1 + s, x + w * 0.6 + sway, y0 - s, x, y0);
  g.fillStyle = wine;
  g.fill();
  g.restore();
}
const SPEED = 158;
const FALL = 430;
/** Visina čepa (jedinice iznad grla) `p` s nakon pucnja. */
const height = (p: number, v = SPEED) => v * p - (FALL * p * p) / 2;

/** Mlaz i kapljice iza čepa koji leti ravno uvis. */
function spurt(g: G, s: Bottle, p: number, { v = SPEED, w = 0.75, drops = 3 }: { v?: number; w?: number; drops?: number } = {}) {
  const x = 17;
  const a = 1 - soft((p - 0.26) / 0.24);
  const front = height(Math.min(p, v / FALL), v) - 1.5;
  const tail = Math.max(0, height(Math.min(Math.max(0, p - 0.17), v / FALL), v));
  jet(g, x, -6.4 - tail, -6.4 - Math.max(0, front), w, s.wine, a, noise(s.now * 9, 3) * 0.3);
  for (let i = 0; i < drops; i++) {
    const q = p - 0.05 - i * 0.03;
    if (q <= 0 || q > 0.62) continue;
    dot(g, x + (i % 2 ? 1 : -1) * (8 + rnd(i) * 12) * q, -7 - height(q, v * (0.62 + rnd(i + 5) * 0.3)), 0.62 * (1 - q * 0.9), s.wine, 1 - soft((q - 0.35) / 0.27));
  }
}

type Shake = { x: number; y: number; angle: number; sx: number; sy: number; out: number };
/** Kako se boca trese prije pucnja (i kako se nakon njega smiri); `out` = koliko je čep već izvučen. */
function shaking(way: Way, t: number, tp: number): Shake {
  const d: Shake = { x: 0, y: 0, angle: 0, sx: 1, sy: 1, out: 0 };
  if (t < 0) return d;
  const k = clamp(t / tp);
  const j = t < tp ? 0.35 + 0.65 * soft(k) : 0.8 * Math.exp(-(t - tp) * 9);
  const shiver = (m: number) => {
    d.x = noise(t * 62, 1) * 0.42 * j * m;
    d.angle = noise(t * 55, 4) * 0.055 * j * m;
  };
  if (way === 'vrije') {
    shiver(1.5 * (0.4 + k));
    d.sx = 1 + Math.sin(t * 41) * 0.035 * j;
    d.sy = 1 - Math.sin(t * 41) * 0.03 * j;
  } else if (way === 'njihalo') d.angle = (t < tp ? 0.24 * soft(t / 0.2) * (0.6 + 0.4 * k) : 0.24 * Math.exp(-(t - tp) * 5)) * Math.sin(((t - tp) / 0.36) * TAU + Math.PI / 2);
  else if (way === 'poskoci') {
    const hop = tp / 3;
    if (t < tp) {
      const q = (t % hop) / hop;
      d.y = -4 * q * (1 - q) * (2 + 1.4 * Math.floor(t / hop));
      // (pri doskoku se malo stisne; prvi skok kreće iz mirovanja)
      d.sy = t < hop / 2 ? 1 : 1 - 0.13 * clamp(1 - Math.min(q, 1 - q) / 0.14);
    } else d.sy = 1 - 0.16 * Math.exp(-(t - tp) * 11) * Math.cos((t - tp) * 26);
    d.sx = 2 - d.sy;
  } else if (way === 'polako') {
    const steps = [0.16, 0.38, 0.6].reduce((a, q) => a + soft((t - q * tp - 0.02) / 0.09), 0);
    d.out = t < tp ? steps / 3 : 0;
    d.x = noise(t * 60, 1) * 0.24 * (t < tp ? 1 : 0);
  } else if (way === 'vadicep') {
    d.out = t < tp ? soft((t - 0.5) / (tp - 0.5)) : 0;
    d.x = noise(t * 48, 2) * 0.2 * (t > 0.2 && t < tp ? 1 : 0);
    d.y = t < tp ? -0.5 * d.out : 0.7 * Math.exp(-(t - tp) * 12);
  } else shiver(1);
  return d;
}

/** Mali vadičep: (0, 0) je vrh čepa. */
function corkscrew(g: G, x: number, y: number, turn: number, a: number, angle = 0) {
  if (a <= 0.01) return;
  g.save();
  g.globalAlpha *= a;
  g.translate(x, y);
  g.rotate(angle);
  g.lineCap = 'round';
  g.strokeStyle = '#D8D0D6';
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(0, -5.4);
  for (let q = 0; q <= 1.001; q += 0.1) g.lineTo(Math.sin(q * 9 + turn) * 0.9, -4 + q * 4);
  g.stroke();
  const w = 0.8 + 3.2 * Math.abs(Math.cos(turn * 0.5));
  g.beginPath();
  g.moveTo(-w, -5.8);
  g.lineTo(w, -5.8);
  g.strokeStyle = INK;
  g.lineWidth = 2.5;
  g.stroke();
  g.strokeStyle = '#8A4A55';
  g.lineWidth = 1.7;
  g.stroke();
  g.restore();
}

/** Čep u luku padne u čašu i ondje pluta. */
function intoGlass(g: G, s: Bottle, since: number) {
  const T = 0.5;
  const q = clamp(since / T);
  if (q < 1) {
    cork(g, lerp(17, 7.2, q), lerp(-8.5, 8.6, q) - 4 * 15 * q * (1 - q), -q * 7.3);
    return;
  }
  const r = since - T;
  const level = 3 + 0.85 * (13.5 - 5.5 * clamp(s.full * 1.3 - 0.3));
  const y = Math.min(12.4, level) - 0.2 + Math.exp(-r * 5) * Math.sin(r * 22) * 1.3 + Math.sin(s.now * 2.4) * 0.3;
  cork(g, 7.2 + Math.sin(s.now * 1.7) * 0.5, y, -7.3 + Math.sin(s.now * 2) * 0.09, clamp(1 - s.tip * 2.5));
}
/** Odskoci ulijevo, po slovima naziva: od x, do x, od y, do y, visina luka i trajanje (s). */
const HOPS = [
  [17, -7, -8.5, -0.5, 17, 0.4],
  [-7, -24, -0.5, 1, 10, 0.32],
  [-24, -39, 1, 0, 7, 0.28],
  [-39, -52, 0, 1.5, 5, 0.26],
];
function overLetters(g: G, since: number) {
  let t = since;
  for (let i = 0; i < HOPS.length; i++) {
    const [x0, x1, y0, y1, h, T] = HOPS[i];
    const end = i === HOPS.length - 1;
    if (t < T || end) {
      const q = clamp(t / T);
      return cork(g, lerp(x0, x1, q), lerp(y0, y1, q) - 4 * h * q * (1 - q), -since * 10, end ? 1 - q : 1);
    }
    t -= T;
  }
}
/** Mlaz iz uspravne boce u luku pada u čašu, a čep pleše na vrhu luka. Kad se opis zatvori, mlaz se spusti. */
function fountain(g: G, s: Bottle, since: number) {
  const k = soft(since / 0.28) * clamp(s.pour * 6);
  const h = (14 + Math.sin(s.now * 7) * 0.9 + Math.sin(s.now * 11.3) * 0.5) * k;
  if (k > 0.02) {
    const falling = clamp((since - 0.2) / 0.3);
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = s.wine;
    for (const [w, a, off] of [[1.35, 1, 0], [0.6, 0.55, 0.9]]) {
      g.beginPath();
      for (let q = 0; q <= 0.5 + 0.5 * falling + 0.001; q += 0.04) {
        const x = lerp(17, 7.4, q * q * (3 - 2 * q)) + off * Math.sin(q * 9 + s.now * 12) * 0.5;
        const y = q < 0.5 ? -6.4 - h * (1 - (1 - q * 2) ** 2) : lerp(-6.4 - h, 9, ((q - 0.5) * 2) ** 2);
        if (q === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.globalAlpha = a * k;
      g.lineWidth = w;
      g.stroke();
    }
    g.restore();
  }
  const jump = since < 0.5 ? height(Math.min(since, 0.36), 110) * (1 - soft((since - 0.3) / 0.2)) : 0;
  cork(g, 13.6 + Math.sin(s.now * 6.2) * 0.9, -8.9 - Math.max(h, jump) + Math.sin(s.now * 9) * 0.5, Math.sin(s.now * 5.1) * 0.5 + (1 - (1 - clamp(since)) ** 3) * 0.3);
}
/** Pjena na grlu: x, y, polumjer. */
const FOAM = [[-1.5, -6.6, 1.5], [1.3, -6.9, 1.6], [0, -7.9, 1.7], [-2.3, -5.2, 1.3], [2.5, -5, 1.35], [2.7, -3.2, 1.15], [-2.5, -3.4, 1], [2.6, -1.6, 0.8]];

/** Cijela ikona u trenutku `s`. */
export function drawBottle(g: G, way: Way, s: Bottle) {
  const p = paths();
  const tp = POP[way];
  const since = s.t - tp;
  const popped = s.t >= 0 && since >= 0;
  const alpha = g.globalAlpha;

  // ——— čaša (lijevo): pri prevrtanju se nagne prema nazivu oko lijevog ruba podnožja ———
  const level = 13.5 - 5.5 * clamp(s.full * 1.3 - 0.3) * (1 - s.tip);
  g.save();
  g.translate(-3, 3);
  g.scale(0.85, 0.85);
  g.translate(8.5, 21);
  g.rotate((-62 * s.tip * Math.PI) / 180);
  g.translate(-8.5, -21);
  if (level < 13.4) {
    g.save();
    g.clip(p.bowl);
    const v = way === 'vodoskok' || (way === 'ucasu' && popped && !s.passing && s.cork < 1) ? Math.sin(s.now * 5) * 0.35 : 0;
    g.fillStyle = s.wine;
    g.beginPath();
    g.moveTo(3, level + v);
    g.quadraticCurveTo(7.5, level - 1.2 - v, 12, level);
    g.quadraticCurveTo(16.5, level + 1.2 + v, 21, level - v);
    g.lineTo(21, 16);
    g.lineTo(3, 16);
    g.fill();
    g.restore();
  }
  g.strokeStyle = s.ink;
  g.lineWidth = 1.4;
  g.stroke(p.bowl);
  g.lineCap = 'round';
  g.stroke(p.stem);
  g.restore();

  // ——— mlaz iz nagnute boce ———
  const stream = way === 'vodoskok' ? 0 : clamp((s.pour - 0.55) / 0.3);
  if (stream > 0) {
    g.save();
    g.globalAlpha = alpha * stream;
    g.strokeStyle = s.wine;
    g.lineWidth = 1.3;
    g.lineCap = 'round';
    g.setLineDash([2.2, 1.4]);
    g.lineDashOffset = -s.now * 9;
    g.beginPath();
    g.moveTo(10.6, 1.5);
    g.bezierCurveTo(10.2, 4, 10, 6, 10, 9);
    g.stroke();
    g.restore();
  }

  // ——— iza boce: mlaz uvis i čep koji leti ———
  const d = shaking(way, s.t, tp);
  if (popped && s.cork <= 0) {
    if (way === 'vodoskok' && !s.passing) fountain(g, s, since);
    else if (way === 'njihalo') {
      g.save();
      g.translate(17, 12);
      g.rotate(0.24);
      g.translate(-17, -12);
      spurt(g, s, since);
      g.restore();
      cork(g, 21 + 34 * since, -9 - height(since), 0.24 + since * 9, 1 - soft((since - 0.5) / 0.28));
    } else if (way === 'ucasu' && !s.passing) {
      spurt(g, s, since, { v: 120, drops: 2 });
      intoGlass(g, s, since);
    } else if (way === 'poslovima' && !s.passing) {
      spurt(g, s, since, { v: 120, drops: 2 });
      overLetters(g, since);
    } else if (way === 'vadicep') {
      spurt(g, s, since, { v: 185 });
      const y = -8.9 - height(since, 185);
      const a = 1 - soft((since - 0.42) / 0.22);
      cork(g, 17 + 5 * since, y, since * 2.2, a);
      corkscrew(g, 17 + 5 * since + Math.sin(since * 2.2) * 2.5, y - Math.cos(since * 2.2) * 2.5, 8 + since * 16, a, since * 2.2);
    } else if (way === 'polako') {
      spurt(g, s, since, { v: 96, w: 0.6, drops: 2 });
      cork(g, 17 + 9 * since, -10.5 - height(since, 96), since * 5, 1 - soft((since - 0.34) / 0.22));
    } else {
      spurt(g, s, since, way === 'vrije' ? { w: 1.05, drops: 7 } : way === 'pjena' ? { w: 0.9, drops: 4 } : {});
      cork(g, 17 + 7 * since, -8.5 - height(since), since * 6.5, 1 - soft((since - 0.5) / 0.26));
    }
  }

  // ——— boca ———
  g.save();
  g.translate(17, 4);
  g.rotate((-58 * (way === 'vodoskok' ? 0 : s.pour) * Math.PI) / 180);
  g.translate(0, 8);
  g.translate(d.x, d.y);
  g.rotate(d.angle);
  g.scale(d.sx, d.sy);
  g.translate(-17, -12);
  if (!popped || s.cork > 0) {
    // (u grlu, ili se u njega vraća odozgo)
    const drop = popped ? 1 - s.cork : 0;
    const y = -5.9 - 3.1 * d.out - 17 * drop * drop;
    cork(g, 17, y, 0, popped ? clamp(s.cork * 2.2) : 1);
    if (way === 'vadicep' && !popped && s.t >= 0) {
      const down = soft(s.t / 0.2);
      corkscrew(g, 17, y - 2.5 - (1 - down) * 13 - 3.4 * (1 - clamp((s.t - 0.18) / 0.3)), 8 - (1 - clamp((s.t - 0.18) / 0.34)) * 15, down);
    }
  }
  g.fillStyle = '#2B4A2E';
  g.fill(p.bottle);
  if (way === 'vrije' && s.t >= 0 && since < 0.5) {
    g.save();
    g.clip(p.bottle);
    for (let i = 0; i < 7; i++) {
      const q = (s.t * (1.5 + rnd(i)) + rnd(i + 3)) % 1;
      dot(g, 14.4 + rnd(i + 9) * 5.2, 12 - q * 15, 0.45 + rnd(i) * 0.5, '#E2F0DC', 0.85 * clamp(s.t / 0.15) * (1 - clamp(since / 0.5)));
    }
    g.restore();
  }
  g.strokeStyle = s.ink;
  g.lineWidth = 1;
  g.lineJoin = 'round';
  g.stroke(p.bottle);
  if (way === 'pjena' && popped && s.cork <= 0) {
    const k = soft(since / 0.25) * (1 - soft((since - 1.1) / 1.2));
    if (k > 0.02) FOAM.forEach(([x, y, r], i) => dot(g, 17 + x + Math.sin(s.now * 5 + i) * 0.14, y + (1 - k) * 1.2, r * clamp(k * 1.9 - i * 0.11), i % 3 ? '#FFF6E6' : '#F3E2C8'));
  }
  g.restore();
}
