// Provjera sadržaja fotografije i čitanje etikete u pozadinskoj niti (web); za svaki posao pokrene se nova nit. Radi na procesoru (WebAssembly), ne na grafičkoj kartici, i
// živi samo dok posao traje: kad se ugasi, sva memorija modela se vrati. Prije su sva tri modela stajala učitana na
// glavnoj niti – dodir na „Skeniraj” zaustavio bi aplikaciju na nekoliko sekundi, a iPhone stranicu s toliko memorije ugasi.
// Modeli se učitavaju jedan po jedan: za jasnu butelju dovoljan je prvi.
import * as tf from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-backend-cpu';
import { setWasmPaths } from '@tensorflow/tfjs-backend-wasm';
import * as coco from '@tensorflow-models/coco-ssd';
import * as mobilenet from '@tensorflow-models/mobilenet';
import * as nsfw from 'nsfwjs/core';
import { matchLabel } from './catalogMatch';
import type { ReadReply } from './labelRead';
import { scanRows } from './labelScan';
import { labelInfo } from './labelText';
import type { ContentProblem } from './photoContent';

/** `file` = datoteka čitača: tada se s fotografije čita etiketa (`wines` = popis vina, redak „naziv ⇥ vinarija ⇥ berba”), inače se provjerava što je na njoj. */
type Ask = { base: string; pixels: ImageData; file?: ArrayBuffer; wines?: string };
type Box = { class: string; score: number; bbox: number[] };

// kategorije prepoznavanja koje znače butelju / čašu vina, i one koje su druge boce
// (model butelju vina često zove i „lak za kosu”, „losion”, „parfem” ili „vrč za viski” – visoke boce sličnog oblika)
const WINE_CLASSES = ['wine bottle', 'red wine', 'beer bottle', 'goblet', 'whiskey jug', 'hair spray', 'lotion', 'perfume', 'sunscreen'];
const OTHER_BOTTLES = ['water bottle', 'pop bottle', 'water jug', 'pill bottle', 'packet', 'carton', 'comic book', 'book jacket'];
/** Najmanja sigurnost da je na slici boca (umjereno, da prođu i krupni planovi etikete). */
const BOTTLE_MIN = 0.25;

/** Boca (model ponekad bocu zove „vaza”) ili čaša s vinom, i ne kao sitna točka u kutu. */
function hasBottle(found: Box[], area: number): boolean {
  return found.some(
    (d) =>
      ((d.class === 'bottle' && d.score >= BOTTLE_MIN) || (d.class === 'vase' && d.score >= 0.35) || (d.class === 'wine glass' && d.score >= 0.45)) &&
      (d.bbox[2] * d.bbox[3]) / area >= 0.02
  );
}

/** Ista slika umanjena na sivoj podlozi (1,8 puta veće platno): boca koja ispunja cijelu sliku se tako lakše prepozna. */
function onGrey(p: ImageData): ImageData {
  const w = Math.round(p.width * 1.8);
  const h = Math.round(p.height * 1.8);
  const px = new Uint32Array(w * h).fill(0xff808080);
  const from = new Uint32Array(p.data.buffer, p.data.byteOffset, p.width * p.height);
  const x0 = Math.round((w - p.width) / 2);
  const y0 = Math.round((h - p.height) / 2);
  for (let y = 0; y < p.height; y++) px.set(from.subarray(y * p.width, (y + 1) * p.width), (y0 + y) * w + x0);
  return new ImageData(new Uint8ClampedArray(px.buffer), w, h);
}

async function read({ base, pixels, file, wines }: Ask): Promise<ReadReply> {
  setWasmPaths(base + 'wasm/');
  // (bez WebAssemblyja bi čitanje trajalo minutama)
  if (!(await tf.setBackend('wasm'))) throw new Error('wasm');
  await tf.ready();
  const info = labelInfo(scanRows(file!, pixels));
  const list = (wines || '').split('\n').map((l) => l.split('\t')).map(([name, producer = '', year]) => ({ name, producer, year }));
  return { info, ...matchLabel(info, wines ? list : []) };
}

async function check({ base, pixels }: Ask): Promise<ContentProblem | null> {
  setWasmPaths(base + 'wasm/');
  if (!(await tf.setBackend('wasm').catch(() => false))) await tf.setBackend('cpu');
  await tf.ready();
  // 1) prepoznavanje „boca vina / crno vino” (pouzdanije za butelje i etikete)
  const net = await mobilenet.load({ version: 2, alpha: 1.0, modelUrl: base + 'mobilenet/model.json' });
  const what = await net.classify(pixels, 10);
  const share = (names: string[]) => what.filter((c) => names.some((n) => c.className.startsWith(n))).reduce((a, c) => a + c.probability, 0);
  const wine = share(WINE_CLASSES);
  const other = share(OTHER_BOTTLES);
  if (wine >= 0.15 && wine >= other) return null;
  // 2) neprimjeren sadržaj (visoki pragovi: slika butelje ne smije biti krivo proglašena neprimjerenom)
  const cls = await nsfw.load(base + 'nsfw/model.json', { size: 224 });
  const kinds = await cls.classify(pixels, 5);
  const p = (name: string) => kinds.find((c) => c.className === name)?.probability || 0;
  if (p('Porn') + p('Hentai') > 0.8 || p('Sexy') > 0.9) return 'nsfw';
  if (wine < 0.03 || other >= 0.5) return 'nobottle';
  // 3) boca kao predmet na slici
  const det = await coco.load({ base: 'lite_mobilenet_v2', modelUrl: base + 'coco-ssd/model.json' });
  const area = pixels.width * pixels.height;
  return hasBottle(await det.detect(pixels, 20, 0.15), area) || hasBottle(await det.detect(onGrey(pixels), 20, 0.15), area) ? null : 'nobottle';
}

const me = self as unknown as { onmessage: ((e: MessageEvent<Ask>) => void) | null; postMessage: (m: unknown) => void };
me.onmessage = (e) => {
  if (e.data.file) {
    read(e.data).then(
      (reply) => me.postMessage(reply),
      (err) => me.postMessage({ error: String(err) })
    );
    return;
  }
  check(e.data).then(
    (problem) => me.postMessage({ problem }),
    (err) => me.postMessage({ problem: null, error: String(err) })
  );
};
