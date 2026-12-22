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

/** Kraće od ovoga prozor bi samo bljesnuo. */
const MIN_SHOWN = 900;
let shownAt = 0;
let busy = false;
/** Kamera / galerija je otvorena ili se fotografija obrađuje (tada se ne prelazi na novu verziju aplikacije). */
export const scanBusy = () => busy;
export const setScanBusy = (on: boolean) => {
  busy = on;
};

export function openScan() {
  shownAt = Date.now();
  useScan.setState({ on: true, photo: null, step: 'check' });
}
/** Prozor se gasi tek kad je ispod njega spremno ono što slijedi (analiza, stranica vina, poruka). */
export function closeScan() {
  if (!useScan.getState().on) return;
  setTimeout(() => useScan.setState({ on: false }), Math.max(120, MIN_SHOWN - (Date.now() - shownAt)));
}
