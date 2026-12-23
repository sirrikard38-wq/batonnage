// Gdje je na fotografiji boce etiketa: za male slike u popisima (Traži, Moj podrum), da se vidi naziv, a ne vrh boce.
// Radi samo na umanjenoj slici u uređaju (nekoliko milisekundi), bez modela i bez slanja slike: slova i crtež etikete
// imaju puno sitnih rubova u oba smjera; ravni obris boce, odsjaj i crtični kod imaju ih samo u jednom.

/** Kvadratni isječak fotografije: gornji lijevi kut i stranica, kao dijelovi širine (x), visine (y) i kraće stranice (s). */
export type LabelSpot = { x: number; y: number; s: number };

/** Dulja stranica umanjene slike na kojoj se traži. */
export const SPOT_SIDE = 120;

/** `px` = RGBA pikseli umanjene slike w × h. */
export function labelSpot(px: ArrayLike<number>, w: number, h: number): LabelSpot {
  const n = w * h;
  const m = Math.min(w, h);
  const g = new Float32Array(n);
  for (let i = 0; i < n; i++) g[i] = 0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2];
  // rubovi u oba smjera (jaki se ograniče, da odsjaj ili crtež ne nadglasa slova)
  const gx = new Float32Array(n);
  const gy = new Float32Array(n);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      gx[i] = Math.min(32, Math.abs(g[i + 1] - g[i - 1]));
      gy[i] = Math.min(32, Math.abs(g[i + w] - g[i - w]));
    }
  const r = Math.max(2, Math.round(m * 0.035));
  const bx = blur(gx, w, h, r, r);
  const by = blur(gy, w, h, r, r);
  // slova stoje u redovima: vodoravna traka gusta, pa odmah iznad i ispod prazno (crteži i ukrasi toga nemaju)
  const rx = Math.max(3, Math.round(m * 0.14));
  const thin = blur(gx, w, h, rx, Math.max(1, Math.round(m * 0.018)));
  const wide = blur(gx, w, h, rx, Math.max(3, Math.round(m * 0.09)));
  const row = new Float32Array(n);
  for (let i = 0; i < n; i++) row[i] = Math.min(1, Math.abs(thin[i] - wide[i]) / (wide[i] + 1.5));
  const rows = blur(row, w, h, rx, Math.max(3, Math.round(m * 0.08)));
  // boca je najčešće po sredini slike; etiketa je kod visoke slike (cijela boca) u donjoj polovici
  const tall = Math.max(0, Math.min(1, (h / w - 1.4) / 1.2));
  const cy = 0.5 + 0.11 * tall;
  const e = new Float32Array(n);
  for (let y = 0; y < h; y++) {
    const v = (y / h - cy) / 0.42;
    const py = Math.exp(-v * v * (0.35 + (v < 0 ? 1.7 : 1.5) * tall));
    for (let x = 0; x < w; x++) {
      const u = (x / w - 0.5) / 0.36;
      const i = y * w + x;
      e[i] = Math.min(bx[i], by[i]) * (0.25 + 2.5 * rows[i]) * Math.exp(-u * u) * py;
    }
  }
  const I = integral(e, w, h);
  const sum = (x0: number, y0: number, sw: number, sh: number) => {
    const x1 = Math.min(w, x0 + sw);
    const y1 = Math.min(h, y0 + sh);
    return I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
  };
  // najbolji kvadrat: puno slova na što manje mjesta (manji isječak = bliža etiketa)
  let best = { x: 0, y: 0, s: m, v: -1 };
  for (let k = 0; k <= 11; k++) {
    const s = Math.round(m * (1 - k * 0.055));
    const step = Math.max(1, Math.round(m * 0.02));
    const div = Math.pow(s / m, POWER);
    const edge = Math.round(s * 0.2);
    for (let y = 0; y <= h - s; y += step)
      for (let x = 0; x <= w - s; x += step) {
        // (dvaput se broji srednji pojas: gornji i donji rub sličice odreže val, pa naziv ne smije biti uz rub)
        const v = (sum(x, y, s, s) + sum(x, y + edge, s, s - 2 * edge)) / div;
        if (v > best.v) best = { x, y, s, v };
      }
  }
  return { x: best.x / w, y: best.y / h, s: best.s / m };
}
/** Manji broj = širi isječak (cijela etiketa), veći = bliže slovima. */
const POWER = 0.5;

/** Prosjek u pravokutniku oko svake točke (poluširina rx, poluvisina ry). */
function blur(a: Float32Array, w: number, h: number, rx: number, ry: number): Float32Array {
  const I = integral(a, w, h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - ry);
    const y1 = Math.min(h, y + ry + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - rx);
      const x1 = Math.min(w, x + rx + 1);
      out[y * w + x] = (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((y1 - y0) * (x1 - x0));
    }
  }
  return out;
}

/** Zbrojna tablica (w + 1) × (h + 1). */
function integral(a: Float32Array, w: number, h: number): Float64Array {
  const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += a[y * w + x];
      I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row;
    }
  }
  return I;
}

/** Isječak s etiketom i veličina fotografije (px). */
export type PhotoSpot = LabelSpot & { w: number; h: number };
const known = new Map<string, PhotoSpot | null>();
const asked = new Map<string, Promise<PhotoSpot | null>>();
// slike se obrađuju jedna po jedna, svaka u svojoj sličici, da popis i dok se puni klizi glatko
let line: Promise<unknown> = Promise.resolve();
const frame = () => new Promise<void>((ok) => (document.hidden ? setTimeout(ok, 0) : requestAnimationFrame(() => setTimeout(ok, 0))));

/** Već nađeni isječak (undefined = još nije tražen, null = slika se ne može pročitati). */
export const spotNow = (uri: string) => known.get(uri);

/** Nađi etiketu na fotografiji (web). Slika koju uređaj ne smije ili ne može pročitati daje null – tada se pokaže sredina. */
export function findSpot(uri: string): Promise<PhotoSpot | null> {
  const was = asked.get(uri);
  if (was) return was;
  const run = (async () => {
    try {
      const im = new Image();
      if (/^https?:/.test(uri)) im.crossOrigin = 'anonymous';
      im.src = uri;
      await im.decode();
      const turn = line.then(frame);
      line = turn;
      await turn;
      const f = SPOT_SIDE / Math.max(im.naturalWidth, im.naturalHeight);
      const w = Math.max(8, Math.round(im.naturalWidth * f));
      const h = Math.max(8, Math.round(im.naturalHeight * f));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d', { willReadFrequently: true });
      if (!g) return null;
      g.drawImage(im, 0, 0, w, h);
      return { ...labelSpot(g.getImageData(0, 0, w, h).data, w, h), w: im.naturalWidth, h: im.naturalHeight };
    } catch {
      return null;
    }
  })().then((r) => {
    known.set(uri, r);
    // (neuspjelo – npr. bez mreže – smije se poslije pokušati ponovno)
    if (!r) asked.delete(uri);
    return r;
  });
  asked.set(uri, run);
  return run;
}
