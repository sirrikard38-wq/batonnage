// Rekviziti za grozdove točke (tocke.ts): čaša, boca, čunj, kugla, tekst, konfeti…
import { clamp, G, INK, line, rnd, TAU } from './lik';

export const GOLD = '#E9C987';
export const WINE = '#A3123F';

/** Crtaj u pomaknutom, zakrenutom i uvećanom okviru. */
export function at(g: G, x: number, y: number, r: number, s: number, draw: () => void) {
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.scale(s, s);
  draw();
  g.restore();
}
export const oval = (g: G, x: number, y: number, rx: number, ry: number, fill?: string, w = 0, c = INK, r = 0) => {
  g.beginPath();
  g.ellipse(x, y, Math.abs(rx), Math.abs(ry), r, 0, TAU);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (w) line(g, w, c);
};
/** Putanja iz niza: prvi par je početak, šestorke su krivulje, parovi ravne crte. */
export function shape(g: G, p: number[][], fill?: string, w = 0, c = INK, close = true) {
  g.beginPath();
  p.forEach((q, i) => {
    if (!i) g.moveTo(q[0], q[1]);
    else if (q.length === 6) g.bezierCurveTo(q[0], q[1], q[2], q[3], q[4], q[5]);
    else if (q.length === 4) g.quadraticCurveTo(q[0], q[1], q[2], q[3]);
    else g.lineTo(q[0], q[1]);
  });
  if (close) g.closePath();
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  g.lineJoin = g.lineCap = 'round';
  if (w) line(g, w, c);
}
export function box(g: G, x: number, y: number, w: number, h: number, r: number, fill?: string, lw = 0, c = INK) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (lw) line(g, lw, c);
}
export function star(g: G, x: number, y: number, r: number, rot: number, fill: string, n = 5, inner = 0.45, w = 1.4) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const q = i % 2 ? r * inner : r;
    g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.lineJoin = 'round';
  if (w) line(g, w, INK);
}
/** Zvjezdice koje kruže oko glave. */
export function dizzy(g: G, x: number, y: number, t: number, k: number) {
  if (k < 0.02) return;
  for (let i = 0; i < 4; i++) {
    const a = t * 5 + (i * TAU) / 4;
    star(g, x + Math.cos(a) * 44, y + Math.sin(a) * 11, 7 * k, a, '#FFD75E');
  }
}
/** Čunj (visok 74, stoji na y = 0); lice: 0 nema, inače koliko je prestrašen 0–1. */
export function pin(g: G, x: number, y: number, r: number, s: number, fear = 0.3, stache = false) {
  at(g, x, y, r, s, () => {
    shape(g, [[-9, 0], [-20, -22, -13, -36, -7, -46], [-4, -52, -9, -56, -8, -64], [-6, -77, 6, -77, 8, -64], [9, -56, 4, -52, 7, -46], [13, -36, 20, -22, 9, 0]], '#FFFAF2', 2);
    g.beginPath();
    g.moveTo(-6, -49);
    g.lineTo(6, -49);
    g.moveTo(-7.4, -44);
    g.lineTo(7.4, -44);
    line(g, 2.8, '#D2333B');
    const e = 1.6 + fear * 1.6;
    oval(g, -4.5, -30, e + 1.2, e + 1.8, '#fff', 1);
    oval(g, 4.5, -30, e + 1.2, e + 1.8, '#fff', 1);
    oval(g, -4.5, -30, 1.4, 1.7, INK);
    oval(g, 4.5, -30, 1.4, 1.7, INK);
    oval(g, 0, -18, 2 + fear * 1.5, 0.8 + fear * 4.5, '#5A1020', 1);
    if (stache) shape(g, [[0, -24], [-3, -27, -9, -25, -12, -21], [-8, -20, -3, -20, 0, -23], [3, -20, 8, -20, 12, -21], [9, -25, 3, -27, 0, -24]], INK);
  });
}
export function ball(g: G, x: number, y: number, r: number, rot: number, c = '#1F6F78') {
  at(g, x, y, rot, r / 20, () => {
    oval(g, 0, 0, 20, 20, c, 1.8);
    for (const [a, b] of [[-5, -8], [4, -10], [1, -2]]) oval(g, a, b, 2.6, 2.6, '#0C2B30');
    g.beginPath();
    g.arc(0, 0, 14, 0.3, 1.5);
    line(g, 2, 'rgba(255,255,255,.4)');
  });
}
/** Čaša crnog vina; ishodište je na stalku (gdje je šaka), full 0–1, tilt = zakret (vino ostaje vodoravno). */
export function glass(g: G, x: number, y: number, tilt: number, s: number, full: number) {
  at(g, x, y, tilt, s, () => {
    const bowl: number[][] = [[-11, -48], [-19, -30, -15, -14, 0, -12], [15, -14, 19, -30, 11, -48]];
    shape(g, bowl, 'rgba(255,255,255,.16)');
    g.save();
    g.clip();
    g.translate(0, -12 - 30 * full);
    g.rotate(-tilt);
    g.fillStyle = WINE;
    g.fillRect(-60, 0, 120, 80);
    g.restore();
    shape(g, bowl, undefined, 2, '#FFF3E0', false);
    g.beginPath();
    g.moveTo(0, -12);
    g.lineTo(0, 16);
    g.moveTo(-11, 18);
    g.quadraticCurveTo(0, 14, 11, 18);
    line(g, 2.2, '#FFF3E0');
  });
}
/** Boca (visoka 104, dno na y = 0). */
export function bottle(g: G, x: number, y: number, r: number, s: number, c = '#2F5B3A', label = '#F4E7CF') {
  at(g, x, y, r, s, () => {
    shape(g, [[-15, 0], [-16, -52], [-16, -68, -6, -68, -6, -80], [-6, -103], [6, -103], [6, -80], [6, -68, 16, -68, 16, -52], [15, 0]], c, 2);
    box(g, -7.5, -105, 15, 13, 2, '#8E1E36', 1.4);
    box(g, -15, -46, 30, 26, 1, label, 1.2);
    at(g, 0, -34, 0, 0.42, () => {
      for (const [a, b] of [[-8, -6], [8, -6], [0, -6], [-4, 4], [4, 4], [0, 13]]) oval(g, a, b, 6, 6, '#8A2F5C');
    });
    g.beginPath();
    g.moveTo(-11, -52);
    g.quadraticCurveTo(-11, -62, -4, -68);
    line(g, 1.8, 'rgba(255,255,255,.45)');
  });
}
export function cork(g: G, x: number, y: number, r: number, s: number) {
  at(g, x, y, r, s, () => {
    box(g, -9, -13, 18, 26, 3, '#C99A62', 1.8);
    for (let i = 0; i < 6; i++) oval(g, -5 + rnd(i) * 10, -9 + rnd(i + 9) * 18, 1.3, 0.9, '#8C6235');
  });
}
/** Debela natpisna slova kao na zaslonu kuglane. */
export function big(g: G, s: string, x: number, y: number, size: number, rot: number, fill = '#FFD23F', edge = '#C2182F') {
  at(g, x, y, rot, 1, () => {
    g.font = `italic 900 ${size}px "Arial Black", "Helvetica Neue", Arial, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.strokeStyle = INK;
    g.lineWidth = size * 0.3;
    g.strokeText(s, 0, size * 0.06);
    g.strokeStyle = edge;
    g.lineWidth = size * 0.16;
    g.strokeText(s, 0, size * 0.03);
    g.fillStyle = fill;
    g.fillText(s, 0, 0);
  });
}
const PARTY = ['#FFD23F', '#F25F5C', '#70C1B3', '#C08CF0', '#FF9F6B', '#F7F1E3'];
/** Konfeti: k = sekunde od pucnja. */
export function confetti(g: G, x: number, y: number, k: number, n = 40, power = 1) {
  if (k <= 0) return;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rnd(i) - 0.5) * 2.6;
    const v = (90 + rnd(i + 50) * 190) * power;
    const drag = 1 - Math.exp(-k * 1.7);
    const px = x + (Math.cos(a) * v * drag) / 1.1 + Math.sin(k * 4 + i) * 5;
    const py = y + (Math.sin(a) * v * drag) / 1.1 + 34 * k * k;
    const al = clamp(3.4 - k);
    if (al <= 0 || py > 320) continue;
    g.save();
    g.globalAlpha *= al * clamp(k * 8);
    g.translate(px, py);
    g.rotate(k * 6 + i);
    g.scale(1, Math.cos(k * 9 + i * 2));
    g.fillStyle = PARTY[i % 6];
    g.fillRect(-3.4, -2.2, 6.8, 4.4);
    g.restore();
  }
}
/** Vatromet: prasak u krug. */
export function burst(g: G, x: number, y: number, k: number, r: number, c: string, n = 14) {
  if (k <= 0 || k >= 1.2) return;
  const q = 1 - Math.exp(-k * 4);
  g.save();
  g.globalAlpha *= clamp(1.2 - k) * clamp(k * 12);
  g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n;
    const d = 9 * k * k;
    g.moveTo(x + Math.cos(a) * r * q * 0.62, y + Math.sin(a) * r * q * 0.62 + d);
    g.lineTo(x + Math.cos(a) * r * q, y + Math.sin(a) * r * q + d * 1.6);
  }
  line(g, 3.2, c);
  g.restore();
}
/** Zrake iza svega. */
export function rays(g: G, x: number, y: number, rot: number, n: number, c: string) {
  g.fillStyle = c;
  for (let i = 0; i < n; i++) {
    const a = rot + (i * TAU) / n;
    const w = TAU / n / 4;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a - w) * 320, y + Math.sin(a - w) * 320);
    g.lineTo(x + Math.cos(a + w) * 320, y + Math.sin(a + w) * 320);
    g.fill();
  }
}
/** Hitac: položaj tijela koje je odletjelo prije k sekundi (vx, vy u točkama/s). */
export const fling = (x: number, y: number, vx: number, vy: number, k: number, grav = 520) => (k <= 0 ? [x, y] : [x + vx * k, y + vy * k + (grav * k * k) / 2]);
export function drop(g: G, x: number, y: number, r: number, c: string) {
  shape(g, [[x, y - r * 1.9], [x + r * 0.5, y - r, x + r, y - r * 0.6, x + r, y], [x + r, y + r * 1.3, x - r, y + r * 1.3, x - r, y], [x - r, y - r * 0.6, x - r * 0.5, y - r, x, y - r * 1.9]], c);
}
