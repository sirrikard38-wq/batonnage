// Jednostavan grozd s točno zadanim brojem bobica (napredak kategorije u analizi): jednake okrugle bobice u urednim,
// ugniježđenim redovima, gore širi, a dolje uži, a cijeli grozd visi nakoso. Za svaki broj je oblik uvijek isti.

export type Cluster = { w: number; h: number; r: number; berries: { x: number; y: number }[]; /** peteljka s listićem, još uspravna: nagne je `turn` */ stem: string; turn: string };

const R = 7.6;
/** Razmak središta susjednih bobica (malo više od promjera, da se svaka jasno izbroji). */
const STEP = 17;
const ROW = STEP * 0.866;
/** Nagib grozda (stupnjevi). */
const TILT = 18;
/** Peteljka iznad bobica. */
const TOP = 10;
const PAD = 1.2;
// (susjedni redovi se razlikuju za jednu bobicu pa se svaka smjesti u udubinu; iznimka je rep kod 11, pomaknut za pola)
const ROWS: Record<number, number[]> = { 1: [1], 2: [2], 3: [2, 1], 4: [1, 2, 1], 5: [3, 2], 6: [3, 2, 1], 7: [2, 3, 2], 8: [2, 3, 2, 1], 9: [4, 3, 2], 10: [4, 3, 2, 1], 11: [3, 4, 3, 1] };

function rowsOf(n: number): number[] {
  if (ROWS[n]) return ROWS[n];
  // (više od 11 za sada nema nijedna kategorija) redovi po 4 i 3, ostatak na dnu
  const rows: number[] = [];
  for (let left = n, k = 4; left > 0; k = k === 4 ? 3 : 4) {
    rows.push(Math.min(k, left));
    left -= k;
  }
  return rows;
}

const f = (v: number) => v.toFixed(1);
const made = new Map<string, Cluster>();

/** Grozd od `n` bobica, poredanih odozgo prema dolje; `side` je strana na koju visi (−1 lijevo, 1 desno). */
export function grapeCluster(n: number, side: -1 | 1): Cluster {
  const key = `${n}|${side}`;
  const old = made.get(key);
  if (old) return old;
  const rows = rowsOf(n);
  const a = (TILT * Math.PI) / 180;
  // mjesta bobica od vrha grozda (0, 0 = gdje peteljka ulazi u grozd), već nagnuta
  const raw = rows.flatMap((m, i) => {
    const lean = i && (rows[i - 1] - m) % 2 === 0 ? (side * STEP) / 2 : 0;
    return Array.from({ length: m }, (_, k) => {
      const x = lean + (k - (m - 1) / 2) * STEP;
      const y = R + i * ROW;
      return { x: x * Math.cos(a) + side * y * Math.sin(a), y: y * Math.cos(a) - side * x * Math.sin(a) };
    });
  });
  // (vrh peteljke je uvijek u slici: 10 iznad ulaza u grozd)
  const left = Math.min(...raw.map((b) => b.x)) - R - PAD;
  const up = Math.min(-TOP, ...raw.map((b) => b.y - R - PAD));
  const berries = raw.map((b) => ({ x: b.x - left, y: b.y - up }));
  const x = f(-left);
  const at = (dy: number) => f(-up + dy);
  // peteljka: do vrha srednje bobice, a kad je u prvom redu paran broj, do udubine između dviju srednjih
  // (peteljka s listićem ista je kao na ikonici ocjene, RatingTag u ui.tsx)
  const c = {
    w: Math.max(...berries.map((b) => b.x)) + R + PAD,
    h: Math.max(...berries.map((b) => b.y)) + R + PAD,
    r: R,
    berries,
    stem: `M${x} ${at(rows[0] % 2 ? 0 : R * 0.55)}V${at(-TOP + 1)}M${x} ${at(-TOP + 6)}c3.8-4.6 10-4.2 12.1-1.9-3.4 4.2-8.4 4.4-12.1 1.9Z`,
    turn: `rotate(${-side * TILT} ${x} ${at(0)})`
  };
  made.set(key, c);
  return c;
}
