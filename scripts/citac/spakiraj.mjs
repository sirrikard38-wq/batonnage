// 2. korak (1. je pretvori.py): node --experimental-strip-types scripts/citac/spakiraj.mjs <medju.bin> public/models/citac-1.bin
// Bez gubitaka sažme 6-bitne težine (rANS, razredi iz eachWeight), male brojeve zapiše s 16 bitova i provjeri raspakiravanje.
import fs from 'fs';
import { eachWeight, unpack } from '../../src/logic/labelNet.ts';

const [ulaz, izlaz] = process.argv.slice(2);
const b = fs.readFileSync(ulaz);
const start = 4 + b.readUInt32LE(0);
const head = JSON.parse(b.subarray(4, start).toString());
const small = new Float32Array(b.buffer.slice(b.byteOffset + start, b.byteOffset + start + head.f * 4));
const ints = new Int8Array(b.buffer.slice(b.byteOffset + start + head.f * 4, b.byteOffset + b.length));
head.n = ints.length;
head.k = 24;

function half(v) {
  const s = v < 0 || Object.is(v, -0) ? 32768 : 0;
  const a = Math.abs(v);
  if (a < 2 ** -14) return s | Math.round(a * 2 ** 24);
  let e = Math.floor(Math.log2(a));
  let m = Math.round((a / 2 ** e - 1) * 1024);
  if (m === 1024) [e, m] = [e + 1, 0];
  if (e > 15) throw new Error('prevelik broj ' + v);
  return s | ((e + 15) << 10) | m;
}

// razred svake težine i učestalosti po razredu (zbroj točno 4096, sve što se pojavi bar 1)
const cls = new Uint8Array(head.n);
let i = 0;
const cnt = Array.from({ length: head.k }, () => new Float64Array(64));
eachWeight(head, (k) => {
  cls[i] = k;
  cnt[k][ints[i] + 32]++;
  return ints[i++];
});
const often = new Uint16Array(head.k * 64);
cnt.forEach((c, k) => {
  const all = c.reduce((a, v) => a + v, 0);
  const f = Array.from(c, (v) => (v ? Math.max(1, Math.round((v / all) * 4096)) : 0));
  if (!all) f[32] = 4096;
  for (let d = 4096 - f.reduce((a, v) => a + v, 0); d; d += d > 0 ? -1 : 1) {
    // popravak ide onome kome najmanje smeta
    let best = -1;
    let cost = Infinity;
    f.forEach((v, s) => {
      if (!v || (d < 0 && v < 2)) return;
      const e = c[s] * (Math.log2(v) - Math.log2(v + Math.sign(d)));
      if (e < cost) [cost, best] = [e, s];
    });
    f[best] += Math.sign(d);
  }
  often.set(f, k * 64);
});
const from = new Uint16Array(often.length);
for (let k = 0; k < head.k; k++) for (let s = 1; s < 64; s++) from[k * 64 + s] = from[k * 64 + s - 1] + often[k * 64 + s - 1];

// rANS: piše se od zadnje težine prema prvoj
const out = [];
let x = 8388608;
for (i = head.n - 1; i >= 0; i--) {
  const q = cls[i] * 64 + ints[i] + 32;
  const f = often[q];
  while (x >= 524288 * f) {
    out.push(x & 255);
    x = Math.floor(x / 256);
  }
  x = Math.floor(x / f) * 4096 + (x % f) + from[q];
}
out.push(Math.floor(x / 16777216) & 255, (x >> 16) & 255, (x >> 8) & 255, x & 255);
out.reverse();

let json = Buffer.from(JSON.stringify(head));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]);
const len = Buffer.alloc(4);
len.writeUInt32LE(json.length);
const file = Buffer.concat([len, json, Buffer.from(Uint16Array.from(small, half).buffer), Buffer.from(often.buffer), Buffer.from(out)]);
fs.writeFileSync(izlaz, file);

const t = performance.now();
const back = unpack(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
const ms = Math.round(performance.now() - t);
if (back.ints.some((v, j) => v !== ints[j])) throw new Error('težine se ne podudaraju');
const worst = small.reduce((a, v, j) => Math.max(a, Math.abs(v - back.small[j]) / Math.max(1e-4, Math.abs(v))), 0);
console.log(`${file.length} B (opis ${json.length}, mali brojevi ${small.length * 2}, učestalosti ${often.length * 2}, težine ${out.length}); raspakirano za ${ms} ms, najveća relativna razlika malih brojeva ${worst.toExponential(1)}`);
