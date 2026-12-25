// SAMO ZA PRIMJER „STUDIO” (zasebna kopija aplikacije; ovo nikad ne ide u aplikaciju).
// Sve što klizač mijenja živi u CSS varijablama --st-…, pa se izgled mijenja istog trena, bez slaganja Reacta; ovdje je samo
// ono što moraju znati i izračuni u kodu (mjerenje teksta, oblik ispune odabranog).
export const ST = {
  /** font naslova i teksta (za mjerenje na platnu) */
  naslov: "'DM Serif Display'",
  tekst: 'Manrope',
  /** pomak debljine slova */
  deb: 0,
  /** oblik: množitelj zaobljenosti, dodatak (px) i nepravilnost 0–1 */
  z1: 1,
  z2: 0,
  n: 0,
  /** ispuna je veća od pola (slova na njoj trebaju svjetliju inačicu boje) */
  puna: false,
  /** veličina elemenata i razmak */
  vel: 1,
  raz: 1
};
export const jeVar = (c: unknown): boolean => typeof c === 'string' && c.startsWith('var(');
/** Miješanje boja u CSS-u (ime --st-0 ne postoji, pa uvijek vrijedi drugi dio; „var(” propušta React Native Web). */
export const cssMix = (a: string, b: string, t: number): string => `var(--st-0,color-mix(in srgb,${a} ${n1((1 - t) * 100)}%,${b}))`;
const n1 = (v: number) => Math.round(Math.max(0, Math.min(100, v)) * 10) / 10;
/** Boja s prozirnošću `a` (0–1), i kad je zadana varijablom. */
export const alfa = (c: string, a: number): string =>
  jeVar(c) ? `var(--st-0,color-mix(in srgb,${c} ${n1(a * 100)}%,transparent))` : c + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');
/** Podloga između `prazna` (ispuna 0) i `puna` (ispuna 100). */
export const podloga = (prazna: string, puna: string): string => `var(--st-0,color-mix(in srgb,${puna} calc(var(--st-isp,0)*1%),${prazna}))`;
/** Ime fonta za mjerenje na platnu (platno ne zna za CSS varijable). */
export const platnoFont = (fam: string): string => fam.replace(/var\(--st-fn,[^)]*\)/, ST.naslov).replace(/var\(--st-ft,[^)]*\)/, ST.tekst);

/** Pseudoslučajan broj −1…1 za element `s` (cijeli broj) i mjesto `i`. */
const slu = (s: number, i: number) => {
  const x = Math.sin((s + 1) * 12.9898 + i * 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
};
/** Četiri broja koji određuju nepravilan oblik elementa. */
export const kutovi = (s: number): [number, number, number, number] => [slu(s, 1), slu(s, 2), slu(s, 3), slu(s, 4)];
/** Koliko se najviše vodoravno zaobli nepravilan oblik (veliki gumb manje: natpis u dva retka mora stati u oblik). */
const sirina = (r0: number) => (r0 === 24 ? 34 : 72);
/** Isti brojevi kao CSS varijable na elementu (rub se crta u CSS-u). */
export const kutoviStil = (s: number, r0: number): object => {
  const q = kutovi(s);
  return { '--q1': q[0].toFixed(3), '--q2': q[1].toFixed(3), '--q3': q[2].toFixed(3), '--q4': q[3].toFixed(3), '--r0': `${r0}px`, '--rx': `${sirina(r0)}px` };
};

/** Obris ispune istog oblika kao rub (vidi alat.css), s laganim valom kao u ostalih tekućina. */
export function oblik(w: number, h: number, r0: number, s: number, t: number, val: number): string {
  const q = kutovi(s);
  const r = r0 * ST.z1 + ST.z2;
  const k = 1 - ST.n;
  const hx = [0.5 + 0.13 * q[0], 0.5 - 0.13 * q[0], 0.5 + 0.13 * q[1], 0.5 - 0.13 * q[1]].map((p) => r * k + ST.n * Math.min(p * w, sirina(r0) * (1 + 1.25 * (p - 0.5)))); // gore lijevo, gore desno, dolje desno, dolje lijevo
  const vy = [0.5 + 0.15 * q[2], 0.5 + 0.15 * q[3], 0.5 - 0.15 * q[3], 0.5 - 0.15 * q[2]].map((p) => r * k + ST.n * p * h);
  const f = Math.min(1, w / Math.max(1, hx[0] + hx[1]), w / Math.max(1, hx[2] + hx[3]), h / Math.max(1, vy[0] + vy[3]), h / Math.max(1, vy[1] + vy[2]));
  const H = hx.map((v) => v * f);
  const Y = vy.map((v) => v * f);
  // točke po obodu, u smjeru kazaljke; val pomiče svaku malo okomito na rub
  const pts: [number, number, number, number][] = [];
  const luk = (cx: number, cy: number, a: number, b: number, od: number) => {
    const m = Math.max(3, Math.round((a + b) / 5));
    for (let i = 0; i <= m; i++) {
      const u = od + (i / m) * (Math.PI / 2);
      const c = Math.cos(u);
      const e = Math.sin(u);
      const L = Math.hypot(c / Math.max(1, a), e / Math.max(1, b)) || 1;
      pts.push([cx + a * c, cy + b * e, c / Math.max(1, a) / L, e / Math.max(1, b) / L]);
    }
  };
  const crta = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number) => {
    const m = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 9);
    for (let i = 1; i < m; i++) pts.push([x0 + ((x1 - x0) * i) / m, y0 + ((y1 - y0) * i) / m, nx, ny]);
  };
  luk(H[0], Y[0], H[0], Y[0], Math.PI);
  crta(H[0], 0, w - H[1], 0, 0, -1);
  luk(w - H[1], Y[1], H[1], Y[1], -Math.PI / 2);
  crta(w, Y[1], w, h - Y[2], 1, 0);
  luk(w - H[2], h - Y[2], H[2], Y[2], 0);
  crta(w - H[2], h, H[3], h, 0, 1);
  luk(H[3], h - Y[3], H[3], Y[3], Math.PI / 2);
  crta(0, h - Y[3], 0, Y[0], -1, 0);
  const n2 = (v: number) => v.toFixed(2);
  const p = pts.map(([x, y, nx, ny]) => {
    const a = val * (0.6 * Math.sin(x * 0.085 + y * 0.05 + t * 2.7) + 0.4 * Math.sin(x * 0.05 - y * 0.09 - t * 2.1 + 1.3)) + 0.35;
    return [x + nx * a, y + ny * a];
  });
  const N = p.length;
  let d = `M${n2((p[N - 1][0] + p[0][0]) / 2)} ${n2((p[N - 1][1] + p[0][1]) / 2)}`;
  for (let i = 0; i < N; i++) {
    const b = p[(i + 1) % N];
    d += `Q${n2(p[i][0])} ${n2(p[i][1])} ${n2((p[i][0] + b[0]) / 2)} ${n2((p[i][1] + b[1]) / 2)}`;
  }
  return d + 'Z';
}
/** Je li oblik isti kao u aplikaciji sada (tada se crta njezin obris). */
export const kaoSada = () => ST.n < 0.005 && ST.z1 >= 0.995;

// ——— boje za platna (ne znaju za CSS varijable) i javljanje promjene ———
export const BOJE: Record<string, string> = { acc: '#F0C27B', ink: '#1A0E12', txt: '#F5EDE6', txt2: '#E9DDE4', mut: '#B8A7B3', accna: '#F0C27B', fill: '#4F3A17', box: '#332711' };
/** Prava boja iza varijable (za platno); obična boja ostaje kakva jest. */
export const platnoBoja = (c: string): string => {
  const m = /^var\(--st-([a-z0-9]+),/.exec(c);
  return m ? BOJE[m[1]] || '#F0C27B' : c;
};
const slusaci = new Set<() => void>();
/** Zovi kad se promijeni boja ili oblik (za ono što se inače ne crta stalno). */
export const naPromjenu = (f: () => void) => {
  slusaci.add(f);
  return () => void slusaci.delete(f);
};
export const javiPromjenu = () => slusaci.forEach((f) => f());
/** Sjaj oko odabranog (jačina `a` kao u aplikaciji), koji prati klizač „Sjaj”. */
export const sjaj = (c: string, a: number): object => ({
  boxShadow: `0px 0px calc(10px * var(--st-sjr,1)) var(--st-0,color-mix(in srgb,${c} calc(${n1(a * 100)}% * var(--st-sj,1)),transparent))`
});
/** Pomak ispune odabranog do vanjskog ruba (obrub može biti deblji ili tanji). */
export const RUB = 'calc(var(--st-obr,1)*-1px)' as unknown as number;
