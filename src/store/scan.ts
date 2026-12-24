// Stanje skeniranja etikete: prozor „analiziram fotografiju” (components/ScanPopup) i znak da se aplikacija ne dira
// dok je otvorena kamera ili se fotografija obrađuje.
import { create } from 'zustand';

type Scan = {
  on: boolean;
  /** Umanjena fotografija koju je korisnik upravo snimio (null dok se smanjuje). */
  photo: string | null;
  step: 'check' | 'read';
};
export const useScan = create<Scan>()(() => ({ on: false, photo: null, step: 'check' }));

/** Prozor stoji najmanje jednu cijelu grozdovu točku (10 s, components/bg/grozd), i kad je čitanje brže. */
const MIN_SHOWN = 10000;
let shownAt = 0;
let busy = false;
let pickingAt = 0;
/** Izbornik (kamera / galerija) otvoren je bez odgovora najdulje ovoliko; nakon toga je napušten. */
const PICK_MAX = 5 * 60 * 1000;
/** Kamera / galerija je otvorena ili se fotografija obrađuje (tada se ne prelazi na novu verziju aplikacije). */
export const scanBusy = () => busy || (pickingAt > 0 && Date.now() - pickingAt < PICK_MAX);
export const setScanBusy = (on: boolean) => {
  busy = on;
};
export const setPicking = (on: boolean) => {
  pickingAt = on ? Date.now() : 0;
};

let closing: ReturnType<typeof setTimeout> | undefined;
export function openScan() {
  clearTimeout(closing);
  shownAt = Date.now();
  useScan.setState({ on: true, photo: null, step: 'check' });
}
/** Pričekaj da se grozdova točka odigra do kraja – ono što slijedi (analiza, poruka) ne smije početi skriveno iza prozora. */
export const scanShown = () => new Promise<void>((done) => (useScan.getState().on ? setTimeout(done, Math.max(0, MIN_SHOWN - (Date.now() - shownAt))) : done()));
/** Prozor se gasi tek kad je ispod njega spremno ono što slijedi (analiza, stranica vina, poruka). */
export function closeScan() {
  if (!useScan.getState().on) return;
  clearTimeout(closing);
  closing = setTimeout(() => useScan.setState({ on: false }), 120);
}
