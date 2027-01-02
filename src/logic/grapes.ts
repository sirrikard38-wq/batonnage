// Grozd s točno zadanim brojem bobica (napredak kategorije u analizi): bobice su različitih veličina, nepravilno
// okrugle, a cijeli grozd ide malo u stranu. Slaže ih kratka simulacija gomilanja – bobice su
// gusto jedna uz drugu, ali s malim razmakom, da se svaka jasno izbroji. Za isti broj i isto sjeme grozd je uvijek isti.

export type Pt = [number, number];
/** `p` je osam točaka nepravilnog obrisa, mjereno od sredine bobice. */
export type Berry = { x: number; y: number; r: number; p: Pt[] };
/** `stem` je peteljka: početak, točka koja je savija i kraj uz prvu bobicu. */
export type Cluster = { w: number; h: number; berries: Berry[]; stem: [Pt, Pt, Pt]; /** mjesto lista na peteljci */ leaf: { x: number; y: number } };

/** Prostor iznad bobica (peteljka i list). */
const TOP = 15;
const PAD = 1.5;
const ROWS: Record<number, number[]> = { 1: [1], 2: [2], 3: [2, 1], 4: [2, 2], 5: [3, 2], 6: [3, 2, 1], 7: [3, 3, 1], 8: [3, 3, 2], 9: [3, 3, 2, 1], 10: [4, 3, 2, 1], 11: [4, 4, 2, 1], 12: [4, 4, 3, 1] };
const MEAN = [0, 13.5, 12.5, 12, 11.4, 10.9, 10.4, 10, 9.6, 9.3, 9, 8.7];

function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (v: number) => v.toFixed(2);

/** Nepravilan obris: osam točaka na malo iskrivljenom krugu. */
function blob(r: number, rnd: () => number): Pt[] {
  const long = 1.03 + rnd() * 0.07;
  const tilt = rnd() * Math.PI;
  return Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    const k = r * (0.975 + rnd() * 0.05);
    const u = Math.cos(a) * k * long;
    const v = (Math.sin(a) * k) / long;
    return [u * Math.cos(tilt) - v * Math.sin(tilt), u * Math.sin(tilt) + v * Math.cos(tilt)];
  });
}
/** Zatvorena crta bobice: obris oko (x, y), točke spojene glatko. */
export function outline({ x, y, p: q }: { x: number; y: number; p: Pt[] }): string {
  const p = q.map(([a, b]) => [x + a, y + b]);
  const at = (i: number) => p[(i + 8) % 8];
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < 8; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 5.6)} ${f(b[1] + (c[1] - a[1]) / 5.6)} ${f(c[0] - (e[0] - b[0]) / 5.6)} ${f(c[1] - (e[1] - b[1]) / 5.6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d + 'Z';
}

/** Najviša visina: grozd mora stati između riječi u kutu i sredine vrha. */
const MAX_H = 84;
/** Najveća širina: inače na malom zaslonu dotakne dekanter. */
const MAX_W = 68;
function attempt(n: number, seed: number, side: number): Cluster & { score: number } {
  const rnd = random(seed * 977 + n * 131 + 7);
  const mean = MEAN[n] ?? Math.max(5.5, 8.7 * Math.sqrt(11 / n));
  // veličine: ravnomjerno od sitnih do krupnih pa promiješane – razlika se uvijek vidi
  const sizes = Array.from({ length: n }, (_, i) => mean * (n === 1 ? 1 : 0.78 + (0.42 * i) / (n - 1)));
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [sizes[i], sizes[j]] = [sizes[j], sizes[i]];
  }
  const rows = ROWS[n] ?? Array.from({ length: Math.ceil(n / 4) }, (_, i) => Math.min(4, n - i * 4));
  // os grozda: ide dolje i sve više u stranu
  const height = rows.length * mean * 1.75;
  const axis = (y: number) => side * (y * 0.3 + ((y * y) / Math.max(1, height)) * 0.16);
  const b: { x: number; y: number; r: number }[] = [];
  rows.forEach((m, i) => {
    for (let k = 0; k < m; k++) {
      const r = sizes[b.length];
      const y = r + i * mean * 1.7 + rnd() * mean * 0.5;
      b.push({ x: axis(y) + (k - (m - 1) / 2) * mean * 1.9 + (rnd() - 0.5) * mean * 0.5, y, r });
    }
  });
  for (let it = 0; it < 260; it++) {
    const pull = it < 200 ? 1 : 0;
    b.forEach((q) => {
      q.x += (axis(q.y) - q.x) * 0.03 * pull;
      q.y += (q.r - q.y) * 0.012 * pull;
    });
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const dx = b[j].x - b[i].x;
        const dy = b[j].y - b[i].y;
        const d = Math.hypot(dx, dy) || 0.01;
        const over = (b[i].r + b[j].r) * 1.05 - d;
        if (over <= 0) continue;
        b[i].x -= ((dx / d) * over) / 2;
        b[i].y -= ((dy / d) * over) / 2;
        b[j].x += ((dx / d) * over) / 2;
        b[j].y += ((dy / d) * over) / 2;
      }
  }
  const x0 = Math.min(...b.map((q) => q.x - q.r * 1.1)) - PAD;
  const y0 = Math.min(...b.map((q) => q.y - q.r * 1.1)) - TOP;
  b.sort((p, q) => p.y - q.y);
  b.forEach((q) => {
    q.x -= x0;
    q.y -= y0;
  });
  const w = Math.max(...b.map((q) => q.x + q.r * 1.1)) + PAD;
  const h = Math.max(...b.map((q) => q.y + q.r * 1.1)) + PAD;
  const ax = (y: number) => axis(y + y0) - x0;
  const top = ax(TOP);
  // peteljka ide samo do prve bobice: prazne bobice su prozirne pa se u grozdu ne bi smjela vidjeti
  const first = b.reduce((v, q) => (Math.abs(q.x - top) + (q.y - q.r) * 1.5 < Math.abs(v.x - top) + (v.y - v.r) * 1.5 ? q : v));
  // pravi grozd je gore širi, a dolje se sužava; previsok ne stane
  const mid = b.reduce((v, q) => v + q.y * q.r * q.r, 0) / b.reduce((v, q) => v + q.r * q.r, 0);
  const low = b.filter((q) => q.y > h - mean * 2.1).length;
  const upper = Math.max(...b.filter((q) => q.y < TOP + (h - TOP) * 0.55).map((q) => Math.abs(q.x - ax(q.y))), 0);
  const lower = Math.max(...b.filter((q) => q.y >= TOP + (h - TOP) * 0.55).map((q) => Math.abs(q.x - ax(q.y))), 0);
  const score = (mid - TOP) / (h - TOP) + Math.max(0, low - 1) * 0.12 + Math.max(0, h - MAX_H) * 0.2 + Math.max(0, w - MAX_W) * 0.2 + ((lower - upper) / mean) * 0.18;
  return {
    score,
    w,
    h,
    berries: b.map((q) => ({ ...q, p: blob(q.r, rnd) })),
    stem: [[top - side * 4, 1.5], [top - side * 0.5, 6], [first.x + (top - first.x) * 0.5, first.y - first.r]],
    leaf: { x: top - side * 1.4, y: 7 },
  };
}

/**
 * Koji je pokušaj najljepši (gore širi, dolje uži, dovoljno nizak i uzak) za 1–11 bobica u svakoj od četiri kategorije:
 * najniži `score` od 60 pokušaja, izračunato unaprijed da se pri otvaranju analize ne troši vrijeme.
 */
const BEST = [
  [20, 28, 38, 17, 1, 51, 59, 48, 16, 30, 19],
  [35, 22, 11, 30, 36, 11, 0, 4, 38, 26, 34],
  [29, 13, 26, 9, 7, 14, 59, 58, 4, 36, 7],
  [6, 36, 4, 16, 31, 7, 7, 7, 22, 26, 12]
];
const make = (n: number, seed: number, side: number): Cluster => attempt(n, seed + (BEST[seed - 1]?.[n - 1] ?? 0) * 50, side);

export const stemPath = ([a, b, c]: [Pt, Pt, Pt]): string => `M${f(a[0])} ${f(a[1])}Q${f(b[0])} ${f(b[1])} ${f(c[0])} ${f(c[1])}`;

const made = new Map<string, Cluster>();
/** Grozd od `n` bobica; `seed` 1–4 je kategorija, a `side` je strana na koju ide (−1 lijevo, 1 desno). */
export function grapeCluster(n: number, seed: number, side: number): Cluster {
  const key = `${n}|${seed}|${side}`;
  let c = made.get(key);
  if (!c) made.set(key, (c = make(n, seed, side)));
  return c;
}
