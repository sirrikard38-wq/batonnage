// Veličina slova (postavka): dopuštene vrijednosti i čišćenje spremljenog zapisa. (Bez ovisnosti o spremištu.)

/** Dopuštene vrijednosti postavke „Veličina slova” (postotak povećanja). */
export const TEXT_STEPS = [0, 5, 10, 15, 20, 25, 30, 35] as const;
export type TextScale = (typeof TEXT_STEPS)[number];
export const DEFAULT_TEXT_SCALE: TextScale = 10;

/** Postotak → najbliži dopušteni korak (neispravan zapis vraća zadano). */
export function cleanTextScale(x: unknown): TextScale {
  if (typeof x !== 'number' || !Number.isFinite(x)) return DEFAULT_TEXT_SCALE;
  return TEXT_STEPS.reduce((best, s) => (Math.abs(s - x) < Math.abs(best - x) ? s : best), TEXT_STEPS[0] as TextScale);
}
