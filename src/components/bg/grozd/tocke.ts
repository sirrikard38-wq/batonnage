// Prvih dvadeset blesavih točaka grozda (ostalih deset i popis svih: tocke2.ts), svaka 10 s (uvod, zaplet, finale). Točka mijenja položaj lika (`p`, na početku je to
// običan ples) i vraća što se crta uokolo. Ulaz i izlaz (pretapanje u ples) radi predstava.ts.
import { clamp, during, FIST, FLOOR, G, handA, handB, HORNS, INK, Layer, lerp, line, mix, OPEN, PEACE, POINT, pop, Pose, rnd, seg, SHAKA, TAU, THUMB } from './lik';
import { at, ball, big, bottle, box, burst, confetti, cork, dizzy, drop, fling, glass, GOLD, oval, pin, rays, shape, star, WINE } from './stvari';

export const LONG = 10;
export type Show = {
  /** prizor iza i ispred lika */
  back?: (g: G) => void; front?: (g: G) => void;
  /** u okviru tijela: iza, na tijelu, u rukama */
  behind?: Layer; body?: Layer; held?: Layer;
  /** ništa lika se ne vidi ispod ove visine */
  clip?: number;
};
export type Act = { id: string; hr: string; en: string; run: (p: Pose, t: number) => Show };

export const PI = Math.PI;
export const sin = Math.sin;
export const cos = Math.cos;
/** Miruj: tijelo stoji na podu, ruke uz bok. */
export const still = (p: Pose, t: number) => {
  Object.assign(p, { x: 150, y: 178 + sin(t * 3) * 1.5, r: 0, sx: 1, sy: 1, hip: 0, lx: -20, rx: 20, ll: 0, rl: 0, ax: -58, ay: 24, ar: -2.4, bx: 58, by: 24, br: 2.4, mo: 0.15, ex: 0, ey: 0 });
};
export const thumbs = (p: Pose, a: boolean, b: boolean) => {
  if (a) {
    handA(p, THUMB);
    p.ar = -PI / 2;
  }
  if (b) {
    handB(p, THUMB);
    p.br = PI / 2;
  }
};
const shades: Layer = (g) => {
  shape(g, [[-29, -21], [-2, -20], [-1, -4, -8, -1, -15, -1], [-24, -1, -29, -8, -29, -21]], '#17131A', 2, '#000');
  shape(g, [[29, -21], [2, -20], [1, -4, 8, -1, 15, -1], [24, -1, 29, -8, 29, -21]], '#17131A', 2, '#000');
  g.beginPath();
  g.moveTo(-23, -16);
  g.lineTo(-15, -7);
  g.moveTo(8, -16);
  g.lineTo(16, -7);
  line(g, 2.4, 'rgba(255,255,255,.55)');
};
/** Stvar koja padne na lika odozgo i sjedne na mjesto. */
export const land = (t: number, a: number) => lerp(-290, 0, 1 - Math.pow(1 - clamp((t - a) / 0.55), 2)) - Math.abs(sin(clamp((t - a - 0.55) / 0.35) * PI)) * 7;

const palac: Act = {
  id: 'palac', hr: 'Palac gore', en: 'Thumbs up',
  run(p, t) {
    const near = seg(t, 1.6, 2.4);
    const heavy = seg(t, 6.6, 7.5) * (1 - seg(t, 8.9, 9.4));
    still(p, t);
    const beat = Math.abs(sin(t * PI * 2));
    p.sc = lerp(1, 1.12, near);
    p.y = 170 - beat * 6 * (1 - heavy);
    thumbs(p, true, true);
    const pump = sin(t * PI * 2);
    p.ax = -54; p.ay = -8 + pump * 12;
    p.bs = lerp(1, 3.3, pop(t, 2.2, 0.7));
    p.bx = lerp(54, 76, near); p.by = lerp(-8 - pump * 12, -26, near) + sin(t * 9) * 3 * near;
    p.br += sin(t * 5) * 0.12 * near;
    p.lb = during(t, 3.3, 4.6, 0.14); p.mo = 0.7; p.mw = 1.15; p.sm = 1;
    // palac postane pretežak i povuče ga na pod
    p.bs += heavy * 0.7 + pop(t, 5, 0.6) * 0.5 * (1 - seg(t, 8.9, 9.4)); p.by += heavy * 62; p.bx += heavy * 6;
    p.r = heavy * 0.5 + sin(t * 24) * 0.02 * during(t, 5.4, 6.8); p.y += heavy * 12; p.x -= heavy * 36;
    p.eye = 1 + 0.45 * during(t, 5.3, 8.6); p.sm = lerp(1, -0.9, during(t, 5.4, 8.8)); p.brow = -during(t, 5.4, 8.8);
    return { front: (g) => {
      for (let i = 0; i < 3; i++) {
        const k = during(t, 2.6 + i * 0.35, 3.5 + i * 0.35, 0.3);
        if (k > 0) star(g, 218 + i * 26, 74 + ((i * 37) % 50), 11 * k, t * 2, '#FFE9A8', 4, 0.22);
      }
    } };
  },
};

const surfer: Act = {
  id: 'surfer', hr: 'Surfer na valu vina', en: 'Surfing the wine wave',
  run(p, t) {
    const sea = seg(t, 0.4, 1.8) * (1 - seg(t, 8.7, 9.6));
    const w = sin(t * 2.4);
    const splash = seg(t, 7.7, 8.2) * (1 - seg(t, 8.9, 9.5));
    still(p, t);
    p.gr = 0; p.lx = -26; p.rx = 26; p.x = 150 + sin(t * 1.2) * 44; p.y = 142 + w * 15; p.r = sin(t * 1.2 + 1) * 0.26 + w * 0.06; p.sy = 0.95;
    p.ax = -72; p.ay = -12 + sin(t * 4) * 9; p.ar = -1.1; handA(p, OPEN);
    p.bx = 66; p.by = -40; p.br = 0.5 + sin(t * 13) * 0.34; p.bs = 1.55; handB(p, SHAKA);
    p.mo = 0.6; p.hip = w * 6; p.eye = 1 + splash * 0.4;
    const top = (x: number, k: number) => 236 + (1 - sea) * 90 + sin(x * 0.03 + t * (2.6 + k) + k * 2) * 9 + sin(x * 0.055 - t * 2) * 4 + k * 13 - splash * 84 * Math.exp(-Math.pow((x - p.x) / 90, 2));
    const wave = (g: G, k: number, c: string) => {
      g.beginPath();
      g.moveTo(-10, 330);
      for (let x = -10; x <= 310; x += 8) g.lineTo(x, top(x, k));
      g.lineTo(310, 330);
      g.fillStyle = c;
      g.fill();
    };
    return {
      back: (g) => {
        at(g, 246, 62 + (1 - sea) * 60, t * 0.3, 1, () => {
          rays(g, 0, 0, 0, 12, 'rgba(255,210,120,.09)');
          oval(g, 0, 0, 22, 22, '#FFC25E');
        });
        // veliki val koji se savija
        const c = 26 + (1 - sea) * 260;
        shape(g, [[-20, 330], [-20 - c, 150 + c * 0.2, 20 - c, 40 + c, 92 - c * 0.4, 52 + c + w * 6], [132, 60 + c, 126, 92 + c, 104, 92 + c], [74, 96 + c, 70, 190 + c, 150, 250 + c], [150, 330]], '#7A0F33');
        g.beginPath();
        g.moveTo(92 - c * 0.4, 52 + c + w * 6);
        g.bezierCurveTo(132, 60 + c, 126, 92 + c, 104, 92 + c);
        g.lineCap = 'round';
        line(g, 8, '#F3C9D4');
        wave(g, 0, '#8E1440');
      },
      behind: (g) => at(g, 0, 90, 0, 1, () => {
        shape(g, [[-74, -6], [-40, 8, 40, 8, 78, -10], [44, -5, -40, -4, -74, -6]], '#D9A968', 2.4);
        g.beginPath();
        g.moveTo(-52, -1);
        g.lineTo(54, -2);
        line(g, 2, '#8E1E36');
      }),
      front: (g) => {
        wave(g, 1, 'rgba(163,18,63,.88)');
        for (let i = 0; i < 12; i++) {
          const k = (t * 1.3 + rnd(i)) % 1;
          drop(g, p.x - 40 - k * 60 * rnd(i + 3), 232 - sin(k * PI) * (30 + rnd(i + 7) * 40) + (1 - sea) * 90, 2 + rnd(i) * 2.4, '#D9446F');
        }
        wave(g, 2, 'rgba(116,12,46,.94)');
      },
    };
  },
};

const hula: Act = {
  id: 'hula', hr: 'Hula-hoop', en: 'Hula hoop',
  run(p, t) {
    const fast = lerp(6, 10, seg(t, 4.4, 6.8));
    const ph = t < 4.4 ? t * 6 : 26.4 + (t - 4.4) * (6 + fast) * 0.5;
    const on = 1 - seg(t, 7.5, 8);
    still(p, t);
    p.hip = sin(ph) * 17 * on; p.x = 150 + sin(ph) * 5 * on; p.r = -sin(ph) * 0.07 * on; p.y = 176 + cos(ph * 2) * 3 * on;
    p.ax = -62; p.ay = -46 + sin(ph) * 8; p.ar = -0.3; p.bx = 62; p.by = -46 - sin(ph) * 8; p.br = 0.3; handA(p, OPEN); handB(p, OPEN);
    p.mo = 0.5; p.ex = sin(ph) * 1.5; p.ll = Math.max(0, sin(ph)) * 7 * on; p.rl = Math.max(0, -sin(ph)) * 7 * on;
    p.diz = during(t, 7.7, 9.5, 0.4); p.r += sin(t * 5) * 0.16 * p.diz; p.sm = 1 - p.diz * 1.4; p.ay += p.diz * 40; p.by += p.diz * 40;
    const hoops: [number, number, string, number][] = [[34, 74, '#F2B134', 0], [-34, 66, '#58B09C', 4], [66, 56, '#E4572E', 5]];
    const draw = (g: G, half: number) => hoops.forEach(([y, r, c, from], i) => {
      const k = seg(t, from, from + 0.6);
      if (k < 0.01) return;
      const y1 = lerp(lerp(-250, y, k), 84, seg(t, 7.5 + i * 0.12, 7.95 + i * 0.12));
      g.save();
      g.translate(-sin(ph - i) * 15 * on, y1);
      g.rotate(sin(ph - i) * 0.14 * on);
      g.beginPath();
      g.ellipse(0, 0, r, 15 - (1 - on) * 5, 0, half ? 0 : PI, half ? PI : TAU);
      line(g, 8, INK);
      g.beginPath();
      g.ellipse(0, 0, r, 15 - (1 - on) * 5, 0, half ? 0 : PI, half ? PI : TAU);
      line(g, 5, c);
      g.setLineDash([9, 13]);
      g.lineDashOffset = -ph * 12;
      line(g, 5, 'rgba(255,255,255,.75)');
      g.setLineDash([]);
      g.restore();
    });
    return { behind: (g) => draw(g, 0), body: (g) => draw(g, 1), front: (g) => dizzy(g, p.x, p.y - 62, t, p.diz) };
  },
};

const lane = (g: G) => {
  g.fillStyle = 'rgba(201,154,98,.5)';
  g.fillRect(-10, FLOOR, 320, 40);
  g.beginPath();
  for (let i = 0; i < 6; i++) {
    g.moveTo(-10, FLOOR + 5 + i * 6);
    g.lineTo(310, FLOOR + 5 + i * 6);
  }
  line(g, 1, 'rgba(60,30,14,.5)');
};
const SPOTS: [number, number][] = [[214, 0], [234, -4], [254, 0], [274, -4]];

const kugla: Act = {
  id: 'kugla', hr: 'Grozd je kugla', en: 'The grape is the ball',
  run(p, t) {
    still(p, t);
    const curl = seg(t, 1.1, 1.8) * (1 - seg(t, 5.4, 6.1));
    const roll = seg(t, 3, 3.95);
    const back = seg(t, 4, 5.4);
    p.sc = lerp(0.82, 0.68, curl);
    p.x = lerp(58, 206, clamp((t - 3) / 0.95)) * (1 - back) + 104 * back;
    if (t < 3) p.x = 58 - 12 * during(t, 2, 3.05, 0.6);
    p.y = lerp(FLOOR - 74, FLOOR - 35 - Math.abs(sin(back * PI * 2)) * 34 * (1 - back), curl);
    const spin = (t > 1.7 ? (t - 1.7) ** 2 * 2.6 * (1 - roll) : 0) + clamp((t - 3) / 0.95) * TAU * 2;
    p.r = lerp(0, spin - back * TAU * 2, clamp(curl * 4)) * (t > 5.4 ? 0 : 1);
    p.ax = lerp(p.ax, -30, curl); p.ay = lerp(p.ay, 22, curl); p.bx = lerp(p.bx, 30, curl); p.by = lerp(p.by, 22, curl); handA(p, FIST); handB(p, FIST);
    p.lx = lerp(-20, -13, curl); p.rx = lerp(20, 13, curl); p.gr = 1 - curl; p.ll = p.rl = curl * 42;
    p.brow = during(t, 0.7, 3, 0.4); p.sm = 1; p.diz = during(t, 5.2, 7, 0.5); p.ex = 2.4 * during(t, 0.5, 2) + 2.4 * during(t, 7, 8.6);
    // zadnji čunj samo se njiše: puhne u njega
    const blow = during(t, 7.3, 8.1, 0.25);
    p.mw = 1 - blow * 0.6; p.sm = 1 - blow; p.mo = 0.25 + blow * 0.35; p.r += blow * 0.16;
    const joy = seg(t, 8.3, 8.6);
    if (joy > 0) {
      p.ax = lerp(p.ax, -52, joy); p.ay = lerp(p.ay, -58, joy); p.bx = lerp(p.bx, 52, joy); p.by = lerp(p.by, -58, joy); p.y -= Math.abs(sin(t * 8)) * 22 * joy; p.mo = 0.8 * joy + 0.2; p.ar = lerp(p.ar, -0.3, joy); p.br = lerp(p.br, 0.3, joy);
    }
    const hit = t - 3.85;
    return {
      back: (g) => {
        lane(g);
        SPOTS.forEach(([x, dy], i) => {
          if (i === 3) {
            const sway = hit > 0 ? sin(hit * 5) * 0.3 * (0.5 + 0.5 * Math.exp(-hit)) : 0;
            const fall = seg(t, 8, 8.4);
            pin(g, x - 6, FLOOR + dy + 2, sway * (1 - fall) + fall * 1.5, 0.95, hit > 0 ? 1 : 0.4);
            return;
          }
          const [a, b] = fling(x, FLOOR + dy + 2, 40 + i * 46 - 50 * (i === 1 ? 2.6 : 0), -330 - i * 60, hit - i * 0.03);
          if (b < 420) pin(g, a, b, hit > 0 ? hit * (7 + i * 3) * (i % 2 ? -1 : 1) : sin(t * 20 + i) * 0.03 * seg(t, 2, 3), 0.95, seg(t, 2, 3) * 0.7 + 0.3);
        });
        // dim ispod „guma”
        for (let i = 0; i < 7; i++) {
          const k = (t * 2.2 + i / 7) % 1;
          g.globalAlpha = during(t, 1.9, 3.3, 0.3) * (1 - k) * 0.7;
          oval(g, 40 - k * 44, FLOOR - 4 - k * 20, 5 + k * 12, 4 + k * 10, '#EFE4DC');
        }
        g.globalAlpha = 1;
        burst(g, 224, 222, hit, 74, '#FFE08A');
      },
      front: (g) => {
        dizzy(g, p.x, p.y - 46, t, p.diz);
        if (blow > 0) {
          g.globalAlpha *= blow;
          g.beginPath();
          for (let i = 0; i < 3; i++) {
            const k = (t * 2 + i / 3) % 1;
            g.moveTo(p.x + 40 + k * 70, p.y - 6 + i * 9);
            g.lineTo(p.x + 64 + k * 70, p.y - 8 + i * 10);
          }
          line(g, 2.6, '#fff');
        }
      },
    };
  },
};

const cunj: Act = {
  id: 'cunj', hr: 'Pogođeni čunj', en: 'The unlucky pin',
  run(p, t) {
    still(p, t);
    const hit = t - 4;
    const suit = 1 - seg(t, 7.9, 8.5);
    p.sc = 0.72; p.x = 178; p.y = FLOOR - 64;
    const fear = seg(t, 1.6, 3.4);
    p.eye = 1 + fear * 0.6 * (1 - seg(t, 8, 8.6)); p.sm = 1 - fear * 2 * (1 - seg(t, 7.4, 8)); p.mo = 0.15 + fear * 0.6; p.brow = -fear * (1 - seg(t, 7.6, 8.2)); p.ex = -2.6 * fear * (1 - seg(t, 4.4, 5));
    // pokuša se odšuljati
    const sneak = during(t, 1.9, 3.9, 0.3);
    p.x += seg(t, 1.9, 3.2) * 14; p.ll = Math.max(0, sin(t * 16)) * 10 * sneak; p.rl = Math.max(0, -sin(t * 16)) * 10 * sneak; p.r = sin(t * 16) * 0.05 * sneak;
    p.ax = -50; p.ay = -4 - fear * 30; p.ar = -0.2; p.bx = 50; p.by = -4 - fear * 30; p.br = 0.2; handA(p, OPEN); handB(p, OPEN);
    if (hit > 0 && t < 6) {
      p.y += -330 * Math.min(hit, 1); p.x += -30 * hit; p.r = hit * 15; p.gr = 0; p.lx = -34; p.rx = 34; p.ax = -64; p.bx = 64; p.ay = p.by = -30;
    }
    // vraća se sa suncobranom
    if (t >= 6) {
      const d = seg(t, 6, 8);
      p.x = 150 + sin((t - 6) * 3.4) * 34 * (1 - d); p.y = lerp(-120, FLOOR - 64, clamp((t - 6) / 2)); p.r = sin((t - 6) * 3.4) * 0.22 * (1 - d); p.gr = seg(t, 7.7, 8);
      p.bx = lerp(14, 56, seg(t, 8.2, 8.7)); p.by = lerp(-74, -14, seg(t, 8.2, 8.7)); p.br = lerp(0, PI / 2, seg(t, 8.2, 8.7)); handB(p, t > 8.2 ? THUMB : FIST); p.bs = 1 + seg(t, 8.4, 8.8) * 0.7;
      p.diz = 1 - seg(t, 7.6, 8.4); p.lb = during(t, 8.9, 9.5, 0.12);
    }
    return {
      back: (g) => {
        lane(g);
        [[138, 0], [222, 0], [252, -4]].forEach(([x, dy], i) => {
          const [a, b] = fling(x, FLOOR + dy + 2, (i - 0.6) * 120, -420 - i * 40, hit - 0.05);
          if (b < 420) pin(g, a, b, hit > 0.05 ? hit * (9 - i * 6) : sin(t * 22 + i) * 0.04 * fear, 1.05, fear, i === 1);
        });
      },
      behind: (g) => {
        if (suit < 0.02) return;
        g.globalAlpha *= suit;
        shape(g, [[-40, 62], [-78, 10, -62, -30, -38, -58], [-24, -76, -34, -88, -28, -106], [-20, -128, 20, -128, 28, -106], [34, -88, 24, -76, 38, -58], [62, -30, 78, 10, 40, 62]], '#FFFAF2', 3);
        g.beginPath();
        g.moveTo(-29, -80);
        g.lineTo(29, -80);
        g.moveTo(-34, -66);
        g.lineTo(34, -66);
        line(g, 7, '#D2333B');
        g.globalAlpha /= suit;
      },
      held: (g) => {
        const k = during(t, 5.6, 8.5, 0.3);
        if (k < 0.02) return;
        at(g, 14, -76, 0, k, () => {
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, -66);
          line(g, 3.4, '#9A7646');
          shape(g, [[-54, -54], [-46, -98, 46, -98, 54, -54], [40, -62, 28, -62, 18, -54], [8, -62, -8, -62, -18, -54], [-28, -62, -40, -62, -54, -54]], '#E4572E', 2.4);
          shape(g, [[-18, -54], [-14, -80, -4, -88, 0, -88], [4, -88, 14, -80, 18, -54], [8, -62, -8, -62, -18, -54]], '#FFF3E0', 1.6);
        });
      },
      front: (g) => {
        // golema kugla dolazi, prođe i ode
        const x = t < 4 ? lerp(-60, 112, Math.pow(clamp((t - 1.2) / 2.8), 1.5)) : 112 + hit * 260;
        if (x < 380) ball(g, x, FLOOR - 34, 34, x / 34, '#3C2A78');
        burst(g, 158, 214, hit, 90, '#FFE08A', 18);
        dizzy(g, p.x, p.y - 58, t, during(t, 7.4, 9.2));
      },
    };
  },
};

const strike: Act = {
  id: 'strike', hr: 'STRIKE!!!', en: 'STRIKE!!!',
  run(p, t) {
    still(p, t);
    const boom = seg(t, 4.7, 5);
    p.sc = lerp(0.72, 0.9, boom); p.x = lerp(58, 150, seg(t, 4.7, 5.3)); p.y = lerp(FLOOR - 64, 196, boom);
    // sitna, prespora kugla za jedan jedini čunj
    const throwK = seg(t, 0.8, 1.3);
    p.r = -0.2 * during(t, 0.6, 1.2, 0.25) + 0.28 * during(t, 1.1, 1.9, 0.3); p.by = lerp(24, 44, throwK) - during(t, 0.6, 1.2, 0.25) * 30; p.bx = 58; handB(p, OPEN); handA(p, OPEN);
    const wait = during(t, 1.8, 4.7, 0.4);
    p.ex = 2.6 * wait; p.lb = 0.35 * wait; p.la = 0.35 * wait; p.sm = 1 - wait * 1.1; p.mo = 0.12 + during(t, 2.6, 3.3, 0.25) * 0.8; p.rl = Math.max(0, sin(t * 9)) * 7 * wait;
    if (boom > 0) {
      const s = sin(t * PI * 4);
      const was = { ...p };
      Object.assign(p, { ax: -56, ay: -52 + s * 8, ar: -0.2, bx: 56, by: -52 - s * 8, br: 0.2, y: p.y - Math.abs(sin(t * PI * 2)) * 22, eye: 1.35, mo: 1, mw: 1.35, sm: 1, hip: s * 12, r: s * 0.12, as: 1.5, bs: 1.5, la: 0, lb: 0 });
      handA(p, HORNS); handB(p, HORNS);
      p.gr = 0; p.ll = Math.max(0, s) * 20; p.rl = Math.max(0, -s) * 20;
      Object.assign(p, mix(was, p, seg(t, 4.7, 4.95)));
    }
    const k = t - 4.7;
    const over = boom * (1 - seg(t, 9.2, 9.7));
    return {
      back: (g) => {
        g.globalAlpha *= 1 - boom;
        lane(g);
        g.globalAlpha = 1;
        const f = seg(t, 3.7, 4.7);
        const wob = sin(t * 9) * 0.12 * during(t, 3.2, 4, 0.3);
        if (boom < 1) {
          g.globalAlpha = 1 - boom;
          pin(g, 258, FLOOR + 2, wob + f * f * 1.55, 0.95, 0.15 + f * 0.85, true);
          const bx = lerp(92, 246, clamp((t - 1.3) / 1.95));
          if (t > 1.15) ball(g, bx, FLOOR - 7, 7, bx / 7, '#C2182F');
          g.globalAlpha = 1;
        }
        if (over > 0.01) {
          g.globalAlpha = over;
          g.fillStyle = `hsl(${(t * 90) % 360} 65% 22%)`;
          g.fillRect(-10, -10, 320, 320);
          rays(g, 150, 140, t * 0.9, 14, 'rgba(255,214,90,.34)');
          rays(g, 150, 140, -t * 0.6, 9, 'rgba(255,95,110,.26)');
          for (let i = 0; i < 9; i++) burst(g, 30 + rnd(i) * 240, 26 + rnd(i + 20) * 130, (k - i * 0.32) % 2.6, 46 + rnd(i + 5) * 34, ['#FFD23F', '#7BE0AD', '#FF8FA3', '#9AD0FF'][i % 4]);
          // zbor brkatih čunjeva pleše kankan
          for (let i = 0; i < 4; i++) {
            const up = pop(t, 5.3 + i * 0.12, 0.6);
            pin(g, [28, 74, 226, 272][i], FLOOR + 14 + (1 - up) * 120 - Math.abs(sin(t * PI * 2 + i)) * 16, sin(t * PI * 2 + i * PI) * 0.3, 0.92, 0.5, true);
          }
          g.globalAlpha = 1;
        }
      },
      front: (g) => {
        if (over > 0.01) {
          g.globalAlpha = over;
          big(g, 'STRIKE!', 150, 66, 50 * pop(t, 4.75, 0.7) * (1 + sin(t * 12) * 0.05) + 0.5, -0.1 + sin(t * 6) * 0.05);
          const n = Math.floor(Math.pow(clamp((t - 5.6) / 2.6), 4) * 999999999) + 1;
          if (t > 5.6) big(g, '+' + String(n).replace(/\B(?=(\d{3})+$)/g, '.'), 150, 284, 21 * seg(t, 5.6, 5.9) + 0.5, 0, '#fff', '#3C2A78');
          confetti(g, 40, 170, k, 34, 1.3);
          confetti(g, 260, 170, k - 0.3, 34, 1.3);
          confetti(g, 150, 110, k - 1.7, 40, 1.3);
          g.globalAlpha = 1;
        }
        g.fillStyle = '#fff';
        g.globalAlpha = Math.max(0, during(t, 4.62, 5.1, 0.14)) * 0.55;
        g.fillRect(-10, -10, 320, 320);
        g.globalAlpha = 1;
      },
    };
  },
};

const vino: Act = {
  id: 'vino', hr: 'Grozd pije vino', en: 'The grape drinks wine',
  run(p, t) {
    still(p, t);
    const gulp = [1.3, 2.7].map((a) => during(t, a, a + 1, 0.3));
    const sip = Math.max(...gulp);
    const toss = seg(t, 4, 4.3);
    const chug = during(t, 5, 7.6, 0.5);
    const tipsy = seg(t, 2, 7);
    p.full = tipsy * 0.95 * (1 - seg(t, 9.2, 9.8));
    p.r = sin(t * 2.3) * 0.2 * tipsy; p.x = 150 + sin(t * 2.3) * 13 * tipsy; p.hip = -sin(t * 2.3) * 8 * tipsy; p.red = 0.7 + tipsy * 0.5;
    p.sx = 1 + 0.14 * seg(t, 5.4, 7.6) * (1 - seg(t, 9, 9.6));
    p.la = 0.42 * tipsy + sip * 0.5; p.lb = 0.22 * tipsy + sip * 0.5;
    p.bx = lerp(60, 34, sip); p.by = lerp(8, 24, sip); p.br = 0.2 - sip * 0.5; handB(p, FIST);
    p.bx += toss * during(t, 3.8, 4.7, 0.3) * 26; p.by -= during(t, 3.8, 4.7, 0.3) * 40;
    p.mo = 0.2 + Math.max(sip, chug) * 0.55; p.mw = 1 - Math.max(sip, chug) * 0.45; p.sm = 1 - chug * 0.6;
    // zatim uzme cijelu bocu
    p.ax = lerp(-60, -58, chug); p.ay = lerp(20, -30, chug); p.bx = lerp(p.bx, 0, chug); p.by = lerp(p.by, 24, chug); p.ar = lerp(-2, 0.9, chug); p.br = lerp(p.br, -0.6, chug); handA(p, FIST); p.r -= chug * 0.2;
    p.la = lerp(p.la, 0.95, chug); p.lb = lerp(p.lb, 0.95, chug);
    const hic = [7.95, 8.6].reduce((m, a) => Math.max(m, during(t, a, a + 0.34, 0.1)), 0);
    p.y -= hic * 24; p.eye = 1 + hic * 0.35; p.mo = Math.max(p.mo, hic * 0.5); p.mw = lerp(p.mw, 0.6, hic); p.sy += hic * 0.09;
    const level = 0.85 - 0.42 * seg(t, 1.6, 2.2) - 0.43 * seg(t, 3, 3.6);
    const from = seg(t, 4.3, 5);
    return {
      held: (g) => {
        if (t < 4.15) glass(g, p.bx, p.by, -sip * 1.25, 0.95, level);
        if (from > 0 && t < 8.6) {
          g.globalAlpha *= 1 - seg(t, 8.1, 8.6);
          at(g, lerp(-62, -84, chug), lerp(40, -50, chug) + (1 - from) * 230, lerp(0, 2.24, chug), 1, () => bottle(g, 0, 0, 0, 1));
          g.globalAlpha /= Math.max(0.01, 1 - seg(t, 8.1, 8.6));
        }
      },
      front: (g) => {
        // čaša odleti preko ramena
        if (t >= 4.15) {
          const [a, b] = fling(236, 140, 120, -260, t - 4.15);
          if (b < 400) glass(g, a, b, (t - 4.15) * 9, 0.95, 0);
        }
        if (chug > 0.4) for (let i = 0; i < 3; i++) drop(g, p.x + 6 + i * 5 - 6, p.y + 24 + (((t * 1.4 + i / 3) % 1) * 60), 2.6, WINE);
        for (let i = 0; i < 9; i++) {
          const k = clamp((t - 7.95 - i * 0.12) / 1.3);
          if (k <= 0 || k >= 1) continue;
          g.globalAlpha = sin(k * PI);
          oval(g, p.x + 12 + sin(k * 7 + i) * 16 + i * 4, p.y - 6 - k * 120, 4 + rnd(i) * 6, 4 + rnd(i) * 6, 'rgba(255,190,205,.25)', 1.8, '#FFD5DE');
        }
        g.globalAlpha = 1;
      },
    };
  },
};

const disko: Act = {
  id: 'disko', hr: 'Disko groznica', en: 'Disco fever',
  run(p, t) {
    still(p, t);
    const b = sin(t * PI * 2);
    const up = seg(b, -0.85, 0.85);
    p.hip = b * 17; p.r = -b * 0.12; p.x = 150 + b * 8; p.y = 174 - Math.abs(cos(t * PI * 2)) * 5;
    // ruka gore-desno pa dolje preko tijela
    p.bx = lerp(26, 74, up); p.by = lerp(46, -72, up); p.br = lerp(PI + 0.7, 0.6, up); handB(p, POINT); p.bs = 1.25;
    p.ax = -56; p.ay = 26; p.ar = -2.6; handA(p, FIST); p.ll = Math.max(0, -b) * 9; p.mo = 0.35; p.lx = -30; p.rx = 28;
    const spin = during(t, 5.2, 6.4, 0.3);
    if (spin > 0) {
      p.sx = lerp(1, cos((t - 5.2) * TAU * 1.67), clamp(spin * 3)); p.ay = lerp(p.ay, -30, spin); p.by = lerp(p.by, -30, spin); p.bx = lerp(p.bx, 40, spin); p.ax = lerp(p.ax, -40, spin);
    }
    const fro = land(t, 0.7);
    const sun = land(t, 1.4);
    const ball2 = lerp(-60, 46, seg(t, 0.3, 1.3)) - seg(t, 9, 9.7) * 110;
    return {
      back: (g) => {
        ['#FF6FA3', '#6FD6FF', '#FFE16F', '#9BFF9B', '#C79BFF'].forEach((c, i) => {
          const a = PI / 2 + sin(t * 1.3 + i * 1.3) * 1;
          g.globalAlpha = 0.24;
          shape(g, [[150, ball2], [150 + cos(a - 0.11) * 330, ball2 + sin(a - 0.11) * 330], [150 + cos(a + 0.11) * 330, ball2 + sin(a + 0.11) * 330]], c);
          oval(g, 40 + ((i * 67 + t * 40) % 240), FLOOR + 8, 26, 6, c);
        });
        g.globalAlpha = 1;
        g.beginPath();
        g.moveTo(150, -10);
        g.lineTo(150, ball2);
        line(g, 2, '#ddd');
        oval(g, 150, ball2, 24, 24, '#8E98B5', 2);
        g.save();
        oval(g, 150, ball2, 23, 23);
        g.clip();
        for (let y = -3; y < 4; y++) for (let x = -4; x < 5; x++) {
          g.fillStyle = `hsla(${(x * 50 + y * 90 + t * 160) % 360},70%,${62 + 26 * sin(t * 6 + x * 3 + y * 5)}%,.85)`;
          g.fillRect(150 + x * 7.4 + ((t * 9) % 7.4) - 6, ball2 + y * 7.4 - 3, 6.2, 6.2);
        }
        g.restore();
      },
      behind: (g) => {
        for (let i = 0; i < 11; i++) oval(g, cos(-0.35 - i * 0.245) * 47, -34 + fro + sin(-0.35 - i * 0.245) * 38 + b * 2, 21, 20, '#54312F', 2);
        oval(g, 0, -44 + fro, 50, 40, '#54312F');
      },
      body: (g) => at(g, 0, sun, 0, 1, () => {
        g.scale(p.sx, 1);
        shades(g, p);
      }),
    };
  },
};

const breakdance: Act = {
  id: 'breakdance', hr: 'Breakdance', en: 'Breakdance',
  run(p, t) {
    still(p, t);
    const s = sin(t * PI * 3);
    p.x = 150 + s * 9; p.lx = -20 - s * 14; p.rx = 20 - s * 14; p.ll = Math.max(0, s) * 13; p.rl = Math.max(0, -s) * 13; p.ax = -44 + s * 20; p.bx = 44 + s * 20; p.ay = p.by = -4; handA(p, OPEN); handB(p, OPEN);
    const head = seg(t, 2, 2.6) * (1 - seg(t, 5.5, 6));
    const mill = seg(t, 5.5, 6) * (1 - seg(t, 7.4, 7.8));
    const freeze = seg(t, 7.4, 7.8) * (1 - seg(t, 9.1, 9.5));
    // stoj na glavi i vrtnja
    const w = (t - 2.6) * lerp(5, 13, seg(t, 2.6, 4.2));
    const q: Pose = { ...p };
    if (head > 0) {
      const o = { ...q, r: PI, y: FLOOR - 58, x: 150, gr: 0, sx: cos(w), lx: cos(w) * -46, rx: cos(w) * 46, ll: 4 + sin(w) * 8, rl: 4 - sin(w) * 8, ax: cos(w) * -58, bx: cos(w) * 58, ay: -28, by: -28, hip: 0, mo: 0.6, ar: -1.2, br: 1.2 };
      for (const k of Object.keys(o) as (keyof Pose)[]) p[k] = lerp(p[k], o[k], head);
    }
    if (mill > 0) {
      const a = (t - 5.5) * 11;
      const o = { ...q, r: PI + (a % TAU), y: FLOOR - 50, x: 150 + sin(a) * 22, gr: 0, lx: -44, rx: 44, ll: 6, rl: 6, ax: -40, ay: -30, bx: 40, by: -30, mo: 0.9, eye: 1.2 };
      for (const k of Object.keys(o) as (keyof Pose)[]) p[k] = lerp(p[k], o[k], mill);
    }
    if (freeze > 0) {
      const o = { ...q, r: 2.5 + sin(t * 3) * 0.02, y: FLOOR - 84, x: 146, gr: 0, lx: -30, ll: 30, rx: 40, rl: 0, ax: -52, ay: -66, ar: PI - 2.5 + PI, bx: 36, by: 30, br: 1.6, sm: 1, mo: 0.3, lb: during(t, 8.2, 8.7, 0.12) };
      for (const k of Object.keys(o) as (keyof Pose)[]) p[k] = lerp(p[k], o[k], freeze);
      handB(p, PEACE);
    }
    const cap = land(t, 0.6);
    return {
      back: (g) => shape(g, [[36, FLOOR + 14], [62, FLOOR - 1], [248, FLOOR - 1], [272, FLOOR + 14]], '#B98A55', 2),
      body: (g) => at(g, 0, cap, 0, 1, () => {
        g.scale(Math.abs(p.sx) < 0.15 ? 0.15 : p.sx, 1);
        shape(g, [[-34, -34], [-34, -66, 34, -66, 34, -34], [10, -42, -10, -42, -34, -34]], '#D2333B', 2.4);
        shape(g, [[-30, -38], [-46, -40, -62, -36, -66, -30], [-50, -28, -40, -30, -28, -32]], '#A51F2A', 2.2);
        oval(g, 0, -59, 3, 2.4, '#fff', 1);
      }),
      front: (g) => {
        const k = Math.max(head, mill);
        if (k < 0.1) return;
        g.globalAlpha *= k * 0.7;
        g.beginPath();
        for (let i = 0; i < 3; i++) {
          const a = t * 9 + i * 2;
          g.moveTo(150 + cos(a) * (74 + i * 8), FLOOR - 40 - i * 34 + sin(a) * 13);
          g.ellipse(150, FLOOR - 40 - i * 34, 74 + i * 8, 13, 0, a, a + 1.3);
        }
        g.lineCap = 'round';
        line(g, 3, '#FFE9A8');
      },
    };
  },
};

const moonwalk: Act = {
  id: 'moonwalk', hr: 'Moonwalk', en: 'Moonwalk',
  run(p, t) {
    still(p, t);
    const go = clamp((t - 1) / 3.4);
    const go2 = clamp((t - 5.6) / 1);
    p.x = lerp(236, 70, go) + (t > 5.6 ? 80 * seg(go2, 0, 1) : 0);
    if (t < 1) p.x = lerp(150, 236, seg(t, 0.1, 1));
    const step = go > 0 && go < 1 ? t * PI * 1.7 : 0;
    const s = sin(step) * during(t, 1, 4.4, 0.2);
    p.lx = -14 + s * 20; p.rx = 14 - s * 20; p.ll = Math.max(0, cos(step)) * 5 * during(t, 1, 4.4, 0.2); p.rl = Math.max(0, -cos(step)) * 5 * during(t, 1, 4.4, 0.2);
    p.y = 179; p.r = -0.09; p.hip = s * 5; p.ex = 2; p.ax = -40 - s * 14; p.ay = 26; p.bx = 40 - s * 14; p.by = 20;
    // okret, pa nagib koji prkosi teži
    const sp = during(t, 4.5, 5.6, 0.2);
    p.sx = lerp(1, cos((t - 4.5) * TAU * 1.82), clamp(sp * 4));
    const lean = during(t, 6.8, 8.6, 0.5);
    p.r = lerp(p.r, 0.72, lean); p.x += lean * 48; p.y += lean * 18; p.lx -= lean * 48; p.rx -= lean * 48;
    const hat = during(t, 0.6, 9.4, 0.4);
    const tip = Math.max(during(t, 0.7, 1.7, 0.3), seg(t, 8.5, 8.8));
    p.bx = lerp(p.bx, 36, tip); p.by = lerp(p.by, -46, tip); p.br = lerp(p.br, -0.5, tip); handB(p, tip > 0.5 ? POINT : OPEN); handA(p, OPEN);
    p.la = p.lb = 0.3; p.sm = 0.9; p.mo = 0.1 + during(t, 5.6, 6.2, 0.15) * 0.6; p.lb = Math.max(p.lb, during(t, 8.9, 9.4, 0.12));
    return {
      back: (g) => {
        g.globalAlpha *= 0.9;
        const f = g.createLinearGradient(0, 0, 0, FLOOR);
        f.addColorStop(0, 'rgba(255,244,214,.34)');
        f.addColorStop(1, 'rgba(255,244,214,.1)');
        g.fillStyle = f;
        g.beginPath();
        g.moveTo(138, -10);
        g.lineTo(162, -10);
        g.lineTo(p.x + 62, FLOOR + 6);
        g.lineTo(p.x - 62, FLOOR + 6);
        g.fill();
        oval(g, p.x, FLOOR + 6, 62, 10, 'rgba(255,244,214,.26)');
      },
      body: (g) => at(g, 0, -(1 - hat) * 160 - tip * 4, -0.1 - tip * 0.1, 1, () => {
        g.scale(Math.max(0.2, Math.abs(p.sx)), 1);
        shape(g, [[-26, -38], [-28, -70, -14, -72, 0, -66], [14, -72, 28, -70, 26, -38]], '#17131A', 2.2, '#000');
        g.fillStyle = '#F7F1E3';
        g.fillRect(-26, -46, 52, 7);
        shape(g, [[-48, -36], [-24, -44, 24, -44, 48, -36], [24, -29, -24, -29, -48, -36]], '#17131A', 2.2, '#000');
      }),
      front: (g) => {
        for (let i = 0; i < 6; i++) {
          const k = (t * 1.4 + i / 6) % 1;
          star(g, p.x + 26 + k * 54, FLOOR - 4 - rnd(i) * 16 - k * 10, 6 * sin(k * PI) * during(t, 1, 4.4, 0.3), t * 3 + i, '#FFE9A8', 4, 0.25, 0);
        }
      },
    };
  },
};

const utezi: Act = {
  id: 'utezi', hr: 'Bodibilder', en: 'Bodybuilder',
  run(p, t) {
    still(p, t);
    const grab = seg(t, 0.7, 1.2);
    const lift = seg(t, 1.5, 2.6) * 0.45 + seg(t, 3.2, 4.4) * 0.55;
    const flat = seg(t, 6.55, 6.75) * (1 - seg(t, 8.1, 8.5));
    const strain = during(t, 1.4, 4.6, 0.4);
    const y = lerp(66, -78, lift) + sin(t * 47) * 2 * strain;
    const bar = flat > 0 || t > 6.55 ? lerp(y, 58, seg(t, 6.55, 6.8)) : y;
    p.ax = lerp(-58, -44, grab); p.bx = lerp(58, 44, grab); p.ay = lerp(24, bar, grab); p.by = p.ay; p.ar = -PI * (1 - lift); p.br = PI * (1 - lift); handA(p, FIST); handB(p, FIST);
    p.y = 178 + 18 * during(t, 0.8, 3.6, 0.5) - 4 * lift + sin(t * 43) * 1.4 * strain; p.lx = -26; p.rx = 26;
    p.red = 0.7 + strain; p.full = strain * 0.75; p.brow = strain; p.sm = lerp(1, -0.7, strain); p.mo = 0.25 + strain * 0.3; p.mw = 1.1; p.la = p.lb = strain * 0.45; p.eye = 1 + strain * 0.12;
    const fly = seg(t, 5.2, 6.4);
    const see = during(t, 5.3, 6.6, 0.25);
    p.ey = -3.4 * see; p.sm = lerp(p.sm, -0.6, see); p.eye += see * 0.4; p.brow = lerp(p.brow, -1, see);
    p.sy = lerp(1, 0.2, flat) + 0.2 * during(t, 8.2, 8.8, 0.2); p.sx = lerp(1, 1.75, flat) - 0.12 * during(t, 8.2, 8.8, 0.2); p.y += flat * 74; p.ll = p.rl = 0; p.diz = during(t, 6.8, 9.1, 0.3);
    if (t > 6.6) {
      const up = seg(t, 8.2, 8.7);
      const hit = seg(t, 6.6, 6.78);
      p.ax = lerp(p.ax, lerp(-92, -56, up), hit); p.bx = lerp(p.bx, lerp(92, 56, up), hit); p.ay = lerp(-78, lerp(6, 20, up), hit); p.by = lerp(-78, lerp(6, -14, up), hit); p.lx = lerp(-26, lerp(-60, -20, up), hit); p.rx = lerp(26, lerp(60, 20, up), hit); thumbs(p, false, up > 0.3); p.br = lerp(PI, PI / 2, up);
    }
    const barrel = (g: G, x: number) => at(g, x, 0, 0, 1, () => {
      shape(g, [[-13, -24], [-19, -8, -19, 8, -13, 24], [13, 24], [19, 8, 19, -8, 13, -24]], '#A8713C', 2.4);
      g.beginPath();
      for (const k of [-15, 0, 15]) {
        g.moveTo(-17, k);
        g.lineTo(17, k);
      }
      line(g, 3, '#57391D');
    });
    const barAt = (g: G, yy: number) => at(g, 0, yy, sin(t * 21) * 0.03 * strain, 1, () => {
      g.beginPath();
      g.moveTo(-86, 0);
      g.quadraticCurveTo(0, -7 * lift, 86, 0);
      line(g, 8, INK);
      g.beginPath();
      g.moveTo(-86, 0);
      g.quadraticCurveTo(0, -7 * lift, 86, 0);
      line(g, 4.6, '#C7CBD6');
      barrel(g, -94);
      barrel(g, 94);
    });
    const barY = t > 6.55 ? lerp(p.y + bar, FLOOR - 26, seg(t, 6.55, 6.8)) : p.y + bar;
    const away = seg(t, 8.8, 9.6);
    return {
      held: (g) => {
        if (t < 6.55) barAt(g, bar);
      },
      front: (g) => {
        if (t >= 6.55) {
          g.globalAlpha *= 1 - away;
          at(g, p.x, Math.min(barY, FLOOR - 26), 0, 1, () => barAt(g, 0));
          g.globalAlpha = 1;
        }
        // muha sleti na šipku – i to je bilo previše
        if (t > 5) {
          const fx = lerp(330, p.x + 6, fly) + sin(t * 9) * 12 * (1 - fly);
          const fy = t < 6.55 ? lerp(20, p.y + bar - 8, fly) : Math.min(barY, FLOOR - 26) - 8 - seg(t, 7.2, 8.4) * 260;
          at(g, fx, fy, 0, 1, () => {
            const f = Math.abs(sin(t * 60));
            oval(g, -4, -5, 3, 5 * f + 1, 'rgba(255,255,255,.8)', 0.8, INK, -0.6);
            oval(g, 4, -5, 3, 5 * f + 1, 'rgba(255,255,255,.8)', 0.8, INK, 0.6);
            oval(g, 0, 0, 5.4, 3.8, '#23202A', 1);
            oval(g, -5, -1, 2, 2, '#D2333B');
          });
        }
        if (strain > 0.3) for (let i = 0; i < 6; i++) {
          const k = (t * 1.7 + i / 6) % 1;
          drop(g, p.x + (i % 2 ? 1 : -1) * (36 + k * 34), p.y - 40 - sin(k * PI) * 22, 3, '#A9DCF2');
        }
        dizzy(g, p.x, p.y - 40, t, p.diz);
      },
    };
  },
};

const raketa: Act = {
  id: 'raketa', hr: 'Čep-raketa', en: 'Cork rocket',
  run(p, t) {
    still(p, t);
    const shake = seg(t, 1.2, 2.8) * (1 - seg(t, 3.2, 3.4));
    const k = t - 3.2;
    p.sc = 0.66; p.gr = 0; p.lx = -20; p.rx = 20; p.ll = p.rl = 26; p.x = 150 + sin(t * 50) * 3.4 * shake; p.y = 96 + cos(t * 44) * 2 * shake;
    handA(p, OPEN); handB(p, OPEN); p.ax = -50; p.bx = 50; p.ay = p.by = -10 - shake * 22; p.ar = -0.4; p.br = 0.4; p.eye = 1 + shake * 0.5; p.sm = 1 - shake * 1.7; p.brow = -shake; p.mo = 0.2 + shake * 0.4;
    let corkOn = true;
    if (k > 0 && t < 4.3) {
      p.y -= 900 * k * k + 160 * k; p.r = 0; p.mo = 1; p.ay = p.by = lerp(p.ay, -56, seg(t, 3.2, 3.45)); p.eye = 1.5;
    } else if (t >= 4.3 && t < 6.6) {
      // leti preko cijelog prizora
      const f = (t - 4.3) / 2.3;
      p.x = lerp(-70, 370, f); p.y = 150 - sin(f * PI) * 96; p.r = lerp(0.5, 2.3, f); p.mo = 1; p.eye = 1.35; p.sm = 1; p.ay = p.by = -56; p.ax = -34; p.bx = 34;
    } else if (t >= 6.6) {
      corkOn = false;
      const d = clamp((t - 6.6) / 0.75);
      p.x = 150; p.sc = 0.8; p.y = lerp(-90, FLOOR - 66, d * d) + sin(clamp((t - 7.35) / 0.8) * PI * 2) * 12 * (1 - clamp((t - 7.35) / 0.8)); p.r = (1 - d) * 4; p.sm = 1; p.mo = 0.5; p.ll = p.rl = 0; p.gr = seg(t, 7.3, 7.6);
      thumbs(p, false, true); p.bx = 56; p.by = -14 - pop(t, 7.9, 0.5) * 8; p.bs = 1.3; p.ay = 20; p.lb = during(t, 8.3, 8.9, 0.12);
    }
    const out = 1 - seg(t, 5.6, 6.4);
    const foam = (g: G, x: number, y: number, r: number) => oval(g, x, y, r, r * 0.92, '#FFF7E6', 1.2, 'rgba(120,80,60,.45)');
    const bath = seg(t, 7.2, 7.6) * (1 - seg(t, 9, 9.7));
    return {
      back: (g) => {
        g.globalAlpha *= out;
        at(g, 150 + sin(t * 50) * 3.4 * shake, FLOOR + 12 + (1 - out) * 60, sin(t * 46) * 0.03 * shake, 1.32, () => bottle(g, 0, 0, 0, 1, '#274B34', '#F0D79A'));
        g.globalAlpha = 1;
        if (k > 0 && k < 3) {
          g.globalAlpha = out;
          for (let i = 0; i < 34; i++) {
            const q = (k * 1.5 + rnd(i)) % 1;
            if (k < rnd(i) * 0.5) continue;
            const a = (rnd(i + 40) - 0.5) * 1.5;
            foam(g, 150 + a * q * 130, 132 - q * 150 * (1 - q * 0.4) + q * q * 150, 5 + q * 12);
          }
          g.globalAlpha = 1;
        }
      },
      behind: (g) => {
        if (!corkOn) return;
        cork(g, 0, 66, 0, 1.75);
        if (k > 0) for (let i = 0; i < 8; i++) {
          const q = (t * 3 + i / 8) % 1;
          foam(g, sin(i * 5) * 8 * (1 + q), 96 + q * 70, 11 * (1 - q) + 2);
        }
      },
      front: (g) => {
        burst(g, 150, 124, k, 96, '#FFE08A', 16);
        if (bath > 0) for (let i = 0; i < 26; i++) {
          const x = 150 + (i - 12.5) * 11;
          foam(g, x, FLOOR + 22 + (1 - bath) * 46 - bath * (26 + 16 * cos((x - 150) / 60)) + sin(t * 3 + i) * 2, 13 + rnd(i) * 8);
        }
        if (bath > 0) at(g, p.x, p.y + 28, p.r, bath * p.sc, () => [[-14, 2], [14, 2], [-6, 8], [6, 8], [0, 14]].forEach(([a, b]) => foam(g, a, b, 9)));
      },
    };
  },
};

const junak: Act = {
  id: 'junak', hr: 'Supergrozd', en: 'Super grape',
  run(p, t) {
    still(p, t);
    const fly = seg(t, 1.3, 2.1) * (1 - seg(t, 6.3, 7));
    const bonk = during(t, 5.2, 6.4, 0.12);
    const pose = seg(t, 6.9, 7.2) * (1 - seg(t, 9.1, 9.5));
    p.y = lerp(p.y + 14 * during(t, 0.6, 1.5, 0.35), 138 + sin(t * 3) * 14, fly); p.x = lerp(150, 146 + sin(t * 1.7) * 26, fly); p.r = lerp(0, 1.02 + sin(t * 3) * 0.1, fly) + bonk * -0.7; p.gr = 1 - fly; p.lx = lerp(-20, -12, fly); p.rx = lerp(20, 12, fly);
    p.ll = fly * -6 + sin(t * 9) * 4 * fly; p.rl = fly * -6 - sin(t * 9) * 4 * fly;
    handA(p, FIST); handB(p, FIST); p.bx = lerp(58, 26, fly); p.by = lerp(22, -92, fly); p.br = lerp(2.2, 0, fly); p.bs = 1 + fly * 0.5; p.ax = lerp(-58, -42, fly); p.ay = lerp(22, 34, fly); p.ar = lerp(-2.2, PI, fly);
    p.brow = 0.6 * (1 - bonk); p.eye = 1 + bonk * 0.5; p.diz = bonk; p.sm = 1 - bonk * 1.6; p.mo = 0.3 + bonk * 0.4;
    // junačko prizemljenje; plašt mu padne na lice
    p.y += pose * 26 * during(t, 6.9, 8, 0.25); p.lx -= pose * 14; p.rx += pose * 14;
    p.ax = lerp(p.ax, -50, pose); p.ay = lerp(p.ay, 14, pose); p.bx = lerp(p.bx, 50, pose); p.by = lerp(p.by, 14, pose);
    const cover = during(t, 7.8, 9, 0.35);
    p.ax = lerp(p.ax, -74, cover); p.bx = lerp(p.bx, 74, cover); p.ay += cover * (-34 + sin(t * 16) * 14); p.by += cover * (-34 - sin(t * 16) * 14); if (cover > 0.3) { handA(p, OPEN); handB(p, OPEN); }
    const wave = (i: number) => sin(t * 9 - i) * (5 + fly * 7);
    return {
      back: (g) => {
        g.globalAlpha = fly;
        g.fillStyle = 'rgba(70,130,190,.42)';
        g.fillRect(-10, -10, 320, 320);
        for (let i = 0; i < 6; i++) {
          const x = 380 - ((t * (90 + rnd(i) * 120) + rnd(i + 4) * 460) % 460);
          at(g, x, 30 + rnd(i + 8) * 230, 0, 0.6 + rnd(i + 2) * 0.7, () => {
            g.fillStyle = 'rgba(255,255,255,.75)';
            for (const [a, b, r] of [[0, 0, 18], [20, -6, 22], [42, 0, 17], [22, 7, 20]]) {
              g.beginPath();
              g.arc(a, b, r, 0, TAU);
              g.fill();
            }
          });
        }
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const x = 340 - ((t * 420 + i * 97) % 420);
          g.moveTo(x, 20 + i * 34);
          g.lineTo(x + 42, 20 + i * 34);
        }
        line(g, 2, 'rgba(255,255,255,.6)');
        g.globalAlpha = 1;
      },
      behind: (g) => {
        const k = seg(t, 0.5, 1);
        g.globalAlpha *= k * (1 - cover);
        shape(g, [[-26, -34], [-50 + wave(1), 0, -62 + wave(2), 50, -56 + wave(3), 92 + fly * 34], [-20 + wave(4), 84 + fly * 40, 20 + wave(5), 100 + fly * 30, 52 + wave(3), 90 + fly * 34], [58 + wave(2), 50, 46 + wave(1), 0, 26, -34]], '#D2333B', 2.4);
        g.globalAlpha /= Math.max(0.01, k * (1 - cover));
      },
      body: (g) => {
        g.globalAlpha *= seg(t, 0.6, 1);
        shape(g, [[-15, 27], [15, 27], [19, 35], [0, 53], [-19, 35]], '#FFD23F', 2);
        at(g, 0, 37, 0, 1, () => {
          g.font = '900 17px "Arial Black", Arial, sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillStyle = '#C2182F';
          g.fillText('G', 0, 1);
        });
        if (cover > 0.01) {
          g.globalAlpha *= cover;
          shape(g, [[-44, -60], [-20, -72, 20, -72, 44, -60], [58 + wave(1) * 0.4, -10, 56, 30, 48 + wave(2) * 0.5, 44], [20, 36, -20, 52, -48 + wave(3) * 0.5, 42], [-56, 20, -58, -20, -44, -60]], '#D2333B', 2.4);
        }
      },
      front: (g) => {
        // sudar s čepom u zraku
        const kx = t < 5.25 ? lerp(340, p.x + 46, clamp((t - 4.4) / 0.85)) : p.x + 46 + (t - 5.25) * 90;
        if (t > 4.4 && t < 6.8) cork(g, kx, t < 5.25 ? 92 : 92 + (t - 5.25) ** 2 * 320 - (t - 5.25) * 110, t * 7, 1.2);
        burst(g, p.x + 46, 96, t - 5.22, 60, '#FFE08A');
        dizzy(g, p.x + 30, p.y - 54, t, bonk);
        const dust = t - 6.95;
        if (dust > 0 && dust < 0.8) for (let i = 0; i < 8; i++) {
          g.globalAlpha = 1 - dust / 0.8;
          oval(g, p.x + (i - 3.5) * 22 * (0.6 + dust), FLOOR - dust * 14, 9 + dust * 9, 7 + dust * 6, '#EFE4DC');
        }
        g.globalAlpha = 1;
      },
    };
  },
};

const detektiv: Act = {
  id: 'detektiv', hr: 'Detektiv', en: 'Detective',
  run(p, t) {
    still(p, t);
    const walk = during(t, 0.8, 4.6, 0.4);
    const s = sin(t * 9);
    p.x = t < 4.6 ? lerp(150, 80, seg(t, 0.5, 1.6)) + 130 * seg(t, 2, 4.4) : lerp(210, 150, seg(t, 5, 6)); p.y += 6 * walk; p.r = 0.16 * walk; p.ll = Math.max(0, s) * 13 * walk; p.rl = Math.max(0, -s) * 13 * walk;
    const eye = during(t, 5, 7.4, 0.4);
    p.bx = lerp(66 + s * 3, 15, eye); p.by = lerp(16, 26, eye); p.br = lerp(0.9, 0.1, eye); handB(p, FIST);
    p.ax = -46; p.ay = 22; p.ar = 0.5; handA(p, POINT); p.ex = 2.2 * walk + sin(t * 4) * 2.4 * eye; p.ey = 2 * walk; p.sm = 0.3; p.mo = 0.1; p.brow = 0.5 * walk; p.la = 0.35 * walk; p.lb = 0.2 * walk; p.mw = 0.8;
    const aha = seg(t, 7.5, 7.8);
    p.ax = lerp(p.ax, -52, aha); p.ay = lerp(p.ay, -66 - Math.abs(sin(t * 9)) * 7, aha); p.ar = lerp(p.ar, -0.1, aha); p.sm = lerp(p.sm, 1, aha); p.mo = lerp(p.mo, 0.7, aha); p.y -= pop(t, 7.5, 0.5) * 10 * (1 - seg(t, 8, 8.4)); p.eye = 1 + aha * 0.2;
    const hx = lerp(24, 0, eye) / Math.hypot(lerp(24, 0, eye), lerp(34, 44, eye));
    const hy = -lerp(34, 44, eye) / Math.hypot(lerp(24, 0, eye), lerp(34, 44, eye));
    const lx = p.bx + lerp(24, 0, eye);
    const ly = p.by - lerp(34, 44, eye);
    const hat = land(t, 0.5);
    return {
      back: (g) => {
        // tragovi vinskih stopala vode ravno do njega
        for (let i = 0; i < 9; i++) {
          g.globalAlpha = seg(t, 1.1 + i * 0.36, 1.4 + i * 0.36) * (1 - seg(t, 8.6, 9.3));
          oval(g, 72 + i * 18, FLOOR + 10 + (i % 2) * 8, 8, 4, WINE);
        }
        g.globalAlpha = 1;
      },
      body: (g) => at(g, 0, hat, 0, 1, () => {
        shape(g, [[-36, -36], [-36, -76, 36, -76, 36, -36]], '#A07A4A', 2.4);
        g.beginPath();
        for (const k of [-20, 0, 20]) {
          g.moveTo(k, -64 + Math.abs(k) * 0.2);
          g.lineTo(k * 1.2, -38);
        }
        g.moveTo(-34, -50);
        g.lineTo(34, -50);
        line(g, 2, '#6B4A2E');
        shape(g, [[-30, -40], [-56, -40, -62, -28, -60, -24], [-44, -28, -34, -30, -24, -34]], '#8C6637', 2.2);
        shape(g, [[30, -40], [56, -40, 62, -28, 60, -24], [44, -28, 34, -30, 24, -34]], '#8C6637', 2.2);
        shape(g, [[0, 5], [-7, 0, -17, 3, -23, 12], [-14, 13, -6, 13, 0, 9], [6, 13, 14, 13, 23, 12], [17, 3, 7, 0, 0, 5]], '#3A2416', 1.4);
      }),
      held: (g) => {
        g.beginPath();
        g.moveTo(p.bx, p.by);
        g.lineTo(lx - hx * 24, ly - hy * 24);
        line(g, 7, INK);
        g.beginPath();
        g.moveTo(p.bx, p.by);
        g.lineTo(lx - hx * 24, ly - hy * 24);
        line(g, 4.4, '#9A7646');
        const r = 24;
        oval(g, lx, ly, r, r, 'rgba(205,232,240,.3)');
        if (eye > 0.02) {
          g.save();
          oval(g, lx, ly, r, r);
          g.clip();
          g.globalAlpha *= eye;
          oval(g, lx, ly, r, r, '#fff');
          oval(g, lx + p.ex * 2.4, ly + 1, 12, 12, '#7A5230', 1.4);
          oval(g, lx + p.ex * 2.4, ly + 1, 6.4, 6.4, '#1A0E12');
          oval(g, lx + p.ex * 2.4 - 3, ly - 3, 2.6, 2.6, '#fff');
          const lid = during(t, 6.1, 6.4, 0.1);
          g.fillStyle = '#7B2A56';
          g.fillRect(lx - r, ly - r - 1, r * 2, r * 2.1 * lid);
          g.restore();
        }
        oval(g, lx, ly, r, r, undefined, 6, INK);
        oval(g, lx, ly, r, r, undefined, 3.4, GOLD);
        g.beginPath();
        g.arc(lx, ly, r - 6, -2.4, -1.6);
        line(g, 3, 'rgba(255,255,255,.8)');
      },
      front: (g) => {
        if (aha > 0) big(g, '!', p.x + 62, 80, 58 * pop(t, 7.5, 0.6) * (1 - seg(t, 9, 9.4)) + 0.5, 0.15);
      },
    };
  },
};

const bacva: Act = {
  id: 'bacva', hr: 'Gazi grožđe', en: 'Stomping grapes',
  run(p, t) {
    still(p, t);
    const stomp = 1 - seg(t, 4.4, 4.8);
    const s = sin(t * PI * 2.4);
    p.sc = 0.86; p.y = 146 - Math.abs(s) * 17 * stomp; p.r = s * 0.12 * stomp; p.hip = s * 8 * stomp; p.gr = 0; p.ll = Math.max(0, s) * 22 * stomp; p.rl = Math.max(0, -s) * 22 * stomp;
    p.ax = -62; p.ay = -28 + s * 20 * stomp; p.ar = -0.4; p.bx = 62; p.by = -28 - s * 20 * stomp; p.br = 0.4; handA(p, OPEN); handB(p, OPEN); p.mo = 0.6;
    // izvuče malog rođaka i shvati što radi
    const pick = seg(t, 4.8, 5.6);
    const horror = during(t, 5.8, 7.6, 0.2);
    const hug = seg(t, 7.8, 8.4);
    const dip = during(t, 4.5, 5.4, 0.4);
    p.y += dip * 24; p.by = lerp(p.by, 36, dip); if (t > 5) p.by = lerp(lerp(36, -4, seg(t, 5.1, 5.7)), 26, hug);
    if (t > 4.8) { handB(p, FIST); p.br = 0.9; p.bx = lerp(lerp(62, 58, pick), 26, hug); }
    p.ex = 2.8 * during(t, 5.3, 7.4, 0.3); p.eye = 1 + horror * 0.6; p.sm = 1 - horror * 1.9; p.mo = lerp(0.35, 0.75, horror); p.brow = -horror; p.ay = lerp(p.ay, -22, horror); p.ax = lerp(p.ax, -34, horror);
    p.la = p.lb = hug * 0.95; p.r += hug * sin(t * 4) * 0.1; if (hug > 0) { p.ax = lerp(p.ax, -10, hug); p.ay = lerp(p.ay, 30, hug); p.mo = 0.1; p.sm = 1; p.ex = 0; }
    const kid = (g: G, x: number, y: number, k: number) => at(g, x, y, sin(t * 6) * 0.1, k, () => {
      oval(g, 0, 0, 13, 13, '#9E4A78', 1.8);
      oval(g, -4.5, -3, 4, 4.6, '#fff', 1);
      oval(g, 4.5, -3, 4, 4.6, '#fff', 1);
      oval(g, -4.8, -2.6, 1.8, 2, INK);
      oval(g, 4.2, -2.6, 1.8, 2, INK);
      g.beginPath();
      if (hug > 0.5) g.arc(0, 3, 4, 0.2, PI - 0.2);
      else g.arc(0, 8, 3.6, PI + 0.3, TAU - 0.3);
      line(g, 1.6, INK);
      if (hug < 0.5) drop(g, 9, 3 + ((t * 2) % 1) * 7, 1.8, '#A9DCF2');
    });
    return {
      back: (g) => oval(g, 150, 212, 96, 17, '#5A0E2A', 2.4),
      held: (g) => {
        if (t > 5.05) kid(g, p.bx + lerp(6, -10, hug), p.by - 17, 1);
      },
      front: (g) => {
        g.save();
        // sok i bobice u bačvi
        g.beginPath();
        g.ellipse(150, 212, 95, 17, 0, 0, PI);
        g.lineTo(55, 206);
        g.quadraticCurveTo(150, 216 + sin(t * 7) * 4, 245, 206);
        g.fillStyle = 'rgba(142,16,58,.96)';
        g.fill();
        for (let i = 0; i < 11; i++) oval(g, 68 + i * 16.4, 214 + sin(i * 2) * 5 + sin(t * 8 + i) * 2 * stomp, 9, 8, i % 2 ? '#8A2F5C' : '#6B2148', 1.4);
        shape(g, [[54, 212], [62, 236, 64, 268, 68, 288], [232, 288], [236, 268, 238, 236, 246, 212], [220, 234, 80, 234, 54, 212]], '#A8713C', 2.6);
        g.beginPath();
        for (let i = 1; i < 7; i++) {
          g.moveTo(54 + i * 27, 223 + sin((i / 7) * PI) * 7);
          g.lineTo(68 + i * 23.4, 287);
        }
        line(g, 1.6, 'rgba(60,34,14,.7)');
        g.beginPath();
        g.moveTo(62, 242);
        g.quadraticCurveTo(150, 262, 238, 242);
        g.moveTo(66, 270);
        g.quadraticCurveTo(150, 288, 234, 270);
        line(g, 6, '#4A4A54');
        g.restore();
        for (let i = 0; i < 14; i++) {
          const k = (t * 1.2 + rnd(i)) % 1;
          g.globalAlpha = stomp * clamp((1 - k) * 4);
          drop(g, 150 + (rnd(i + 3) - 0.5) * (120 + k * 150), 206 - sin(k * PI) * (40 + rnd(i + 6) * 60) + k * 30, 2.4 + rnd(i) * 3, '#D0305F');
        }
        g.globalAlpha = 1;
        for (let i = 0; i < 3; i++) {
          const k = clamp((t - 8.2 - i * 0.3) / 1.1);
          if (k > 0 && k < 1) at(g, 188 + i * 13, 120 - k * 60, sin(k * 6) * 0.3, sin(k * PI) * 1.2, () => shape(g, [[0, 8], [-14, -4, -8, -14, 0, -6], [8, -14, 14, -4, 0, 8]], '#F2607D', 1.6));
        }
      },
    };
  },
};

const flamenko: Act = {
  id: 'flamenko', hr: 'Flamenko', en: 'Flamenco',
  run(p, t) {
    still(p, t);
    const s = sin(t * PI * 2);
    const tap = during(t, 5, 7, 0.3);
    const q = sin(t * PI * 9);
    p.hip = s * 11; p.r = s * 0.1; p.y = 177 - Math.abs(q) * 4 * tap; p.ll = Math.max(0, tap > 0.1 ? q : s) * 14; p.rl = Math.max(0, tap > 0.1 ? -q : -s) * 14;
    const c = t * PI;
    p.ax = -44 - cos(c) * 16; p.ay = -58 + sin(c) * 26; p.ar = -0.4 + sin(t * 8) * 0.5; p.bx = 44 - cos(c) * 16; p.by = -58 - sin(c) * 26; p.br = 0.4 - sin(t * 8) * 0.5; handA(p, OPEN); handB(p, OPEN);
    p.la = p.lb = 0.55; p.brow = 0.5; p.sm = 0.2; p.mo = 0.04; p.ex = s * 2;
    const spin = during(t, 3.2, 4.8, 0.25);
    p.sx = lerp(1, cos((t - 3.2) * TAU * 1.25), clamp(spin * 4));
    const end = seg(t, 7.2, 7.45);
    if (end > 0) {
      Object.assign(p, { hip: lerp(p.hip, -14, end), r: lerp(p.r, 0.16, end), bx: lerp(p.bx, 34, end), by: lerp(p.by, -84, end), br: lerp(p.br, -0.4, end), ax: lerp(p.ax, -58, end), ay: lerp(p.ay, 22, end), ar: lerp(p.ar, -2.4, end), ll: 0, rl: 0, rx: 34, lb: during(t, 8.3, 8.9, 0.12) + 0.3 });
    }
    const skirt = (g: G) => at(g, p.hip * 0.8, 26, 0, 1, () => {
      for (let i = 2; i >= 0; i--) {
        const w = 44 + i * 13 + spin * 16;
        const y = 8 + i * 13;
        g.beginPath();
        g.moveTo(-34 - i * 5, y - 13);
        for (let k = 0; k <= 10; k++) {
          const x = lerp(-w, w, k / 10);
          g.quadraticCurveTo(x - w / 10, y + 9 + sin(t * 8 + k + i) * 3, x, y + 1 + sin(t * 8 + k) * 2);
        }
        g.lineTo(34 + i * 5, y - 13);
        g.closePath();
        g.fillStyle = ['#D2333B', '#1F1418', '#D2333B'][i];
        g.fill();
        g.lineJoin = 'round';
        line(g, 1.8, INK);
      }
    });
    const cast = (g: G, x: number, y: number) => {
      const k = Math.abs(sin(t * 18)) * 4;
      cork(g, x - 6 - k * 0.5, y - 9, 0.3, 0.55);
      cork(g, x + 6 + k * 0.5, y - 9, -0.3, 0.55);
    };
    return {
      body: (g) => {
        const k = seg(t, 0.4, 1);
        g.globalAlpha *= k;
        skirt(g);
        // ruža u zubima
        at(g, 0, 15, sin(t * 6) * 0.05, 1, () => {
          g.scale(p.sx, 1);
          g.beginPath();
          g.moveTo(-26, 2);
          g.quadraticCurveTo(0, -3, 20, 1);
          line(g, 3.4, INK);
          g.beginPath();
          g.moveTo(-26, 2);
          g.quadraticCurveTo(0, -3, 20, 1);
          line(g, 1.8, '#5E8A3E');
          oval(g, 27, 0, 9.5, 9, '#D2333B', 1.8);
          g.beginPath();
          g.arc(27, 0, 5.4, 0, 4.6);
          g.moveTo(29, 0);
          g.arc(27, 0, 2, 0, 5);
          line(g, 1.4, '#7A0F1E');
        });
        // češalj i cvijet
        g.scale(p.sx, 1);
        shape(g, [[-16, -46], [-22, -72, 14, -76, 18, -48]], '#2A1A1E', 2, '#000');
        for (let i = 0; i < 5; i++) oval(g, -24 + cos((i * TAU) / 5) * 6, -44 + sin((i * TAU) / 5) * 6, 5.5, 5.5, '#FF7B8A', 1.2);
        oval(g, -24, -44, 3.6, 3.6, '#FFD23F');
      },
      held: (g) => {
        g.globalAlpha *= 1 - end;
        cast(g, p.ax, p.ay);
        cast(g, p.bx, p.by);
      },
      front: (g) => {
        // publika baca ruže
        for (let i = 0; i < 7; i++) {
          const k = t - 7.5 - i * 0.16;
          if (k < 0 || k > 1.6) continue;
          const side = i % 2 ? 1 : -1;
          const [a, b] = fling(150 + side * 170, 230, -side * (120 + rnd(i) * 90), -300 - rnd(i + 4) * 90, k, 480);
          g.globalAlpha = clamp((1.6 - k) * 4);
          at(g, a, Math.min(b, FLOOR + 8), k * 6 * side * (b < FLOOR ? 1 : 0), 1, () => {
            g.beginPath();
            g.moveTo(0, 0);
            g.lineTo(-20, 5);
            line(g, 2.2, '#5E8A3E');
            oval(g, 2, 0, 7, 6.6, '#E0415A', 1.5);
          });
        }
        g.globalAlpha = 1;
      },
    };
  },
};

const balerina: Act = {
  id: 'balerina', hr: 'Balerina', en: 'Ballerina',
  run(p, t) {
    still(p, t);
    const spin = seg(t, 3.6, 4.4) * (1 - seg(t, 8, 8.4));
    const leap = during(t, 1.4, 3.2, 0.5);
    const w = t < 4 ? 0 : (t - 4) ** 2 * 2.4 + (t - 4) * 3;
    const dig = seg(t, 5.6, 7) * (1 - seg(t, 8.4, 8.9));
    p.x = 150 - 60 * seg(t, 0.6, 1.4) + 120 * seg(t, 1.6, 2.9) - 60 * seg(t, 3.1, 3.9);
    p.y = 170 - leap * 58; p.gr = 1 - leap; p.r = 0.12 * leap;
    p.lx = lerp(-8, -58, leap); p.rx = lerp(8, 58, leap); p.ll = lerp(0, 20, leap); p.rl = lerp(0, 20, leap);
    p.ax = lerp(-34, -66, leap); p.ay = lerp(-66, -34, leap); p.ar = lerp(0.9, -0.9, leap); p.bx = lerp(34, 66, leap); p.by = lerp(-66, -34, leap); p.br = lerp(-0.9, 0.9, leap); handA(p, [1, 0.8, 0.9, 1, 1]); handB(p, [1, 0.8, 0.9, 1, 1]);
    p.la = p.lb = 0.9 * (1 - spin) * (1 - seg(t, 7, 7.4)); p.sm = 0.8; p.mo = 0.06; p.mw = 0.8;
    // pirueta sve brža – i zabuši se u pod
    p.sx = lerp(1, cos(w), clamp(spin * 3)); p.rx = lerp(p.rx, 26 * cos(w), spin); p.rl = lerp(p.rl, 26, spin); p.lx = lerp(p.lx, 0, spin); p.ax = lerp(p.ax, -30 * cos(w), spin); p.bx = lerp(p.bx, 30 * cos(w), spin);
    p.y += dig * 88; p.eye = 1 + during(t, 5.6, 9, 0.4) * 0.5; if (t > 5.6) p.la = p.lb = 0;
    if (t > 7) {
      p.sx = lerp(cos(w), 1, seg(t, 7, 7.3)); p.ex = sin(t * 5) * 3; p.sm = 0.8 - 1.6 * during(t, 7, 8.6, 0.3); p.ax = lerp(p.ax, -34, seg(t, 7, 7.3)); p.bx = lerp(p.bx, 34, seg(t, 7, 7.3));
    }
    p.y -= pop(t, 8.4, 0.6) * 10 * (1 - seg(t, 9, 9.4));
    return {
      clip: FLOOR + 3,
      behind: (g) => at(g, 0, 26, 0, 1, () => {
        g.globalAlpha *= seg(t, 0.4, 0.9);
        const rx = 74 + spin * 8;
        for (let i = 0; i < 3; i++) oval(g, 0, i * 4, rx - i * 7, 14 - i * 2 + sin(t * 6) * 1.5, ['#F7B7CB', '#FBD3DF', '#F7B7CB'][i], 1.4, '#C76B88');
      }),
      body: (g) => {
        g.globalAlpha *= seg(t, 0.4, 0.9);
        g.beginPath();
        g.ellipse(0, 28, 74 + spin * 8, 14, 0, 0, PI);
        g.fillStyle = 'rgba(251,211,223,.94)';
        g.fill();
        g.lineCap = 'round';
        for (let i = 0; i < 13; i++) {
          const a = (i / 12) * PI + sin(w) * 0.1;
          g.moveTo(cos(a) * 34, 28 + sin(a) * 4);
          g.lineTo(cos(a) * (72 + spin * 8), 28 + sin(a) * 13);
        }
        line(g, 1.2, '#D98AA3');
        at(g, 0, -47, 0, 1, () => {
          shape(g, [[-20, 4], [-22, -14], [-10, -4], [0, -20], [10, -4], [22, -14], [20, 4]], '#FFE08A', 1.8);
          oval(g, 0, -4, 2.6, 2.6, '#F2607D');
        });
      },
      front: (g) => {
        if (dig > 0.02) for (let i = 0; i < 12; i++) {
          const k = (t * 1.8 + rnd(i)) % 1;
          g.globalAlpha = during(t, 5.6, 7.1, 0.3) * (1 - k);
          at(g, p.x + (rnd(i + 5) - 0.5) * 190 * k, FLOOR - sin(k * PI) * 46, k * 8 + i, 1, () => {
            g.fillStyle = '#B98A55';
            g.fillRect(-5, -2, 10, 4);
          });
        }
        g.globalAlpha = 1;
        if (dig > 0.02) for (let i = 0; i < 9; i++) oval(g, p.x + (i - 4) * 15, FLOOR + 3 + Math.abs(i - 4), 10 * dig, 6 * dig, '#8C6235', 1.4);
      },
    };
  },
};

const selfie: Act = {
  id: 'selfie', hr: 'Selfi', en: 'Selfie',
  run(p, t) {
    const shots = [2, 3.5, 5, 6.5];
    still(p, t);
    const n = shots.filter((s) => t > s + 0.35).length;
    const ch = (i: number) => (i === 0 ? 1 - seg(t, 2.3, 2.6) : seg(t, shots[i - 1] + 0.3, shots[i - 1] + 0.6) * (i < 4 ? 1 - seg(t, shots[i] + 0.3, shots[i] + 0.6) : 1));
    p.ax = -62; p.ay = -44 + sin(t * 3) * 3; p.ar = -0.2; handA(p, FIST); p.r = -0.1; p.ex = -2.6; p.ey = -1.6;
    const [duck, tongue, cool, horror, fall] = [0, 1, 2, 3, 4].map(ch);
    p.sm = 0.2 * duck + tongue + 0.7 * cool - horror; p.mo = 0.42 * duck + 0.95 * tongue + 0.05 * cool + 0.9 * horror + 0.4 * fall; p.mw = 0.5 * duck + tongue + 0.9 * cool + 1.1 * horror + fall;
    p.la = 0.5 * duck + 0.4 * cool; p.lb = 0.5 * duck + tongue + 0.4 * cool; p.eye = 1 + 0.5 * horror; p.brow = 0.7 * cool - horror;
    p.bx = 48 * duck + 62 * tongue + 50 * cool + 34 * horror + 56 * fall; p.by = 20 * duck - 40 * tongue + 10 * cool - 12 * horror - 20 * fall; p.br = 2.4 * duck + (0.25 + sin(t * 9) * 0.2) * tongue + 1.57 * cool + 0.4 * horror + 0.4 * fall;
    handB(p, tongue > 0.5 ? PEACE : cool > 0.5 ? THUMB : OPEN); p.bs = 1 + 0.4 * tongue;
    p.hip = -10 * duck + 9 * tongue; p.r += 0.14 * tongue - 0.1 * duck;
    // korak unatrag previše
    const trip = seg(t, 7.3, 7.7) * (1 - seg(t, 8.7, 9.2));
    p.r += trip * 1.45; p.y += trip * 46; p.x += trip * 20; p.gr = 1 - trip; p.lx -= trip * 6; p.ll = p.rl = trip * 26 + sin(t * 15) * 6 * trip; p.diz = trip;
    const face = (g: G, i: number) => {
      oval(g, 0, 2, 15, 16, '#8A2F5C', 1.4);
      oval(g, -5, -3, 4, i === 3 ? 6 : 4.4, '#fff', 1);
      if (i === 1) {
        g.beginPath();
        g.moveTo(2, -2);
        g.lineTo(9, -4);
        line(g, 1.8, INK);
      } else oval(g, 5, -3, 4, i === 3 ? 6 : 4.4, '#fff', 1);
      oval(g, -5, -3, 1.6, 1.8, INK);
      if (i !== 1) oval(g, 5, -3, 1.6, 1.8, INK);
      oval(g, 0, 9, i === 0 ? 3 : i === 2 ? 6 : 5, i === 2 ? 1.2 : i === 0 ? 3 : 4.6, i === 1 ? '#E8657F' : '#3A0A1C', 1);
    };
    return {
      back: (g) => {
        // izleti fotografija za fotografijom
        for (let i = 0; i < n; i++) {
          const k = t - shots[i] - 0.35;
          const x = [60, 236, 90, 214][i];
          const y = [84, 96, 170, 186][i];
          const q = pop(k, 0, 0.6);
          at(g, lerp(100, x, seg(k, 0, 0.5)), lerp(120, y, seg(k, 0, 0.5)), (rnd(i) - 0.5) * 0.7, q * 1.15, () => {
            box(g, -24, -28, 48, 58, 3, '#FFFAF2', 1.6);
            g.fillStyle = ['#7FB7A3', '#F2B134', '#6E7DB8', '#C65B5B'][i];
            g.fillRect(-19, -23, 38, 38);
            g.save();
            g.beginPath();
            g.rect(-19, -23, 38, 38);
            g.clip();
            face(g, i);
            g.restore();
          });
        }
      },
      held: (g) => at(g, p.ax - 2, p.ay - 16, -0.16, 1, () => {
        box(g, -14, -24, 28, 46, 5, '#1B1B22', 2, '#000');
        oval(g, -7, -17, 3, 3, '#3B4A66', 1, '#555');
        oval(g, 0, 2, 4, 5, '#C9D3E8');
      }),
      front: (g) => {
        const f = Math.max(...shots.map((s) => during(t, s, s + 0.42, 0.1)));
        if (f > 0) {
          g.globalAlpha *= f * 0.6;
          g.fillStyle = '#fff';
          g.fillRect(-10, -10, 320, 320);
          star(g, p.x + p.ax, p.y + p.ay - 30, 60 * f, 0.4, '#fff', 8, 0.2, 0);
          g.globalAlpha = 1;
        }
        dizzy(g, p.x + 34, p.y - 34, t, trip);
      },
    };
  },
};

const zongler: Act = {
  id: 'zongler', hr: 'Žongler', en: 'Juggler',
  run(p, t) {
    still(p, t);
    const n = 3;
    const T = 1.05;
    const more = seg(t, 3.4, 3.9);
    const fail = seg(t, 7, 7.2);
    p.ax = -46 + sin(t * 6) * 9; p.bx = 46 + sin(t * 6 + 1) * 9; p.ay = 12 + sin(t * 12) * 7; p.by = 12 - sin(t * 12) * 7; p.ar = -0.5; p.br = 0.5; handA(p, OPEN); handB(p, OPEN);
    p.y = 182; p.hip = sin(t * 6) * 5; p.ex = sin(t * 6) * 2.4; p.ey = -3.2; p.sm = 0.7; p.mo = 0.25 + more * 0.3; p.eye = 1 + more * 0.3; p.rl = more * 22 * (1 - fail); p.r = more * sin(t * 7) * 0.08 * (1 - fail);
    // svi mu redom padnu na glavu, zadnji ravno u usta
    const bops = [7.25, 7.65, 8.05];
    const bop = Math.max(...bops.map((b) => during(t, b, b + 0.3, 0.09)));
    p.sy = 1 - bop * 0.2; p.sx = 1 + bop * 0.14; p.y += bop * 8; if (bop > 0.1) p.la = p.lb = bop * 0.9;
    if (t > 7) { p.ax = lerp(p.ax, -54, fail); p.bx = lerp(p.bx, 54, fail); p.ay = lerp(p.ay, 24, fail); p.by = lerp(p.by, 24, fail); p.sm = 0.7 - 1.3 * during(t, 7.1, 8.5, 0.2); p.ey = -3 * (1 - seg(t, 8.8, 9)); }
    p.mo = Math.max(p.mo * (1 - fail), during(t, 8.2, 8.75, 0.2)); p.mw = 1; p.diz = during(t, 7.5, 8.4, 0.2);
    const things: ((g: G, x: number, y: number, r: number) => void)[] = [
      (g, x, y) => oval(g, x, y, 12, 12, '#96366A', 1.8),
      (g, x, y, r) => cork(g, x, y, r, 1),
      (g, x, y) => oval(g, x, y, 11, 11, '#A9B94F', 1.8),
      (g, x, y, r) => at(g, x, y, r, 0.52, () => bottle(g, 0, 50, 0, 1)),
      (g, x, y, r) => glass(g, x, y, r, 0.62, 0),
    ];
    return { front: (g) => {
      things.forEach((d, i) => {
        const late = i >= n;
        if (late && more < 0.01) return;
        const count = lerp(3, 5, more);
        const k = (t / T + i / count) % 2;
        const u = k % 1;
        const dir = k < 1 ? 1 : -1;
        let x = p.x + dir * lerp(-46, 46, u);
        let y = p.y + 2 - sin(u * PI) * (118 + more * 26);
        let r = t * 5 + i;
        if (late) y = lerp(-60, y, more);
        if (fail > 0) {
          if (i < 3) {
            const b = bops[i];
            const q = t - b;
            if (q < 0) {
              x = lerp(x, p.x, fail); y = lerp(y, lerp(-30, p.y - 54, clamp(1 + q / 0.4) ** 2), fail);
            } else [x, y] = fling(p.x, p.y - 54, (i - 0.9) * 150, -170, q);
          } else if (i === 3) {
            [x, y] = fling(x, y, 90, -80, t - 7);
          } else [x, y] = fling(x, y, -90, -80, t - 7);
        }
        if (y < 380) d(g, x, y, r);
      });
      // bobica ravno u usta
      const m = clamp((t - 8.1) / 0.5);
      if (m > 0 && m < 1) oval(g, p.x, lerp(-20, p.y + 16, m * m), 8, 8, '#96366A', 1.6);
      dizzy(g, p.x, p.y - 62, t, p.diz);
    } };
  },
};

const rock: Act = {
  id: 'rock', hr: 'Rock-zvijezda', en: 'Rock star',
  run(p, t) {
    still(p, t);
    const play = 1 - seg(t, 5.8, 6.1);
    const b = sin(t * PI * 4);
    const hits = [6.6, 7.2, 7.8];
    const swing = Math.max(...hits.map((h) => (t < h ? seg(t, h - 0.42, h - 0.12) * (1 - seg(t, h - 0.12, h)) : 0)));
    p.y = 176 + Math.max(0, b) * 7 * play; p.r = b * 0.11 * play; p.lx = -34; p.rx = 34; p.rl = Math.max(0, sin(t * PI * 2)) * 8 * play;
    p.bx = 20; p.by = 30 + sin(t * 30) * 11; p.br = -1; handB(p, FIST); p.ax = -66 + sin(t * 5) * 9; p.ay = 4 + sin(t * 5) * 4; p.ar = -1.4; handA(p, FIST);
    p.mo = 0.75; p.mw = 1.15; p.sm = 0.6; p.la = p.lb = 0.3 * play; p.brow = 0.8;
    // razbije gitaru
    const smash = seg(t, 5.8, 6.1) * (1 - seg(t, 8, 8.3));
    const low = Math.max(...hits.map((h) => during(t, h - 0.06, h + 0.24, 0.07)));
    if (smash > 0) {
      const y = lerp(10, -84, swing) + low * 34;
      p.ax = lerp(p.ax, -12, smash); p.ay = lerp(p.ay, y, smash); p.bx = lerp(p.bx, 14, smash); p.by = lerp(p.by, y + 8, smash); p.ar = lerp(p.ar, 0, smash); p.br = lerp(p.br, 0, smash); p.y += low * 13; p.sy = 1 - low * 0.12; p.sx = 1 + low * 0.1; p.eye = 1 + smash * 0.3; p.mo = 1;
    }
    const end = seg(t, 8.1, 8.4);
    if (end > 0) {
      p.bx = lerp(p.bx, 58, end); p.by = lerp(p.by, -64, end); p.br = lerp(p.br, 0.2, end); p.bs = 1 + end * 0.7; handB(p, HORNS); p.ax = lerp(p.ax, -58, end); p.ay = lerp(p.ay, -64, end); p.ar = lerp(p.ar, -0.2, end); p.as = 1 + end * 0.7; handA(p, HORNS); p.y -= Math.abs(sin(t * 8)) * 12 * end;
    }
    const broke = hits.filter((h) => t > h).length;
    const guitar = (g: G) => {
      // boca-gitara: tijelo je bačvica, vrat je vadičep
      if (broke < 3) {
        g.beginPath();
        g.moveTo(8, 0);
        g.lineTo(-86, 0);
        line(g, 11, INK);
        g.beginPath();
        g.moveTo(8, 0);
        g.lineTo(-86, 0);
        line(g, 7.4, '#8C6235');
        box(g, -104, -9, 20, 18, 4, '#C99A62', 2);
      }
      if (broke < 2) {
        shape(g, [[-6, -14], [6, -30, 24, -16, 30, -22], [54, -36, 62, 30, 32, 24], [22, 18, 8, 32, -6, 14]], '#D2333B', 2.6);
        oval(g, 18, 0, 8, 8, '#2A1418', 1.6);
        g.fillStyle = '#F7F1E3';
        g.fillRect(34, -8, 4, 16);
      }
      if (broke < 3) {
        g.beginPath();
        for (const k of [-2, 0, 2]) {
          g.moveTo(-86, k);
          g.lineTo(34, k + sin(t * 60 + k) * play);
        }
        line(g, 0.8, '#F7F1E3');
      }
    };
    return {
      back: (g) => {
        for (const x of [34, 266]) {
          const y = FLOOR + 8 + (1 - seg(t, 0.3, 0.9)) * 120;
          box(g, x - 27, y - 78, 54, 76, 4, '#211A22', 2.4, '#000');
          oval(g, x, y - 26, 18 + Math.max(0, b) * 2.4 * play, 18 + Math.max(0, b) * 2.4 * play, '#443A48', 2, '#0d0a0e');
          oval(g, x, y - 60, 10, 10, '#443A48', 2, '#0d0a0e');
          // plamen
          const f = Math.max(during(t, 2.4, 3.8, 0.3), during(t, 8, 9.4, 0.3));
          if (f > 0) for (let i = 0; i < 3; i++) shape(g, [[x - 13 + i * 5, y - 78], [x - 22 + i * 6, y - 110, x + sin(t * 20 + i) * 7, y - 100, x + sin(t * 17 + i) * 6, y - 78 - f * (84 - i * 22)], [x + 6, y - 104, x + 20 - i * 5, y - 104, x + 13 - i * 5, y - 78]], ['#E4572E', '#F9A03F', '#FFE08A'][i]);
        }
      },
      behind: (g) => {
        // duga kosa
        const k = land(t, 0.6);
        const s = b * 11 * play;
        shape(g, [[-34, -52 + k], [-70 - s, -30 + k, -62 - s, 30 + k, -58 + s, 58 + k], [-40, 46 + k, -30, 50 + k, -22, 30 + k], [22, 30 + k], [30, 50 + k, 40, 46 + k, 58 + s, 58 + k], [62 - s, 30 + k, 70 - s, -30 + k, 34, -52 + k], [16, -72 + k, -16, -72 + k, -34, -52 + k]], '#E0B04C', 2.4);
      },
      body: (g) => at(g, 0, land(t, 0.6), 0, 1, () => {
        shape(g, [[-37, -20], [-44, -58, -14, -66, 0, -62], [14, -66, 44, -58, 37, -20], [26, -30, 18, -38, 8, -34], [0, -40, -10, -40, -14, -33], [-24, -38, -32, -30, -37, -20]], '#EFC468', 2.2);
        g.beginPath();
        g.moveTo(-36, -36);
        g.quadraticCurveTo(0, -48, 36, -36);
        line(g, 6, '#D2333B');
      }),
      held: (g) => {
        const k = seg(t, 0.6, 1.1);
        if (broke >= 3) return;
        g.globalAlpha *= k;
        if (smash < 0.02) at(g, 14, 32, 0.3, 1, () => guitar(g));
        else at(g, lerp(14, 0, smash), lerp(32, p.ay, smash), lerp(0.3, lerp(PI * 0.42, -PI * 0.5, swing), smash), 1, () => {
          g.translate(lerp(0, 86, smash), 0);
          guitar(g);
        });
      },
      front: (g) => {
        hits.forEach((h, j) => {
          const k = t - h;
          burst(g, p.x + 26, FLOOR - 12, k, 58, '#FFE08A');
          if (k > 0 && k < 1.6) for (let i = 0; i < 7; i++) {
            const [a, y] = fling(p.x + 26, FLOOR - 14, (rnd(i + j * 9) - 0.5) * 330, -190 - rnd(i + 3 + j) * 190, k);
            at(g, a, y, k * 9 + i, 1, () => shape(g, [[-8, -3], [7, -5], [9, 4], [-5, 5]], i % 2 ? '#D2333B' : '#8C6235', 1.4));
          }
        });
        if (play > 0.1) for (let i = 0; i < 4; i++) {
          const k = (t * 0.7 + i / 4) % 1;
          g.globalAlpha = sin(k * PI) * play * seg(t, 1, 1.6);
          at(g, (i % 2 ? 236 : 62) + sin(k * 6) * 12, 176 - k * 130, sin(k * 8) * 0.3, 1.1, () => {
            oval(g, 0, 0, 6, 4.6, GOLD, 1.4, INK, -0.4);
            g.beginPath();
            g.moveTo(5, -1);
            g.lineTo(5, -22);
            g.quadraticCurveTo(12, -18, 13, -11);
            line(g, 2.6, GOLD);
          });
        }
        g.globalAlpha = 1;
      },
    };
  },
};

export const FIRST: Act[] = [palac, surfer, hula, kugla, cunj, strike, vino, disko, breakdance, moonwalk, utezi, raketa, junak, detektiv, bacva, flamenko, balerina, selfie, zongler, rock];
