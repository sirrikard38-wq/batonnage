// Njihanje čaša na stalku, kao kroz gustu, sporu tekućinu.
// Čaša teži prema stvarnom „dolje” (kut nagiba mobitela), ali ga prati sporo: kad se mobitel naglo nagne
// (npr. 30° u pola sekunde), čaša se kreće otprilike 30 % te brzine; kad mobitel stane, ona polako dođe
// na mjesto (oko 2,5 s) s jednim mekim prebačajem od ~8 %, pa se njihanje lijevo-desno glatko smiri.
// To je sustav drugog reda: w = vlastita kutna frekvencija (rad/s), z = prigušenje.

export type Sway = { a: number; v: number };

export const SWAY_W = 1.25;
export const SWAY_Z = 0.6;

/** Pomakni čašu za dt sekundi prema kutu `target` (radijani). */
export function stepSway(s: Sway, target: number, dt: number, w = SWAY_W, z = SWAY_Z): Sway {
  let left = Math.min(dt, 0.25);
  while (left > 1e-6) {
    const h = Math.min(left, 1 / 60);
    const acc = w * w * (target - s.a) - 2 * z * w * s.v;
    s.v += acc * h;
    s.a += s.v * h;
    left -= h;
  }
  return s;
}
