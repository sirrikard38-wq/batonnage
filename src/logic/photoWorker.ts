// Provjera sadržaja fotografije i čitanje etikete u pozadinskoj niti (web); za svaki posao pokrene se nova nit. Radi na procesoru (WebAssembly), ne na grafičkoj kartici, i
// živi samo dok posao traje: kad se ugasi, sva memorija modela se vrati. Prije su sva tri modela stajala učitana na
// glavnoj niti – dodir na „Skeniraj” zaustavio bi aplikaciju na nekoliko sekundi, a iPhone stranicu s toliko memorije ugasi.
// Modeli se učitavaju jedan po jedan: za jasnu butelju dovoljan je prvi.
// Prava boca se ne smije odbiti: slika se odbija tek kad nijedan korak ne nađe ništa nalik boci (a u store/photos ni pročitani tekst
// ne govori o vinu). Prvo pravilo je odbijalo 30 od 132 fotografije vina iz ruke; kako se mjeri: docs/STANJE.md, odjeljak 5.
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
/** Sve čime model na stvarnim fotografijama zove butelju: druge boce, posude i predmeti istog oblika. */
const LIKE_BOTTLE = [
  ...WINE_CLASSES,
  ...['water bottle', 'pop bottle', 'water jug', 'pill bottle', 'packet', 'carton', 'book jacket', 'beer glass', 'punching bag', 'cocktail shaker', 'soap dispenser', 'oil filter'],
  ...['milk can', 'bucket', 'ashcan', 'coffee mug', 'pitcher', 'can opener', 'corkscrew', 'barrel', 'beaker', 'menu', 'vase', 'lighter', 'eggnog']
];
type Guess = { className: string; probability: number }[];
const share = (what: Guess, names: string[]) => what.filter((c) => names.includes(c.className.split(',')[0])).reduce((a, c) => a + c.probability, 0);

/** Boca ili čaša kao predmet na slici (model bocu ponekad zove „vaza” ili „šalica”), i ne kao sitna točka u kutu. */
const hasBottle = (found: Box[], p: ImageData) =>
  found.some((d) => ['bottle', 'vase', 'wine glass', 'cup'].includes(d.class) && d.score >= 0.35 && d.bbox[2] * d.bbox[3] >= p.width * p.height * 0.01);

/** Sredina slike (60 % širine i visine): manja ili udaljena boca. */
function middle(p: ImageData): ImageData {
  const w = Math.round(p.width * 0.6);
  const h = Math.round(p.height * 0.6);
  const x = (p.width - w) >> 1;
  const y = (p.height - h) >> 1;
  const out = new ImageData(w, h);
  for (let r = 0; r < h; r++) {
    const at = ((y + r) * p.width + x) * 4;
    out.data.set(p.data.subarray(at, at + w * 4), r * w * 4);
  }
  return out;
}

/** Nacrtana butelja: smeđe staklo sa sjajem i svijetla etiketa na svijetloj podlozi. */
function drawnBottle(): ImageData {
  const N = 224;
  const out = new ImageData(N, N);
  for (let y = 0; y < N; y++) {
    // vrat, ramena, trup
    const half = y < 14 || y >= 212 ? 0 : 32 * (y < 76 ? 0.36 : y < 100 ? 0.36 + 0.64 * Math.sin(((y - 76) / 48) * Math.PI) : 1);
    for (let x = 0; x < N; x++) {
      const u = half ? (x - N / 2) / half : 9;
      const light = Math.abs(u) < 1 ? 0.55 + 0.75 * Math.sqrt(1 - u * u) + (Math.abs(u + 0.55) < 0.07 ? 1.6 : 0) : 1;
      const [r, g, b] = Math.abs(u) >= 1 ? [240, 240, 240] : y > 124 && y < 184 ? [236, 228, 205] : [90, 50, 20];
      out.data.set([r * light, g * light, b * light, 255], (y * N + x) * 4);
    }
  }
  return out;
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
  const what = await net.classify(pixels, 25);
  const wine = share(what, WINE_CLASSES);
  if (wine >= 0.15 && wine >= share(what, OTHER_BOTTLES)) return null;
  // 2) neprimjeren sadržaj (visoki pragovi: slika butelje ne smije biti krivo proglašena neprimjerenom)
  const cls = await nsfw.load(base + 'nsfw/model.json', { size: 224 });
  const kinds = await cls.classify(pixels, 5);
  const p = (name: string) => kinds.find((c) => c.className === name)?.probability || 0;
  if (p('Porn') + p('Hentai') > 0.8 || p('Sexy') > 0.9) return 'nsfw';
  // 3) išta nalik boci
  if (share(what, LIKE_BOTTLE) >= 0.15) return null;
  // 4) boca kao predmet: na cijeloj slici, pa u njezinoj sredini
  const det = await coco.load({ base: 'lite_mobilenet_v2', modelUrl: base + 'coco-ssd/model.json' });
  for (const part of [pixels, middle(pixels)]) if (hasBottle(await det.detect(part, 20, 0.3), part)) return null;
  // 5) uređaj koji ni nacrtanu butelju ne prepozna krivo računa, pa se njegovu odbijanju ne vjeruje
  return share(await net.classify(drawnBottle(), 25), WINE_CLASSES) >= 0.5 ? 'nobottle' : null;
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
