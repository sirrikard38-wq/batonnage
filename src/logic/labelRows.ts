// Redci teksta na fotografiji: iz karte vjerojatnosti (prva mreža) nađi pravokutnike redaka, izreži ih iz slike za drugu
// mrežu i pretvori njezin izlaz u tekst. Isti postupak kao u PaddleOCR-u, bez OpenCV-a.

type P = [number, number];
/** Redak na fotografiji: gornji lijevi, gornji desni i donji lijevi kut (px); `h` = visina slova. */
export type Row = { a: P; b: P; d: P; w: number; h: number };
export type Picture = { data: ArrayLike<number>; width: number; height: number };

const TEXT = 0.3; // točka je dio teksta
const SURE = 0.5; // prosjek unutar pravokutnika
const GROW = 1.6; // mreža označi samo srž retka: pravokutnik se proširi razmjerno visini
const MANY = 1.7; // koliko se puta slika smije smanjiti prije nego što jedna točka postane prosjek više njih
const dist = (p: P, q: P) => Math.hypot(p[0] - q[0], p[1] - q[1]);

/** Ulaz prve mreže: slika na w × h, redoslijed plava–zelena–crvena, −1…1. */
export function shrink(img: Picture, w: number, h: number): Float32Array {
  return sample(img, [0, 0], [img.width, 0], [0, img.height], w, h);
}

/** Paralelogram a–b–d sa slike u w × h točaka (bilinearno; kad se jako smanjuje, prosjek više uzoraka). */
export function sample(img: Picture, a: P, b: P, d: P, w: number, h: number): Float32Array {
  const { data: px, width: W, height: H } = img;
  const out = new Float32Array(w * h * 3);
  const n = Math.max(1, Math.min(4, Math.round(Math.max(dist(a, b) / w, dist(a, d) / h) / MANY)));
  const f = 1 / (127.5 * n * n);
  for (let j = 0, o = 0; j < h; j++)
    for (let i = 0; i < w; i++, o += 3) {
      let B = 0;
      let G = 0;
      let R = 0;
      for (let q = 0; q < n * n; q++) {
        const u = (i + ((q % n) + 0.5) / n) / w;
        const v = (j + (((q / n) | 0) + 0.5) / n) / h;
        const x = Math.max(0, Math.min(W - 1, a[0] + (b[0] - a[0]) * u + (d[0] - a[0]) * v - 0.5));
        const y = Math.max(0, Math.min(H - 1, a[1] + (b[1] - a[1]) * u + (d[1] - a[1]) * v - 0.5));
        const x0 = x | 0;
        const y0 = y | 0;
        const fx = x - x0;
        const fy = y - y0;
        const p = (y0 * W + x0) * 4;
        const r = x0 < W - 1 ? 4 : 0;
        const s = y0 < H - 1 ? W * 4 : 0;
        const k0 = (1 - fx) * (1 - fy);
        const k1 = fx * (1 - fy);
        const k2 = (1 - fx) * fy;
        const k3 = fx * fy;
        R += px[p] * k0 + px[p + r] * k1 + px[p + s] * k2 + px[p + r + s] * k3;
        G += px[p + 1] * k0 + px[p + 1 + r] * k1 + px[p + 1 + s] * k2 + px[p + 1 + r + s] * k3;
        B += px[p + 2] * k0 + px[p + 2 + r] * k1 + px[p + 2 + s] * k2 + px[p + 2 + r + s] * k3;
      }
      out[o] = B * f - 1;
      out[o + 1] = G * f - 1;
      out[o + 2] = R * f - 1;
    }
  return out;
}

/** Karta vjerojatnosti w × h → redci na slici veličine W × H, redom kojim se čitaju. */
export function findRows(prob: ArrayLike<number>, w: number, h: number, W: number, H: number): Row[] {
  const on = new Uint8Array(w * h);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++)
      if (prob[i] > TEXT) {
        on[i] = 1;
        if (x < w - 1) on[i + 1] = 1;
        if (y < h - 1) on[i + w] = 1;
        if (x < w - 1 && y < h - 1) on[i + w + 1] = 1;
      }
  const stack = new Int32Array(w * h);
  const lo = new Int32Array(h).fill(w);
  const hi = new Int32Array(h).fill(-1);
  const rows: Row[] = [];
  for (let s = 0; s < w * h; s++) {
    if (on[s] !== 1) continue;
    let top = 0;
    let y0 = h;
    let y1 = 0;
    stack[top++] = s;
    on[s] = 2;
    while (top) {
      const i = stack[--top];
      const y = (i / w) | 0;
      const x = i - y * w;
      if (x < lo[y]) lo[y] = x;
      if (x > hi[y]) hi[y] = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++)
        for (let u = Math.max(0, x - 1); u <= Math.min(w - 1, x + 1); u++) {
          const j = v * w + u;
          if (on[j] === 1) {
            on[j] = 2;
            stack[top++] = j;
          }
        }
    }
    const pts: P[] = [];
    for (let y = y0; y <= y1; y++) {
      pts.push([lo[y], y]);
      if (hi[y] > lo[y]) pts.push([hi[y], y]);
      lo[y] = w;
      hi[y] = -1;
    }
    const box = tightest(pts);
    if (!box || Math.min(box.w, box.h) < 3 || mean(prob, w, h, box) < SURE) continue;
    const g = (box.w * box.h * GROW) / (2 * (box.w + box.h));
    const row = place({ ...box, w: box.w + 2 * g, h: box.h + 2 * g }, w, h, W, H);
    if (row) rows.push(row);
  }
  // redom odozgo prema dolje; u istom retku slijeva nadesno
  rows.sort((p, q) => p.a[1] - q.a[1]);
  const out: Row[] = [];
  for (let i = 0; i < rows.length; ) {
    let j = i + 1;
    while (j < rows.length && rows[j].a[1] - rows[j - 1].a[1] < 10) j++;
    out.push(...rows.slice(i, j).sort((p, q) => p.a[0] - q.a[0]));
    i = j;
  }
  return out;
}

/** Pravokutnik: središte, smjer duže osi u (ux, uy), širina duž tog smjera i visina okomito na njega. */
type Box = { x: number; y: number; ux: number; uy: number; w: number; h: number };

/** Najmanji pravokutnik (bilo kojeg nagiba) oko točaka poredanih po y. */
function tightest(pts: P[]): Box | null {
  const side = (list: P[]) => {
    const c: P[] = [];
    for (const p of list) {
      while (c.length > 1) {
        const [a, b] = [c[c.length - 2], c[c.length - 1]];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        c.pop();
      }
      c.push(p);
    }
    c.pop();
    return c;
  };
  const sorted = pts.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const hull = [...side(sorted), ...side(sorted.slice().reverse())];
  let best: Box | null = null;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i];
    const b = hull[(i + 1) % hull.length];
    const l = dist(a, b);
    if (!l) continue;
    const ux = (b[0] - a[0]) / l;
    const uy = (b[1] - a[1]) / l;
    let u0 = Infinity;
    let u1 = -Infinity;
    let v0 = Infinity;
    let v1 = -Infinity;
    for (const [x, y] of hull) {
      const u = x * ux + y * uy;
      const v = y * ux - x * uy;
      u0 = Math.min(u0, u);
      u1 = Math.max(u1, u);
      v0 = Math.min(v0, v);
      v1 = Math.max(v1, v);
    }
    const w = u1 - u0;
    const h = v1 - v0;
    if (best && w * h >= best.w * best.h) continue;
    const u = (u0 + u1) / 2;
    const v = (v0 + v1) / 2;
    best = { x: u * ux - v * uy, y: u * uy + v * ux, ux, uy, w, h };
  }
  return best;
}

/** Prosječna vjerojatnost unutar pravokutnika. */
function mean(prob: ArrayLike<number>, w: number, h: number, b: Box): number {
  const rx = (Math.abs(b.ux) * b.w + Math.abs(b.uy) * b.h) / 2;
  const ry = (Math.abs(b.uy) * b.w + Math.abs(b.ux) * b.h) / 2;
  let sum = 0;
  let n = 0;
  for (let y = Math.max(0, Math.floor(b.y - ry)); y <= Math.min(h - 1, Math.ceil(b.y + ry)); y++)
    for (let x = Math.max(0, Math.floor(b.x - rx)); x <= Math.min(w - 1, Math.ceil(b.x + rx)); x++) {
      const dx = x - b.x;
      const dy = y - b.y;
      if (Math.abs(dx * b.ux + dy * b.uy) > b.w / 2 + 0.5 || Math.abs(dy * b.ux - dx * b.uy) > b.h / 2 + 0.5) continue;
      sum += prob[y * w + x];
      n++;
    }
  return n ? sum / n : 0;
}

/** Pravokutnik iz karte na fotografiju: kutovi redom kojim se čita (uspravan natpis ostaje viši nego širi). */
function place(b: Box, w: number, h: number, W: number, H: number): Row | null {
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]): P => {
    const x = b.x + (s * b.ux * b.w) / 2 - (t * b.uy * b.h) / 2;
    const y = b.y + (s * b.uy * b.w) / 2 + (t * b.ux * b.h) / 2;
    return [Math.max(0, Math.min(W - 1, (x / w) * W)), Math.max(0, Math.min(H - 1, (y / h) * H))];
  });
  c.sort((p, q) => p[0] - q[0]);
  const [a, d] = c[0][1] <= c[1][1] ? [c[0], c[1]] : [c[1], c[0]];
  const [r, e] = c[2][1] <= c[3][1] ? [c[2], c[3]] : [c[3], c[2]];
  const wide = Math.max(dist(a, r), dist(d, e));
  const high = Math.max(dist(a, d), dist(r, e));
  return wide > 3 && high > 3 ? { a, b: r, d, w: wide, h: high } : null;
}

/** Uspravan natpis položen u redak: odozgo prema dolje ili (`up`) odozdo prema gore. */
export function lay(r: Row, up: boolean): Row {
  const e: P = [r.b[0] + r.d[0] - r.a[0], r.b[1] + r.d[1] - r.a[1]];
  return up ? { a: r.d, b: r.a, d: e, w: r.h, h: r.w } : { a: r.b, b: e, d: r.a, w: r.h, h: r.w };
}
export const standing = (r: Row) => r.h >= 1.5 * r.w;

/** Izlaz druge mreže (n mjesta × c znakova, prije softmaxa) → tekst i sigurnost 0–1. Nula = „između slova”. */
export function decode(out: ArrayLike<number>, n: number, c: number, chars: string): { text: string; sure: number } {
  let text = '';
  let sum = 0;
  let last = 0;
  for (let i = 0; i < n; i++) {
    let k = 0;
    for (let j = 1; j < c; j++) if (out[i * c + j] > out[i * c + k]) k = j;
    if (k && k !== last) {
      let all = 0;
      for (let j = 0; j < c; j++) all += Math.exp(out[i * c + j] - out[i * c + k]);
      text += chars[k - 1];
      sum += 1 / all;
    }
    last = k;
  }
  return { text, sure: text ? sum / text.length : 0 };
}
