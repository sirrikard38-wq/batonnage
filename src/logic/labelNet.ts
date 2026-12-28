// Čitač teksta s etikete (PP-OCRv6 small, Apache-2.0): dvije neuronske mreže – prva nađe retke teksta, druga ih pročita.
// Obje su u jednoj datoteci od 3 MB (public/models/citac-1.bin; izvorno 30 MB): samo latinična slova, težine zapisane sa 6
// bitova i sažete. Računa ih TensorFlow.js, koji aplikacija ionako preuzme za provjeru fotografije (scripts/citac).
import * as tf from '@tensorflow/tfjs-core';

type Pad = 's' | [number, number];
/** Operacija: vrsta pa brojevi ulaza (0 = slika, n = izlaz n-te operacije) i parametri; podaci su redom visina, širina, kanal. */
type Op = [string, number | number[], ...unknown[]];
/** Oblik, početak u težinama (−1 = običan broj) i početak u malim brojevima (mjerila po kanalu ili sami brojevi). */
type Weight = [number[], number, number];
type Graph = { ops: Op[]; w: Weight[] };
/** `f` malih brojeva, `n` težina; `k` = koliko razreda ima sažimanje. */
export type Head = { det: Graph; rec: Graph; znakovi: string; f: number; n: number; k: number };
export type Net = { ops: Op[]; w: tf.Tensor[]; uses: number[] };

const sizeOf = (shape: number[]) => shape.reduce((a, b) => a * b, 1);

/**
 * Prođi sve težine redom kojim su zapisane; `take(razred)` vrati iduću. Razred kaže koliko je velika težina očekivana, po
 * onima koje su već prošle u istom stupcu, istom retku i cijelom sloju – zato svaka stane u 4,3 umjesto 6 bitova.
 */
export function eachWeight(head: Pick<Head, 'det' | 'rec' | 'k'>, take: (cls: number) => number): void {
  const col = new Float64Array(4096);
  for (const [shape, at] of [...head.det.w, ...head.rec.w]) {
    if (at < 0) continue;
    const c = shape[shape.length - 1];
    const rows = sizeOf(shape) / c;
    let all = 5;
    for (let y = 0; y < rows; y++) {
      let row = all;
      const slow = Math.min(y + 1, 1000);
      for (let x = 0; x < c; x++) {
        const m = y ? col[x] : all;
        const e = (m * row) / Math.max(0.3, all);
        const v = Math.abs(take(Math.min(head.k - 1, Math.floor((e / (e + 5)) * head.k * 1.15))));
        col[x] = y ? m + (v - m) / slow : (v + all) / 2;
        row += (v - row) / Math.min(x + 2, 100);
        all += (v - all) / 8000;
      }
    }
  }
}

/** Broj zapisan s 16 bitova. */
function half(h: number): number {
  const e = (h >> 10) & 31;
  const m = h & 1023;
  return (h & 32768 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m / 1024) : m * 2 ** -24);
}

/** Raspakirana datoteka čitača: opis mreža, mali brojevi i cjelobrojne težine. */
export function unpack(buf: ArrayBuffer): { head: Head; small: Float32Array; ints: Int8Array } {
  const start = 4 + new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, start - 4))) as Head;
  const small = Float32Array.from(new Uint16Array(buf, start, head.f), half);
  // koliko je česta koja vrijednost u kojem razredu (zbroj 4096)
  const often = new Uint16Array(buf, start + head.f * 2, head.k * 64);
  const from = new Uint16Array(head.k * 64);
  const slot = new Uint8Array(head.k * 4096);
  for (let k = 0; k < head.k; k++)
    for (let s = 0, at = 0; s < 64; s++) {
      from[k * 64 + s] = at;
      slot.fill(s, k * 4096 + at, (k * 4096 + (at += often[k * 64 + s])));
    }
  const data = new Uint8Array(buf, start + head.f * 2 + head.k * 128);
  let p = 4;
  let x = data[0] + data[1] * 256 + data[2] * 65536 + data[3] * 16777216;
  const ints = new Int8Array(head.n);
  let i = 0;
  eachWeight(head, (k) => {
    const low = x & 4095;
    const s = slot[k * 4096 + low];
    const q = k * 64 + s;
    x = often[q] * (x >>> 12) + low - from[q];
    while (x < 8388608) x = x * 256 + data[p++];
    return (ints[i++] = s - 32);
  });
  return { head, small, ints };
}

export function openModel(buf: ArrayBuffer): { net: (name: 'det' | 'rec') => Net; chars: string } {
  const { head, small, ints } = unpack(buf);
  const net = (name: 'det' | 'rec'): Net => {
    const g = head[name];
    const w = g.w.map(([shape, at, f]) => {
      const size = sizeOf(shape);
      if (at < 0) return tf.tensor(small.slice(f, f + size), shape);
      const c = shape[shape.length - 1];
      const out = new Float32Array(size);
      for (let i = 0; i < size; i++) out[i] = ints[at + i] * small[f + (i % c)];
      return tf.tensor(out, shape);
    });
    const uses = new Array<number>(g.ops.length + 1).fill(0);
    for (const op of g.ops) for (const i of inputs(op)) uses[i]++;
    return { ops: g.ops, w, uses };
  };
  return { net, chars: head.znakovi };
}

const inputs = (op: Op): number[] => (Array.isArray(op[1]) ? op[1] : op[0] === '+' || op[0] === '*' ? [op[1], op[2] as number] : [op[1]]);
// (`fused` prima i zadane rubove, samo ih njegov opis tipova ne spominje)
const padOf = (p: Pad) => (p === 's' ? 'same' : [[0, 0], [p[0], p[0]], [p[1], p[1]], [0, 0]]) as 'same';

function step(op: Op, from: tf.Tensor4D[], w: tf.Tensor[]): tf.Tensor4D {
  const [x, y] = from;
  switch (op[0]) {
    case 'c': // konvolucija (i dubinska: svaki kanal za sebe)
    case 'd': {
      const [, , f, b, act, strides, pad] = op as [string, number, number, number, number, [number, number], Pad];
      const how = { strides, pad: padOf(pad), bias: w[b], activation: act ? ('relu' as const) : ('linear' as const) };
      if (op[0] === 'c') return tf.fused.conv2d({ x, filter: w[f] as tf.Tensor4D, ...how });
      const [, h, k, c] = w[f].shape;
      return tf.fused.depthwiseConv2d({ x, filter: tf.reshape(w[f], [h, k, c, 1]), ...how });
    }
    case 't': {
      const [, , f, b, act] = op as [string, number, number, number, number];
      const t = tf.add(tf.conv2dTranspose(x, w[f] as tf.Tensor4D, [1, x.shape[1] * 2, x.shape[2] * 2, w[f].shape[2] as number], 2, 'valid'), w[b]) as tf.Tensor4D;
      return act ? tf.relu(t) : t;
    }
    case '+':
      return tf.add(x, y);
    case '*':
      return tf.mul(x, y);
    case 'g': // GELU
      return tf.mul(tf.mul(x, 0.5), tf.add(tf.erf(tf.mul(x, Math.SQRT1_2)), 1));
    case 'w': // swish
      return tf.mul(x, tf.sigmoid(x));
    case 's':
      return tf.sigmoid(x);
    case 'h': // tvrda sigmoida
      return tf.clipByValue(tf.add(tf.mul(x, op[2] as number), op[3] as number), 0, 1);
    case 'a':
      return tf.mean(x, [1, 2], true);
    case 'm':
      return tf.maxPool(x, 2, 1, 'same');
    case 'p':
      return tf.avgPool(x, [3, 2], [3, 2], 'valid');
    case 'u': {
      const k = op[2] as number;
      return tf.image.resizeNearestNeighbor(x, [x.shape[1] * k, x.shape[2] * k]);
    }
    case 'k':
      return tf.concat(from, 3);
    case 'n': {
      const d = tf.sub(x, tf.mean(x, 3, true));
      return tf.add(tf.mul(tf.div(d, tf.sqrt(tf.add(tf.mean(tf.square(d), 3, true), op[4] as number))), w[op[2] as number]), w[op[3] as number]);
    }
    case 'q': {
      // pažnja: 8 glava po 15 brojeva
      const n = x.shape[2];
      const [q, k, v] = tf.unstack(tf.transpose(tf.reshape(x, [n, 3, 8, 15]), [1, 2, 0, 3])) as tf.Tensor3D[];
      const share = tf.softmax(tf.mul(tf.matMul(q, k, false, true), 1 / Math.sqrt(15)));
      return tf.reshape(tf.transpose(tf.matMul(share, v), [1, 0, 2]), [1, 1, n, 120]);
    }
  }
  throw new Error('op ' + op[0]);
}

/** Izračunaj mrežu; međurezultat se briše čim više nikome ne treba (na punoj slici bi svi zajedno uzeli pola gigabajta). */
export function runNet(net: Net, input: tf.Tensor4D): tf.Tensor4D {
  const out: (tf.Tensor4D | null)[] = [input];
  const left = net.uses.slice();
  for (const op of net.ops) {
    const from = inputs(op);
    out.push(tf.tidy(() => step(op, from.map((i) => out[i]!), net.w)));
    for (const i of from)
      if (!--left[i] && i > 0) {
        out[i]!.dispose();
        out[i] = null;
      }
  }
  return out[net.ops.length]!;
}
