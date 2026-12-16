// Zajedničko stanje živih pozadina: listaju li se kartice upravo sada (tada se crtaju i pozadine
// kartica koje tek ulaze na ekran, ne samo odabrana).
export const bgState = { moving: false };
export function setBgMoving(on: boolean) {
  bgState.moving = on;
}
