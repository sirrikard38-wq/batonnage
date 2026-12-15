// Zajedničko za žive pozadine: boje, ponovljivi slučajni brojevi i platna izvan zaslona.

export type RGB = [number, number, number];
/** Pravokutnik teksta na zaslonu (u koordinatama pozadine). */
export type TextBox = { l: number; t: number; r: number; b: number };
export type Scene = { draw: (g: CanvasRenderingContext2D, w: number, h: number, t: number, tilt: number, dt: number) => void };

export const rgba = (c: RGB, a: number, m = 1) => `rgba(${Math.min(255, Math.round(c[0] * m))},${Math.min(255, Math.round(c[1] * m))},${Math.min(255, Math.round(c[2] * m))},${a})`;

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
