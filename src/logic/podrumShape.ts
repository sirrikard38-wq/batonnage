// Oblik Sommelierske akademije i Dnevnog kviza u Podrumu: pet parova oblika ili „Slijepo kušanje”
// (nasumičan par pri svakom ulasku u aplikaciju; svaki dodir na „Slijepo kušanje” daje drugi).

export const SHAPE_IDS = ['label', 'oak', 'scroll', 'wax', 'tablet'] as const;
export type ShapeId = (typeof SHAPE_IDS)[number];
/** Izbor u postavkama: jedan od parova ili 'blind' (Slijepo kušanje – zadano). */
export type PodrumShape = ShapeId | 'blind';

export const isShapeId = (x: unknown): x is ShapeId => typeof x === 'string' && (SHAPE_IDS as readonly string[]).includes(x);

/** Nasumičan par (različit od `not`, ako je zadan). */
export function randomShape(not?: ShapeId): ShapeId {
  const pool = SHAPE_IDS.filter((s) => s !== not);
  return pool[Math.floor(Math.random() * pool.length)] ?? pool[0];
}
