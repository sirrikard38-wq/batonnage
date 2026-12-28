// Cijelo čitanje etikete: fotografija → retci teksta. Radi u pozadinskoj niti (photoWorker).
import * as tf from '@tensorflow/tfjs-core';
import { openModel, runNet } from './labelNet';
import { decode, findRows, lay, type Picture, type Row, sample, shrink, standing } from './labelRows';

/** Pročitani redak: tekst, pouzdanost (0–1) i mjesto na fotografiji; `h` je visina slova. */
export type Line = { text: string; sure: number; x: number; y: number; w: number; h: number };

/** Dulja stranica slike na kojoj se traži tekst (sami retci se čitaju s pune fotografije). */
const SIDE = 960;

/** Pročitaj retke redom kojim stoje na etiketi. Najkrupniji se čitaju prvi; na sporom uređaju se sitni tekst nakon `time` ms preskoči. */
export function scanRows(file: ArrayBuffer, img: Picture, time = 9000): Line[] {
  const start = performance.now();
  const model = openModel(file);
  const q = Math.min(1, SIDE / Math.max(img.width, img.height)) / 32;
  const W = 32 * Math.max(1, Math.round(img.width * q));
  const H = 32 * Math.max(1, Math.round(img.height * q));
  const det = model.net('det');
  const x = tf.tensor4d(shrink(img, W, H), [1, H, W, 3]);
  const map = runNet(det, x);
  const rows = findRows(map.dataSync(), W, H, img.width, img.height);
  tf.dispose([x, map, ...det.w]);
  if (!rows.length) return [];
  const rec = model.net('rec');
  const read = (r: Row) => {
    const w = Math.max(8, Math.min(2000, Math.ceil((48 * r.w) / r.h)));
    const strip = tf.tensor4d(sample(img, r.a, r.b, r.d, w, 48), [1, 48, w, 3]);
    const out = runNet(rec, strip);
    const [, , n, c] = out.shape;
    const said = decode(out.dataSync(), n, c, model.chars);
    tf.dispose([strip, out]);
    return said;
  };
  // (traženje redaka je na slabom uređaju samo po sebi dugo: za čitanje uvijek ostane bar polovica vremena)
  const end = Math.max(start + time, performance.now() + time / 2);
  const tall = (r: Row) => Math.min(r.w, r.h);
  const lines: (Line | null)[] = rows.map(() => null);
  for (const i of rows.map((_, k) => k).sort((a, b) => tall(rows[b]) - tall(rows[a]))) {
    if (performance.now() > end) break;
    const r = rows[i];
    // uspravan natpis se pročita u oba smjera i uzme onaj koji ima smisla
    const [one, two] = standing(r) ? [read(lay(r, false)), read(lay(r, true))] : [read(r), null];
    const { text, sure } = two && two.sure > one.sure ? two : one;
    const ys = [r.a[1], r.b[1], r.d[1], r.b[1] + r.d[1] - r.a[1]];
    if (text && sure >= 0.5) lines[i] = { text, sure, x: Math.min(r.a[0], r.d[0]), y: Math.min(...ys), w: Math.max(r.w, r.h), h: tall(r) };
  }
  tf.dispose(rec.w);
  return lines.filter((l) => l !== null);
}
