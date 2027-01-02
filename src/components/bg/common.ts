// Zajedničko za žive pozadine: boje, ponovljivi slučajni brojevi i platna izvan zaslona.

export type RGB = [number, number, number];
/** Pravokutnik teksta na zaslonu (u koordinatama pozadine). */
export type TextBox = { l: number; t: number; r: number; b: number };
export type Scene = {
  /** Promijenila se slika skrivene scene (npr. nova bačva u podrumu): iscrtaj je jednom, dok se ne vidi. */
  stale?: () => boolean;
  /** Kreni ispočetka (npr. loza ponovno raste pri povratku na popis). */
  restart?: () => void;
  draw: (g: CanvasRenderingContext2D, w: number, h: number, t: number, tilt: number, dt: number) => void;
  /** Uz „smanji kretanje” scena se sama ne miče, ali prati prst: je li se od zadnjeg pitanja promijenilo ono što crta. */
  moved?: () => boolean;
  /** Miče li se scena upravo jače (npr. vjetar od listanja): ako ne, dovoljno je crtati upola rjeđe. */
  busy?: () => boolean;
  /** Ono što se crta preko zatamnjenja (npr. bijela čaša na vrhu otvorenog vina, koja mora ostati svijetla). */
  post?: (g: CanvasRenderingContext2D) => void;
};

export const rgba = (c: RGB, a: number, m = 1) => `rgba(${Math.min(255, Math.round(c[0] * m))},${Math.min(255, Math.round(c[1] * m))},${Math.min(255, Math.round(c[2] * m))},${a})`;

// Naglasna boja u pozadinama (okvir i ukrasi etikete, crta čaše): prati „Boju teme” iz postavki.
let accentRGB: RGB = [240, 194, 123];
export function setBgAccent(hex: string) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (m) accentRGB = [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)];
}
/** Naglasna boja pozadine s prozirnošću a (m = posvjetljenje / potamnjenje). */
export const accentRgba = (a: number | string, m = 1) => rgba(accentRGB, a as number, m);

export const rnd = (seed: number) => {
  let x = seed;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
};

/** Platno izvan zaslona veličine w × h (CSS px) u zadanoj gustoći. */
export function layer(w: number, h: number, dpr: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * dpr));
  c.height = Math.max(1, Math.round(h * dpr));
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [c, g];
}
