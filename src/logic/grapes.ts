// Grozd s točno zadanim brojem bobica (napredak kategorije u analizi): bobice su različitih veličina, nepravilno
// okrugle, a cijeli grozd ide malo u stranu. Slaže ih kratka simulacija gomilanja – bobice se dodiruju, ali se nikad
// ne prekriju toliko da se ne mogu izbrojiti. Za isti broj i isto sjeme grozd je uvijek isti.

export type Berry = { x: number; y: number; r: number; /** nepravilan obris */ d: string; /** peteljčica od osi grozda do bobice */ stalk: string };
export type Cluster = { w: number; h: number; berries: Berry[]; stem: string; /** mjesto lista na peteljci */ leaf: { x: number; y: number } };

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

/** Zatvoreni nepravilni obris: osam točaka na malo iskrivljenom krugu, spojenih glatko. */
function blob(x: number, y: number, r: number, rnd: () => number): string {
  const long = 1.03 + rnd() * 0.07;
  const tilt = rnd() * Math.PI;
  const p = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    const k = r * (0.975 + rnd() * 0.05);
    const u = Math.cos(a) * k * long;
    const v = (Math.sin(a) * k) / long;
    return [x + u * Math.cos(tilt) - v * Math.sin(tilt), y + u * Math.sin(tilt) + v * Math.cos(tilt)];
  });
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
  const axis = (y: number) => side * (y * 0.2 + ((y * y) / Math.max(1, height)) * 0.16);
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
        const over = (b[i].r + b[j].r) * 0.985 - d;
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
  const last = b[n - 1];
  const top = ax(TOP);
  // pravi grozd je gore širi, a dolje se sužava; previsok ne stane
  const mid = b.reduce((v, q) => v + q.y * q.r * q.r, 0) / b.reduce((v, q) => v + q.r * q.r, 0);
  const low = b.filter((q) => q.y > h - mean * 2.1).length;
  const upper = Math.max(...b.filter((q) => q.y < TOP + (h - TOP) * 0.55).map((q) => Math.abs(q.x - ax(q.y))), 0);
  const lower = Math.max(...b.filter((q) => q.y >= TOP + (h - TOP) * 0.55).map((q) => Math.abs(q.x - ax(q.y))), 0);
  const score = (mid - TOP) / (h - TOP) + Math.max(0, low - 1) * 0.12 + Math.max(0, h - MAX_H) * 0.2 + ((lower - upper) / mean) * 0.18;
  return {
    score,
    w,
    h,
    berries: b.map((q) => {
      const from = Math.max(TOP - 4, q.y - q.r * 1.5);
      return { ...q, d: blob(q.x, q.y, q.r, rnd), stalk: `M${f(ax(from))} ${f(from)}Q${f((ax(from) + q.x) / 2)} ${f(q.y - q.r * 1.1)} ${f(q.x)} ${f(q.y)}` };
    }),
    stem: `M${f(top - side * 4)} 1.5Q${f(top - side * 0.5)} 6 ${f(top)} ${TOP}Q${f(ax((TOP + last.y) / 2))} ${f((TOP + last.y) / 2)} ${f(ax(last.y - last.r))} ${f(last.y - last.r)}`,
    leaf: { x: top - side * 1.4, y: 7 },
  };
}

/** Od više pokušaja uzme se najljepši (gore širi, dolje uži, dovoljno nizak). */
function make(n: number, seed: number, side: number): Cluster {
  let best = attempt(n, seed, side);
  for (let k = 1; k < 24; k++) {
    const c = attempt(n, seed + k * 50, side);
    if (c.score < best.score) best = c;
  }
  return best;
}

const made = new Map<string, Cluster>();
/** Grozd od `n` bobica; `side` je strana na koju ide (−1 lijevo, 1 desno). */
export function grapeCluster(n: number, seed: number, side: number): Cluster {
  const key = `${n}|${seed}|${side}`;
  let c = made.get(key);
  if (!c) made.set(key, (c = make(n, seed, side)));
  return c;
}
