// Oblik gumba za Dnevni kviz u Podrumu: pet oblika ili „Nasumično” (nasumičan pri svakom ulasku u aplikaciju; svaki dodir na
// „Nasumično” daje drugi). Nazivi su od bivših parova Akademija + Kviz; akademija od 2. 1. 2027. ima svoj simbol.

export const SHAPE_IDS = ['label', 'oak', 'scroll', 'wax', 'tablet'] as const;
export type ShapeId = (typeof SHAPE_IDS)[number];
/** Izbor u postavkama: jedan od oblika ili 'blind' (Nasumično – zadano). */
export type PodrumShape = ShapeId | 'blind';

export const isShapeId = (x: unknown): x is ShapeId => typeof x === 'string' && (SHAPE_IDS as readonly string[]).includes(x);

/** Nasumičan oblik (različit od `not`, ako je zadan). */
export function randomShape(not?: ShapeId): ShapeId {
  const pool = SHAPE_IDS.filter((s) => s !== not);
  return pool[Math.floor(Math.random() * pool.length)] ?? pool[0];
}
