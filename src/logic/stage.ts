// Vrh otvorenog vina (stranica vina, analiza): pozadinska čaša je središte, a četiri kategorije stoje u kutovima
// vrha. Vrh stranice (SutonStage) ovdje javlja gdje je na zaslonu (kad je stranica na vrhu), koja je kategorija
// odabrana (i gdje je dok se kategorije listaju prstom) i koliko je stranica odlistana; pozadina (bg/vino.ts) to
// čita u svakoj sličici – bez ponovnog crtanja stranice.

export type StageInfo = {
  /** Odabrana kategorija (0 Vidno, 1 Mirisno, 2 Okusno, 3 Zaključno). */
  cat: number;
  /** Položaj kategorija dok ih prst lista (0–3, i između); null kad se ne lista. */
  drag: number | null;
  /** Vrh i visina vrha stranice na zaslonu kad je stranica odlistana na vrh (px od vrha prozora). */
  top: number;
  height: number;
  /** Koliko je stranica odlistana (px). */
  scroll: number;
  /** Koliko je vrh na zaslonu još udaljen od svog mjesta (px): dok onamo klizi jer se nešto iznad njega promijenilo. */
  lead: number;
  /** Naslov kategorije ispod vrha (npr. „Vidno”): gdje mu počinje i završava, px od vrha vrha stranice; null dok se ne zna. */
  title: [number, number] | null;
  /** Nazivi kategorija (HR/EN) – crtaju se kao blijeda dekoracija u kutovima pozadinske čaše. */
  labels: string[];
  /** Zna li se već gdje je vrh (prije prvog mjerenja čaša se ne crta na krivom mjestu). */
  known: boolean;
  /** Platno u samom vrhu (putuje sa stranicom): na njemu je bijela čaša dok je vrh na zaslonu. */
  canvas: HTMLCanvasElement | null;
  /** Gustoća piksela tog platna. */
  dpr: number;
};

export type Stage = {
  get: () => StageInfo;
  setCat: (i: number) => void;
  setDrag: (p: number | null) => void;
  setLabels: (l: string[]) => void;
  setBox: (top: number, height: number) => void;
  setTitle: (from: number, to: number) => void;
  setScroll: (y: number) => void;
  setCanvas: (cv: HTMLCanvasElement | null, dpr?: number) => void;
  /** Vrh stranice se zna izmjeriti sam (položaj se može promijeniti kad se nešto iznad njega učita). */
  setMeasure: (f: ((glide: boolean) => void) | null) => void;
  /** Izmjeri ga iznova; `glide`: na novo mjesto dolazi klizeći (components/useGlideBlocks.ts). */
  measure: (glide: boolean) => void;
};

export function makeStage(): Stage {
  const s: StageInfo = { cat: 0, drag: null, top: 0, height: 0, scroll: 0, lead: 0, title: null, labels: [], known: false, canvas: null, dpr: 1 };
  let measure: ((glide: boolean) => void) | null = null;
  return {
    get: () => s,
    setCat: (i) => {
      s.cat = i;
    },
    setDrag: (p) => {
      s.drag = p;
    },
    setLabels: (l) => {
      s.labels = l;
    },
    setBox: (top, height) => {
      s.top = top;
      s.height = height;
      s.known = height > 0;
    },
    setTitle: (from, to) => {
      s.title = [from, to];
    },
    setScroll: (y) => {
      s.scroll = y;
    },
    setCanvas: (cv, dpr = 1) => {
      s.canvas = cv;
      s.dpr = dpr;
    },
    setMeasure: (f) => {
      measure = f;
    },
    measure: (glide) => measure?.(glide),
  };
}

/** Veličina riječi kategorija u kutovima (px, prije postavke „Veličina slova”; 21. 12. +15 %) i koliko je odabrana veća (×). */
export const WORD = 24;
export const SEL = 1.4;
